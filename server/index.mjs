// Tabiyat's server: the diary API, the family's live alert feed (server-sent events) and the built app.
// Node's own modules only. Needs no keys: SARVAM_API_KEY only switches on server-side speech recognition
// for browsers that can't listen by themselves; without it that feature says "key not set".
//
//   PORT=8080 DATA_DIR=./data node server/index.mjs

import { createServer } from 'node:http';
import { mkdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, resolve, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb, ID, CODE } from './db.mjs';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const DAY = 864e5;

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.woff2': 'font/woff2',
};

export function makeServer({ dataDir = join(ROOT, 'data'), distDir = join(ROOT, 'dist'), sarvamKey = process.env.SARVAM_API_KEY } = {}) {
  if (dataDir !== ':memory:') mkdirSync(dataDir, { recursive: true });
  const db = openDb(dataDir === ':memory:' ? ':memory:' : join(dataDir, 'tabiyat.db'));
  /** family code -> open event streams */
  const streams = new Map();

  const send = (res, status, body, headers = {}) => {
    const json = body === undefined ? '' : JSON.stringify(body);
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
    res.end(json);
  };
  const readBody = (req, limit) => new Promise((ok, bad) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { bad(Object.assign(new Error('too big'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', bad);
  });
  const readJson = async (req) => {
    try { return JSON.parse((await readBody(req, 256 * 1024)).toString('utf8') || '{}'); }
    catch (e) { throw Object.assign(new Error('bad json'), { status: e.status ?? 400 }); }
  };
  const tell = (code, event, data) => {
    for (const res of streams.get(code) ?? []) res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  const publicHome = (h) => ({ code: h.code, name: h.name, lang: h.lang, phone: h.phone, familyName: h.familyName });

  async function api(req, res, path) {
    const parts = path.split('/').filter(Boolean).slice(1);  // after "api"
    const m = req.method;
    if (parts[0] === 'health' && m === 'GET') return send(res, 200, { ok: true });
    if (parts[0] === 'config' && m === 'GET') return send(res, 200, { stt: { sarvam: !!sarvamKey } });

    if (parts[0] === 'homes' && parts[1]) {
      const id = parts[1];
      if (!ID.test(id)) return send(res, 400, { error: 'bad id' });
      if (parts.length === 2 && m === 'PUT') {
        const r = db.putHome(id, await readJson(req));
        if (r === 'bad') return send(res, 400, { error: 'name, language and a code are needed' });
        if (r === 'code_taken') return send(res, 409, { error: 'code taken' });
        return send(res, 200, { home: db.getHome(id) });
      }
      const home = db.getHome(id);
      if (!home) return send(res, 404, { error: 'no such diary' });
      if (parts.length === 2 && m === 'GET') return send(res, 200, { home, entries: db.entries(id) });
      if (parts[2] === 'entries' && parts.length === 3 && m === 'POST') {
        const body = await readJson(req);
        const list = Array.isArray(body.entries) ? body.entries.slice(0, 500) : [];
        const fresh = db.addEntries(id, list);
        for (const e of fresh) tell(home.code, 'entry', e);
        return send(res, 200, { saved: fresh.length });
      }
      if (parts[2] === 'entries' && parts[3] && m === 'DELETE') {
        const gone = db.removeEntry(id, parts[3]);
        if (gone) tell(home.code, 'remove', { id: parts[3] });
        return send(res, 200, { removed: gone });
      }
    }

    if (parts[0] === 'family' && parts[1]) {
      const code = parts[1].toUpperCase();
      if (!CODE.test(code)) return send(res, 400, { error: 'bad code' });
      const home = db.homeByCode(code);
      if (!home) return send(res, 404, { error: 'no such diary' });
      if (parts.length === 2 && m === 'GET') {
        return send(res, 200, { home: publicHome(home), entries: db.entries(home.id, Date.now() - 30 * DAY) });
      }
      if (parts[2] === 'events' && m === 'GET') {
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive', 'x-accel-buffering': 'no' });
        res.write('retry: 3000\n\n');
        const set = streams.get(code) ?? new Set();
        set.add(res); streams.set(code, set);
        const beat = setInterval(() => res.write(': still here\n\n'), 25_000);
        req.on('close', () => { clearInterval(beat); set.delete(res); if (!set.size) streams.delete(code); });
        return;
      }
    }

    if (parts[0] === 'stt' && m === 'POST') {
      if (!sarvamKey) return send(res, 501, { error: 'key not set', feature: 'SARVAM_API_KEY' });
      const lang = new URL(req.url, 'http://x').searchParams.get('lang') || 'gu-IN';
      const audio = await readBody(req, 5 * 1024 * 1024);
      const form = new FormData();
      form.append('file', new Blob([audio], { type: req.headers['content-type'] || 'audio/webm' }), 'speech.webm');
      form.append('model', 'saarika:v2.5');
      form.append('language_code', /^(gu|hi|en)-IN$/.test(lang) ? lang : 'gu-IN');
      const r = await fetch('https://api.sarvam.ai/speech-to-text', { method: 'POST', headers: { 'api-subscription-key': sarvamKey }, body: form });
      if (!r.ok) return send(res, 502, { error: `speech service said ${r.status}` });
      const j = await r.json();
      return send(res, 200, { text: j.transcript ?? '' });
    }
    return send(res, 404, { error: 'not found' });
  }

  function file(req, res, path) {
    if (!existsSync(distDir)) {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
      return res.end('Tabiyat server is running. Build the app first: npm run build');
    }
    let p = normalize(join(distDir, decodeURIComponent(path)));
    if (!p.startsWith(distDir)) { res.writeHead(403); return res.end(); }
    if (!existsSync(p) || statSync(p).isDirectory()) p = join(distDir, 'index.html');  // the app's own routes: /f/<code>
    const type = TYPES[extname(p)] ?? 'application/octet-stream';
    const cache = p.includes(`${join(distDir, 'assets')}`) ? 'public, max-age=31536000, immutable' : 'no-cache';
    res.writeHead(200, { 'content-type': type, 'cache-control': cache, 'x-content-type-options': 'nosniff' });
    res.end(readFileSync(p));
  }

  const server = createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    try {
      if (path.startsWith('/api/')) await api(req, res, path);
      else if (req.method === 'GET' || req.method === 'HEAD') file(req, res, path);
      else send(res, 405, { error: 'method not allowed' });
    } catch (e) {
      if (!res.headersSent) send(res, e.status ?? 500, { error: e.status ? e.message : 'server error' });
      if (!e.status) console.error(e);
    }
  });
  server.on('close', () => { for (const set of streams.values()) for (const r of set) r.end(); db.close(); });
  return server;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8080);
  makeServer({ dataDir: process.env.DATA_DIR ?? join(ROOT, 'data') }).listen(port, () => {
    console.log(`Tabiyat on http://localhost:${port}  (speech on the server: ${process.env.SARVAM_API_KEY ? 'Sarvam' : 'key not set, browsers listen by themselves'})`);
  });
}
