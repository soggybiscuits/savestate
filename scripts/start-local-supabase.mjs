import { execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

if (process.platform !== 'win32') throw new Error('The loopback relay requires Windows and Docker Desktop.');
const runDocker = args => execFileSync('docker', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const network = 'savestate-loopback-only';
try {
  const info = JSON.parse(runDocker(['network', 'inspect', network]))[0];
  if (info.Driver !== 'bridge' || info.Internal) throw new Error('Existing network has unexpected configuration.');
} catch (error) {
  if (!String(error.stderr || '').includes('not found')) throw error;
  runDocker(['network', 'create', '--driver', 'bridge', network]);
}
const relay = spawn(process.execPath, [fileURLToPath(new URL('./docker-loopback-proxy.mjs', import.meta.url))], { stdio: ['ignore', 'pipe', 'pipe'] });
try {
  await Promise.race([
    once(relay.stdout, 'data'),
    once(relay, 'exit').then(() => { throw new Error('Docker loopback relay failed to start.'); })
  ]);
  const cli = spawn(process.execPath, ['node_modules/supabase/dist/supabase.js', 'start', '--network-id', network], {
    env: { ...process.env, DOCKER_HOST: 'npipe:////./pipe/savestate-docker-loopback', DO_NOT_TRACK: '1' },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  cli.stdout.resume();
  cli.stderr.resume();
  const [code] = await once(cli, 'exit');
  if (code !== 0) throw new Error('Supabase startup failed. Check Docker Desktop and local port availability.');
  const ports = runDocker(['ps', '--filter', 'name=savestate-phase2-local', '--format', '{{.Ports}}']);
  if (ports.includes('0.0.0.0') || ports.includes('[::]') || !ports.includes('127.0.0.1:55321') || !ports.includes('127.0.0.1:55322')) {
    execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js', 'stop', '--project-id', 'savestate-phase2-local'], { env: { ...process.env, DO_NOT_TRACK: '1' }, stdio: 'ignore' });
    throw new Error('Unexpected port bindings. Local stack stopped.');
  }
  console.log('Local Supabase is running on loopback ports 55321 and 55322.');
} finally {
  relay.kill();
}
