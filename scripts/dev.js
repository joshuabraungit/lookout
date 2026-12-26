// Runs Lookout on your own computer: node --env-file=.env scripts/dev.js, then open http://localhost:3000
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';

const port = Number(process.env.PORT) || 3000;
const FILES = { '/': ['index.html', 'text/html; charset=utf-8'], '/index.html': ['index.html', 'text/html; charset=utf-8'], '/favicon.svg': ['favicon.svg', 'image/svg+xml'] };
const APIS = ['app', 'cron', 'inbound', 'login', 'mcp', 'note', 'v1', 'work'];

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://localhost:${port}`);
    const pretty = url.pathname.match(/^\/(mcp|note)\/([^/]+)$/);
    if (pretty) { url.searchParams.set(pretty[1] === 'mcp' ? 'key' : 'id', pretty[2]); url.pathname = `/api/${pretty[1]}`; }
    const name = url.pathname.match(/^\/api\/(\w+)$/)?.[1];
    if (APIS.includes(name)) {
      const chunks = [];
      for await (const c of req) chunks.push(c);
      const handler = (await import(`../api/${name}.js`))[req.method];
      const out = handler ? await handler(new Request(url, { method: req.method, headers: req.headers, ...(chunks.length ? { body: Buffer.concat(chunks) } : {}) })) : new Response(null, { status: 405 });
      // Browsers skip "Secure" cookies on plain http, and this only ever runs on your own machine.
      const headers = Object.fromEntries([...out.headers].map(([k, v]) => [k, k === 'set-cookie' ? v.replace('; Secure', '') : v]));
      res.writeHead(out.status, headers).end(Buffer.from(await out.arrayBuffer()));
    } else if (FILES[url.pathname]) {
      const [file, type] = FILES[url.pathname];
      res.writeHead(200, { 'content-type': type }).end(await readFile(new URL(`../public/${file}`, import.meta.url)));
    } else res.writeHead(404).end('Not found');
  } catch (err) { console.error(err); res.writeHead(500).end('Error'); }
}).listen(port, '127.0.0.1', () => console.log(`Lookout is at http://localhost:${port}`));
