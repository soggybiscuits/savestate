import { execFileSync, spawn } from 'node:child_process';
const status = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'status', '-o', 'json'], {
  encoding: 'utf8', stdio: ['ignore','pipe','ignore'], env: { ...process.env, DO_NOT_TRACK: '1' }
}));
if (status.API_URL !== 'http://127.0.0.1:55321' || !status.ANON_KEY) throw new Error('Expected the isolated local Supabase stack.');
const child = spawn(process.execPath, ['scripts/serve.mjs'], {
  stdio: 'inherit', env: { ...process.env, SAVESTATE_LOCAL_CONFIG: JSON.stringify({ url: status.API_URL, anonKey: status.ANON_KEY }) }
});
child.on('exit', code => { process.exitCode = code ?? 1; });
