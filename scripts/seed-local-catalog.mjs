import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { saves } from '../src/data.js';
const status = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js','status','-o','json'], {
  encoding: 'utf8', stdio: ['ignore','pipe','ignore'], env: { ...process.env, DO_NOT_TRACK: '1' }
}));
if (status.API_URL !== 'http://127.0.0.1:55321' || !status.SERVICE_ROLE_KEY) throw new Error('Local stack required.');
function id(value) {
  const hex = createHash('sha256').update('savestate-local-fixture:' + value).digest('hex').slice(0,32);
  return hex.slice(0,8)+'-'+hex.slice(8,12)+'-4'+hex.slice(13,16)+'-a'+hex.slice(17,20)+'-'+hex.slice(20);
}
async function upsert(table, rows) {
  const response = await fetch(status.API_URL + '/rest/v1/' + table, {
    method: 'POST', headers: { apikey: status.SERVICE_ROLE_KEY, Authorization: 'Bearer ' + status.SERVICE_ROLE_KEY,
      'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(rows)
  });
  if (!response.ok) throw new Error(table + ' seed failed (' + response.status + ')');
}
const games = [...new Set(saves.map(s => s.game))];
await upsert('games', games.map(game => ({ id: id('game:'+game), title: game })));
const releases = [...new Map(saves.map(s => [s.game+'|'+s.platform+'|'+s.version, s])).values()];
const releaseId = s => id('release:'+s.game+'|'+s.platform+'|'+s.version);
await upsert('releases', releases.map(s => ({ id: releaseId(s), game_id: id('game:'+s.game), platform_id: s.platform.toLowerCase(), version: s.version })));
await upsert('saves', saves.map(s => ({ id: id('save:'+s.id), release_id: releaseId(s), title: s.title, category: s.category,
  status: 'approved', published_at: '2026-01-01T00:00:00Z', instructions: 'Local fixture only. No file is available.' })));
console.log('Local catalog fixtures seeded without files or download counts.');
