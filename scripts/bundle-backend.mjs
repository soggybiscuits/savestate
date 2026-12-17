import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

export async function bundleBackend(write = false) {
  return build({
    entryPoints: [fileURLToPath(new URL('../src/backend.js', import.meta.url))],
    bundle: true, format: 'esm', platform: 'browser', target: 'es2022',
    outfile: 'dist/src/backend.bundle.js', write, logLevel: 'silent'
  });
}
