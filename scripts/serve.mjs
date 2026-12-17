import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
import { bundleBackend } from './bundle-backend.mjs';
const root = resolve('.');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };
createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (pathname === '/src/runtime-config.js' && process.env.SAVESTATE_LOCAL_CONFIG) {
      res.writeHead(200, { 'Content-Type': 'text/javascript', 'Cache-Control': 'no-store' });
      res.end('export default ' + process.env.SAVESTATE_LOCAL_CONFIG + ';'); return;
    }
    if (pathname === '/src/backend.bundle.js') {
      const result = await bundleBackend();
      res.writeHead(200, { 'Content-Type': 'text/javascript' });
      res.end(result.outputFiles[0].contents); return;
    }
    if (pathname !== '/' && pathname !== '/index.html' && !pathname.startsWith('/src/')) throw new Error('Invalid path');
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + sep)) throw new Error('Invalid path');
    if (pathname.startsWith('/src/') && !file.startsWith(resolve(root, 'src') + sep)) throw new Error('Invalid path');
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(Number(process.env.PORT || 5173), '127.0.0.1', () => console.log('SaveState at http://127.0.0.1:' + (process.env.PORT || 5173)));
