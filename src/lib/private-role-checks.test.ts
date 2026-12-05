import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

const ADMIN = "00000000-0000-4000-8000-000000000001";
const MEMBER = "00000000-0000-4000-8000-000000000002";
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
    CREATE TYPE public.app_role AS ENUM ('admin', 'user');
    CREATE TABLE public.user_roles (user_id uuid, role public.app_role);
    INSERT INTO public.user_roles VALUES ('${ADMIN}', 'admin');
    CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
      RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
      AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role) $$;
    CREATE TABLE public.developer_dialogue (id integer, hidden_at timestamptz);
    GRANT SELECT ON public.developer_dialogue TO anon, authenticated;
    ALTER TABLE public.developer_dialogue ENABLE ROW LEVEL SECURITY;
    CREATE POLICY developer_dialogue_read ON public.developer_dialogue
      FOR SELECT TO anon, authenticated USING (hidden_at IS NULL OR public.has_role(auth.uid(), 'admin'));
    INSERT INTO public.developer_dialogue VALUES (1, NULL), (2, now());
  `);
  await db.exec(readFileSync("docs/reviews/private-role-checks.pending.sql", "utf8"));
}, 30_000);
beforeEach(async () => { await db.exec("RESET ROLE;"); });
afterAll(async () => { await db.close(); });

async function as(role: "anon" | "authenticated" | "service_role", uid = "") {
  await db.query("SELECT set_config('request.jwt.claim.sub', $1, false), set_config('request.jwt.claim.role', $2, false)", [uid, role]);
  await db.exec(`SET ROLE ${role};`);
}
async function hasRole(uid: string) {
  const result = await db.query<{ allowed: boolean }>("SELECT public.has_role($1::uuid, 'admin') AS allowed", [uid]);
  return result.rows[0]?.allowed;
}

describe("隔離 PostgreSQL 角色查詢與公開留言權限", () => {
  it("管理員可核對本人權限", async () => {
    await as("authenticated", ADMIN);
    expect(await hasRole(ADMIN)).toBe(true);
  });
  it("一般會員不能查出另一人的管理員身份", async () => {
    await as("authenticated", MEMBER);
    expect(await hasRole(ADMIN)).toBe(false);
  });
  it("一般會員不能冒充本人為管理員", async () => {
    await as("authenticated", MEMBER);
    expect(await hasRole(MEMBER)).toBe(false);
  });
  it("匿名不能直接呼叫角色查詢", async () => {
    await as("anon");
    await expect(hasRole(ADMIN)).rejects.toThrow(/permission denied/);
  });
  it("匿名仍可讀公開留言但不可讀隱藏留言", async () => {
    await as("anon");
    expect((await db.query<{ id: number }>("SELECT id FROM public.developer_dialogue ORDER BY id")).rows).toEqual([{ id: 1 }]);
  });
  it("管理員仍可讀隱藏留言", async () => {
    await as("authenticated", ADMIN);
    expect((await db.query<{ id: number }>("SELECT id FROM public.developer_dialogue ORDER BY id")).rows).toEqual([{ id: 1 }, { id: 2 }]);
  });
  it("受信任工作仍能核對指定會員權限", async () => {
    await as("service_role");
    expect(await hasRole(ADMIN)).toBe(true);
  });
});