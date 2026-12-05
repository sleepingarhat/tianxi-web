import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const ADMIN = '00000000-0000-4000-8000-000000000001';
const ADMIN_2 = '00000000-0000-4000-8000-000000000003';
const MEMBER = '00000000-0000-4000-8000-000000000002';
const PASS = '00000000-0000-4000-8000-000000000010';
const migration = (name: string) => readFileSync(`drizzle/migrations/${name}`, 'utf8');
const db = new PGlite();

beforeAll(async () => {
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS
      $$ SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    CREATE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS
      $$ SELECT current_setting('request.jwt.claim.role', true) $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
    CREATE TABLE auth.users(
      id uuid PRIMARY KEY, email text, created_at timestamptz NOT NULL DEFAULT now(),
      email_confirmed_at timestamptz, last_sign_in_at timestamptz,
      raw_app_meta_data jsonb NOT NULL DEFAULT '{}', raw_user_meta_data jsonb NOT NULL DEFAULT '{}'
    );
    INSERT INTO auth.users(id,email,email_confirmed_at) VALUES
      ('${ADMIN}','admin@example.com',now()),('${ADMIN_2}','admin2@example.com',now()),('${MEMBER}','member@example.com',now());
    CREATE TYPE public.app_role AS ENUM ('admin', 'user');
    CREATE TABLE public.user_roles (user_id uuid, role public.app_role);
    INSERT INTO public.user_roles VALUES ('${ADMIN}', 'admin'), ('${ADMIN_2}', 'admin');
    CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
      RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
      AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
  `);
  // Execute the real migrations, not simplified replacement functions.
        await db.exec(migration('0017_migration.sql'));
  await db.exec(migration('0033_membership_tier_foundation.sql'));
  await db.exec(migration('0039_crypto_passes_atomic_payment_ledger.sql'));
  await db.exec(migration('0048_developer_dialogue.sql'));
  await db.exec(`INSERT INTO public.crypto_passes(id,user_id,price_usd,weeks) VALUES ('${PASS}','${MEMBER}',416,52);`);
  await db.exec(readFileSync('docs/reviews/private-role-checks.pending.sql', 'utf8'));
}, 30_000);

beforeEach(async () => { await db.exec('RESET ROLE;'); });
afterAll(async () => { await db.close(); });

async function as(role: 'anon' | 'authenticated' | 'service_role', uid = '') {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', $2, false)", [uid, role]);
  await db.exec(`SET ROLE ${role};`);
}
async function hasRole(uid: string) {
  const result = await db.query<{ allowed: boolean }>('SELECT public.has_role($1::uuid, \'admin\') AS allowed', [uid]);
  return result.rows[0]?.allowed;
}

describe('正式 migration 角色與管理流程整合', () => {
  it('管理員可用統計及會員清單，另一管理員身份仍正確', async () => {
    await as('authenticated', ADMIN);
    expect((await db.query<{ total: number }>('SELECT (public.member_account_stats()->>\'total\')::int AS total')).rows[0]?.total).toBe(3);
    const list = await db.query<{ is_admin: boolean }>(`SELECT (value->'is_admin')::boolean AS is_admin FROM jsonb_array_elements(public.admin_member_list()) value WHERE value->>'id'='${ADMIN_2}'`);
    expect(list.rows[0]?.is_admin).toBe(true);
    expect(await hasRole(ADMIN_2)).toBe(false);
    await as('service_role');
    expect(await hasRole(ADMIN_2)).toBe(true);
  });

  it('普通會員不能呼叫管理統計、開閘或通行證管理', async () => {
    await as('authenticated', MEMBER);
    await expect(db.query('SELECT public.member_account_stats()')).rejects.toThrow(/Forbidden/);
    await expect(db.query('SELECT public.admin_open_gate_now()')).rejects.toThrow(/Forbidden/);
    await expect(db.query(`SELECT public.admin_crypto_action('${PASS}','grant','隔離測試')`)).rejects.toThrow(/Forbidden/);
  });

  it('管理員可開閘及管理通行證，全部只在隔離資料庫', async () => {
    await as('authenticated', ADMIN);
    expect((await db.query<{ founding_slots: number }>('SELECT (public.admin_open_gate_now()->>\'founding_slots\')::int AS founding_slots')).rows[0]?.founding_slots).toBe(200);
    await db.query(`SELECT public.admin_crypto_action('${PASS}','grant','隔離整合測試')`);
    expect((await db.query<{ status: string }>(`SELECT status FROM public.crypto_passes WHERE id='${PASS}'`)).rows[0]?.status).toBe('manual_granted');
  });

  it('真實留言觸發器保留會員與管理員身份及管理權限', async () => {
    await as('authenticated', MEMBER);
    const inserted = await db.query<{ id: string; staff: boolean }>("INSERT INTO public.developer_dialogue(body,parent_id) VALUES('會員留言',NULL) RETURNING id,staff");
    const id = inserted.rows[0]!.id;
    expect(inserted.rows[0]?.staff).toBe(false);
    const denied = await db.query(`UPDATE public.developer_dialogue SET hidden_at=now() WHERE id='${id}'`);
    expect(denied.affectedRows ?? 0).toBe(0);
    await as('authenticated', MEMBER);
    expect((await db.query<{ hidden_at: string | null }>(`SELECT hidden_at FROM public.developer_dialogue WHERE id='${id}'`)).rows[0]?.hidden_at).toBeNull();
    await as('authenticated', ADMIN);
    await db.query(`UPDATE public.developer_dialogue SET hidden_at=now() WHERE id='${id}'`);
    expect((await db.query<{ staff: boolean }>("INSERT INTO public.developer_dialogue(body,parent_id) VALUES('管理員留言',NULL) RETURNING staff")).rows[0]?.staff).toBe(true);
    await as('anon');
    expect((await db.query<{ id: string }>(`SELECT id FROM public.developer_dialogue WHERE id='${id}'`)).rows).toEqual([]);
    await expect(db.query("INSERT INTO public.developer_dialogue(body,parent_id) VALUES('匿名留言',NULL)")).rejects.toThrow(/permission denied/);
  });
});
