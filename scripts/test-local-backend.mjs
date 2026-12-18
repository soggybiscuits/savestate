import { execFileSync } from 'node:child_process';
import { randomUUID, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';

const status = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status', '-o', 'json'], {
  encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], env: { ...process.env, DO_NOT_TRACK: '1' }
}));
assert.equal(status.API_URL, 'http://127.0.0.1:55321', 'Tests require the isolated local API');
const base = status.API_URL;
const anon = status.ANON_KEY;
const service = status.SERVICE_ROLE_KEY;
assert.ok(anon && service, 'Local API keys are required');
async function call(path, key, token = key, method = 'GET', body) {
  return fetch(base + path, {
    method,
    headers: { apikey: key, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'return=representation' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}
async function ok(path, key, token, method, body) {
  const response = await call(path, key, token, method, body);
  assert.ok(response.ok, method + ' ' + path.split('?')[0] + ' returned ' + response.status);
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
const ids = { game: randomUUID(), release: randomUUID(), published: randomUUID(), draft: randomUUID() };
const users = [];
try {
  for (let i = 0; i < 2; i++) {
    const email = randomUUID() + '@example.invalid';
    const password = randomBytes(24).toString('hex');
    const user = await ok('/auth/v1/admin/users', service, service, 'POST', { email, password, email_confirm: true });
    users.push({ id: user.id });
    const session = await ok('/auth/v1/token?grant_type=password', anon, anon, 'POST', { email, password });
    users[i].token = session.access_token;
  }
  await ok('/rest/v1/games', service, service, 'POST', { id: ids.game, title: 'Local security test' });
  await ok('/rest/v1/releases', service, service, 'POST', { id: ids.release, game_id: ids.game, platform_id: 'pc' });
  await ok('/rest/v1/saves', service, service, 'POST', [
    { id: ids.published, release_id: ids.release, owner_id: users[0].id, title: 'Public test', category: 'story', status: 'approved', published_at: new Date().toISOString() },
    { id: ids.draft, release_id: ids.release, owner_id: users[0].id, title: 'Draft test', category: 'story', status: 'draft', published_at: null }
  ]);
  const query = '/rest/v1/saves?id=in.(' + ids.published + ',' + ids.draft + ')&select=id';
  assert.deepEqual((await ok(query, anon, anon)).map(row => row.id), [ids.published]);
  assert.equal((await ok(query, anon, users[0].token)).length, 2);
  assert.deepEqual((await ok(query, anon, users[1].token)).map(row => row.id), [ids.published]);
  await ok('/rest/v1/bookmarks', anon, users[0].token, 'POST', { user_id: users[0].id, save_id: ids.published });
  assert.ok(!(await call('/rest/v1/bookmarks', anon, users[1].token, 'POST', { user_id: users[0].id, save_id: ids.published })).ok);
  assert.ok(!(await call('/rest/v1/bookmarks', anon, users[0].token, 'POST', { user_id: users[0].id, save_id: ids.draft })).ok);
  assert.equal((await ok('/rest/v1/bookmarks?select=save_id', anon, users[1].token)).length, 0);
  assert.ok(!(await call('/rest/v1/requests', anon, users[0].token, 'POST', { title: 'Bypass' })).ok);
  const rpc = '/rest/v1/rpc/create_request';
  assert.ok(!(await call(rpc, anon, anon, 'POST', { p_title: 'Anonymous', p_description: '' })).ok);
  assert.ok(!(await call(rpc, anon, users[0].token, 'POST', { p_title: ' ', p_description: '' })).ok);
  for (let i = 0; i < 5; i++) await ok(rpc, anon, users[0].token, 'POST', { p_title: 'Local test ' + i, p_description: '' });
  assert.ok(!(await call(rpc, anon, users[0].token, 'POST', { p_title: 'Over limit', p_description: '' })).ok);
  const buckets = await ok('/storage/v1/bucket', service, service);
  assert.equal(buckets.length, 0, 'Uploads must remain disabled');
  console.log('Local authentication, RLS, bookmarks, request limits and disabled storage verified.');
} finally {
  const cleanupErrors = [];
  async function cleanup(path, method = 'DELETE') {
    try { await ok(path, service, service, method); } catch (error) { cleanupErrors.push(error.message); }
  }
  for (const user of users) {
    await cleanup('/rest/v1/requests?requester_id=eq.' + user.id);
    await cleanup('/rest/v1/bookmarks?user_id=eq.' + user.id);
  }
  await cleanup('/rest/v1/saves?id=in.(' + ids.published + ',' + ids.draft + ')');
  await cleanup('/rest/v1/releases?id=eq.' + ids.release);
  await cleanup('/rest/v1/games?id=eq.' + ids.game);
  for (const user of users) await cleanup('/auth/v1/admin/users/' + user.id);
  assert.deepEqual(cleanupErrors, [], 'Local test fixture cleanup failed');
}
