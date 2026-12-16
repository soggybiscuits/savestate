import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const db = new PGlite();
const draft = await readFile(new URL('./drafts/20261216230326_savestate_phase2_draft.sql', import.meta.url), 'utf8');
try {
  // Minimal Supabase stand-ins. This does not replace testing against Supabase locally.
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated, service_role;
  `);
  await db.exec(draft);
  await db.exec(`
    insert into auth.users values
      ('00000000-0000-0000-0000-000000000001'),
      ('00000000-0000-0000-0000-000000000002');
    insert into public.games(id, title) values ('10000000-0000-0000-0000-000000000001', 'Test game');
    insert into public.platforms values ('pc', 'PC');
    insert into public.releases(id, game_id, platform_id)
      values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'pc');
    insert into public.saves(id, release_id, owner_id, title, category, status, published_at) values
      ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Public', 'story', 'approved', now()),
      ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Draft', 'story', 'draft', null);
    insert into public.weekly_counts values
      ('30000000-0000-0000-0000-000000000001', '2026-12-14', 5),
      ('30000000-0000-0000-0000-000000000002', '2026-12-14', 9);
    insert into public.activity(kind, save_id) values
      ('save_published', '30000000-0000-0000-0000-000000000001'),
      ('save_updated', '30000000-0000-0000-0000-000000000002');
    insert into public.requests(requester_id, title, status) values
      ('00000000-0000-0000-0000-000000000001', 'Private closed request', 'closed');
  `);
  const rows = async sql => (await db.query(sql)).rows;
  await assert.rejects(() => db.query(`insert into savestate_private.files
    (save_id, bucket, object_key, byte_size, sha256, verified_format, validation_profile)
    values ('30000000-0000-0000-0000-000000000001', 'quarantine', 'test', 1,
      decode(repeat('00', 32), 'hex'), 'exe', 'test')`), /check constraint/);
  await assert.rejects(() => db.query(`insert into savestate_private.upload_sessions
    (save_id, owner_id, object_key, expected_bytes, declared_format, expires_at)
    values ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
      'test', 1, 'exe', now())`), /check constraint/);
  await db.exec('set role anon');
  assert.deepEqual((await rows('select title from public.saves order by title')).map(r => r.title), ['Public']);
  assert.equal((await rows('select * from public.weekly_counts')).length, 1);
  assert.equal((await rows('select * from public.activity')).length, 1);
  assert.equal((await rows('select * from public.requests')).length, 0);
  await assert.rejects(() => db.query('select * from savestate_private.files'), /permission denied/);
  await assert.rejects(() => db.query('delete from public.saves'), /permission denied/);
  await db.exec("reset role; set role authenticated; select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', false)");
  assert.equal((await rows('select * from public.saves')).length, 2);
  assert.equal((await rows('select * from public.requests')).length, 1);
  assert.equal((await rows('select * from public.activity')).length, 1);
  await db.query("insert into public.bookmarks(user_id, save_id) values ('00000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001')");
  await assert.rejects(() => db.query("insert into public.bookmarks(user_id, save_id) values ('00000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000001')"), /row-level security/);
  await assert.rejects(() => db.query("insert into public.bookmarks(user_id, save_id) values ('00000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002')"), /row-level security/);
  await assert.rejects(() => db.query("update public.saves set status = 'approved'"), /permission denied/);
  await db.exec("select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', false)");
  assert.equal((await rows('select * from public.bookmarks')).length, 0);
  assert.equal((await rows('select * from public.saves')).length, 1);
  await db.exec('delete from public.bookmarks');
  await db.exec('reset role');
  assert.equal((await rows('select * from public.bookmarks')).length, 1);
  console.log('Draft schema and simulated access checks passed.');
} finally {
  await db.close();
}
