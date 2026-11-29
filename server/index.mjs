// Nadi's own server, for `docker compose up` and `npm start`: the diary API on a SQLite file, plus the built app.
// Node's own modules only, and no keys needed.
//
//   PORT=8080 DATA_DIR=./data node server/index.mjs

import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeApi } from './api.mjs';
import { openDb } from './db.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg',
};

export function makeServer({ dataDir = join(ROOT, 'data'), distDir = join(ROOT, 'dist'), sarvamKey = process.env.SARVAM_API_KEY ?? '' } = {}) {
  distDir = resolve(distDir);  // so the folder check below works whichever slashes were passed
  if (dataDir !== ':memory:') mkdirSync(dataDir, { recursive: true });
  const store = openDb(dataDir === ':memory:' ? ':memory:' : join(dataDir, 'nadi.db'));
  const api = makeApi({ store, sarvamKey });

  function file(req, res, path) {
    if (!existsSync(distDir)) {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('Nadi server is running. Build the app first: npm run build');
    }
    let p = normalize(join(distDir, decodeURIComponent(path)));
    if (!p.startsWith(distDir)) { res.writeHead(403); return res.end(); }
    if (!existsSync(p) || statSync(p).isDirectory()) p = join(distDir, 'index.html');  // the app's own routes: /f/<code>
    const cache = p.startsWith(join(distDir, 'assets')) ? 'public, max-age=31536000, immutable' : 'no-cache';
    res.writeHead(200, { 'content-type': TYPES[extname(p)] ?? 'application/octet-stream', 'cache-control': cache, 'x-content-type-options': 'nosniff' });
    res.end(readFileSync(p));
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    if (path.startsWith('/api/')) return api.handle(req, res, path);
    if (req.method === 'GET' || req.method === 'HEAD') return file(req, res, path);
    res.writeHead(405); res.end();
  });
  server.on('close', () => store.close());
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  makeServer({ dataDir: process.env.DATA_DIR ?? join(ROOT, 'data') }).listen(port, () => {
    console.log(`Nadi on http://localhost:${port}  (server-side listening: ${process.env.SARVAM_API_KEY ? 'Sarvam' : 'key not set, browsers listen by themselves'})`);
  });
}
