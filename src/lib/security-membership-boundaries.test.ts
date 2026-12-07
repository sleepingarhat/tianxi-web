import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const db = new PGlite();
const uid = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
beforeAll(async () => {
  await db.exec(`CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql AS $$ SELECT nullif(current_setting('test.uid',true),'')::uuid $$;
    CREATE FUNCTION public.is_pro(uuid) RETURNS boolean LANGUAGE sql AS $$ SELECT current_setting('test.pro',true)='true' $$;
    GRANT USAGE ON SCHEMA auth TO authenticated,anon;
    CREATE TABLE horse_watchlist(user_id uuid,horse_id text,horse_name text,paused boolean,created_at timestamptz,activated_at timestamptz,notify_entry boolean,notify_trial boolean,notify_trackwork boolean,notify_injury boolean,notify_push boolean,notify_telegram boolean);
    CREATE TABLE user_strategies(id uuid,user_id uuid,name text);
    CREATE TABLE user_strategy_versions(strategy_id uuid,version integer);
    CREATE TABLE watch_job_runs(kind text,feed_freshness jsonb,started_at timestamptz);
    GRANT SELECT,INSERT,UPDATE,DELETE ON horse_watchlist,user_strategies,user_strategy_versions TO authenticated;
    ALTER TABLE horse_watchlist ENABLE ROW LEVEL SECURITY;
    ALTER TABLE user_strategies ENABLE ROW LEVEL SECURITY;
    ALTER TABLE user_strategy_versions ENABLE ROW LEVEL SECURITY;
    CREATE POLICY owner ON horse_watchlist FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
    CREATE POLICY owner ON user_strategies FOR ALL TO authenticated USING(user_id=auth.uid()) WITH CHECK(user_id=auth.uid());
    CREATE POLICY owner ON user_strategy_versions FOR ALL TO authenticated USING(true) WITH CHECK(true);
    INSERT INTO horse_watchlist(user_id,horse_id,paused,notify_entry) VALUES('${uid}','horse_J062',true,false);
    INSERT INTO user_strategies VALUES('${uid}','${uid}','existing');
    INSERT INTO user_strategy_versions VALUES('${uid}',1);
    INSERT INTO watch_job_runs VALUES('watch','{"latestTrackworkDate":"2026-12-06","latestTrialDate":"2026-12-05","entriesScrapedAt":"2026-12-06T12:00:00Z","privateTarget":"hidden"}',now());`);
  await db.exec(readFileSync('docs/patches/security-membership-boundaries-2026-12-07.sql','utf8'));
  await db.exec(`SET ROLE authenticated; SELECT set_config('test.uid','${uid}',false); SELECT set_config('test.pro','false',false);`);
});
afterAll(async () => { await db.close(); });
describe('database membership boundaries', () => {
  it('direct quota activation denied; owner notification preference retained', async () => {
    await expect(db.exec("UPDATE horse_watchlist SET paused=false")).rejects.toThrow(/permission denied/);
    await db.exec('UPDATE horse_watchlist SET notify_entry=true');
    const r=await db.query<{paused:boolean;notify_entry:boolean}>('SELECT paused,notify_entry FROM horse_watchlist');
    expect(r.rows[0]).toEqual({paused:true,notify_entry:true});
  });
  it('registered cannot read or create Pro strategies', async () => {
    expect((await db.query('SELECT * FROM user_strategies')).rows).toEqual([]);
    await expect(db.exec(`INSERT INTO user_strategies VALUES('${uid}','${uid}','blocked')`)).rejects.toThrow(/row-level security/);
  });
  it('registered cannot create Pro history', async () => {
    expect((await db.query('SELECT * FROM user_strategy_versions')).rows).toEqual([]);
    await expect(db.exec(`INSERT INTO user_strategy_versions VALUES('${uid}',2)`)).rejects.toThrow(/row-level security/);
  });
  it('Pro retains own strategies and versions, never another owner', async () => {
    await db.exec("SELECT set_config('test.pro','true',false)");
    expect((await db.query('SELECT * FROM user_strategies')).rows).toHaveLength(1);
    await db.exec(`INSERT INTO user_strategy_versions VALUES('${uid}',2)`);
    expect((await db.query('SELECT * FROM user_strategy_versions')).rows).toHaveLength(2);
    await db.exec("SELECT set_config('test.uid','bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',false)");
    expect((await db.query('SELECT * FROM user_strategy_versions')).rows).toEqual([]);
    await db.exec(`SELECT set_config('test.uid','${uid}',false)`);
  });
  it('members receive only three dates, not internal job fields', async () => {
    const r=await db.query<{dates:unknown}>('SELECT member_watch_freshness() AS dates');
    expect(r.rows[0]?.dates).toEqual({latestTrackworkDate:'2026-12-06',latestTrialDate:'2026-12-05',entriesScrapedAt:'2026-12-06'});
    await expect(db.exec('SELECT * FROM watch_job_runs')).rejects.toThrow(/permission denied/);
  });
  it('anonymous cannot invoke member status', async () => {
    await db.exec('RESET ROLE; SET ROLE anon');
    await expect(db.exec('SELECT member_watch_freshness()')).rejects.toThrow(/permission denied/);
    await db.exec('RESET ROLE; SET ROLE authenticated');
  });
});