import http from 'node:http';
import net from 'node:net';

// Temporary Windows-only Docker API relay for local Supabase development.
// Force every published container port to loopback while the CLI is running.
if (process.platform !== 'win32') throw new Error('This relay is Windows-only.');
const upstream = '\\\\.\\pipe\\dockerDesktopLinuxEngine';
const listen = '\\\\.\\pipe\\savestate-docker-loopback';
const server = http.createServer((req, res) => {
  const forward = body => {
    const headers = { ...req.headers };
    if (body) {
      delete headers['transfer-encoding'];
      headers['content-length'] = Buffer.byteLength(body);
    }
    const out = http.request({ socketPath: upstream, path: req.url, method: req.method, headers }, incoming => {
      res.writeHead(incoming.statusCode, incoming.headers);
      incoming.pipe(res);
    });
    out.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); });
    if (body) out.end(body);
    else req.pipe(out);
  };
  if (req.method !== 'POST' || !/^\/(?:v[\d.]+\/)?containers\/create(?:\?|$)/.test(req.url)) {
    forward();
    return;
  }
  const chunks = [];
  let size = 0;
  req.on('data', chunk => {
    size += chunk.length;
    if (size > 16 * 1024 * 1024) req.destroy();
    else chunks.push(chunk);
  });
  req.on('end', () => {
    try {
      const data = JSON.parse(Buffer.concat(chunks).toString());
      const host = data.HostConfig || {};
      if (host.NetworkMode === 'host' || host.PublishAllPorts) throw new Error('Unsafe network mode');
      for (const bindings of Object.values(host.PortBindings || {})) {
        for (const binding of bindings || []) binding.HostIp = '127.0.0.1';
      }
      forward(JSON.stringify(data));
    } catch {
      res.writeHead(400); res.end('Invalid container configuration');
    }
  });
});
server.on('upgrade', (req, socket, head) => {
  const target = net.connect(upstream, () => {
    const headers = req.rawHeaders.reduce((s, value, i, a) => i % 2 ? s + `${a[i-1]}: ${value}\r\n` : s, '');
    target.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${headers}\r\n`);
    if (head.length) target.write(head);
    socket.pipe(target).pipe(socket);
  });
  target.on('error', () => socket.destroy());
  socket.on('error', () => target.destroy());
});
server.on('error', error => { console.error(error.message); process.exitCode = 1; });
server.listen(listen, () => console.log('Local Docker loopback relay ready.'));
