// The diary API, the same on both hosts: the Node server (`docker compose up`, SQLite) and the live link (Vercel
// function, Neon). Needs no keys: SARVAM_API_KEY only switches on server-side listening for browsers that can't
// listen by themselves; without it that feature answers "key not set".
//
//   PUT    /api/homes/:id                 create or update a diary (the id is the owner's secret write key)
//   GET    /api/homes/:id                 the owner's diary
//   POST   /api/homes/:id/entries         save entries (resending is safe)
//   DELETE /api/homes/:id/entries/:eid    remove one
//   GET    /api/family/:code              what the family sees (read only, last 30 days, never the write key)
//   GET    /api/health, /api/config       is it up; which optional keys are set
//   POST   /api/stt?lang=gu-IN            speech to text through Sarvam, only with a key

import { CODE, ID } from './validate.mjs';

const DAY = 864e5;

export function makeApi({ store, sarvamKey = '' }) {
  const send = (res, status, body) => {
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
    res.end(JSON.stringify(body));
  };
  const readBody = (req, limit) => new Promise((ok, bad) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { bad(Object.assign(new Error('too big'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => ok(Buffer.concat(chunks)));
    req.on('error', bad);
  });
  const readJson = async (req) => {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) return req.body;  // already parsed by the host
    try { return JSON.parse((await readBody(req, 256 * 1024)).toString('utf8') || '{}'); }
    catch (e) { throw Object.assign(new Error('bad json'), { status: e.status ?? 400 }); }
  };
  const publicHome = (h) => ({ code: h.code, name: h.name, lang: h.lang, phone: h.phone, familyName: h.familyName });

  /** @param path the request path, starting with /api/ */
  async function handle(req, res, path) {
    try {
      await route(req, res, path);
    } catch (e) {
      if (!res.headersSent) send(res, e.status ?? 500, { error: e.status ? e.message : 'server error' });
      if (!e.status) console.error(e);
    }
  }

  async function route(req, res, path) {
    const parts = path.split('/').filter(Boolean).slice(1);  // after "api"
    const m = req.method;
    if (parts[0] === 'health' && m === 'GET') return send(res, 200, { ok: true, store: store.kind });
    if (parts[0] === 'config' && m === 'GET') return send(res, 200, { stt: { sarvam: !!sarvamKey } });

    if (parts[0] === 'homes' && parts[1]) {
      const id = parts[1];
      if (!ID.test(id)) return send(res, 400, { error: 'bad id' });
      if (parts.length === 2 && m === 'PUT') {
        const r = await store.putHome(id, await readJson(req));
        if (r === 'bad') return send(res, 400, { error: 'name, language and a code are needed' });
        if (r === 'code_taken') return send(res, 409, { error: 'code taken' });
        return send(res, 200, { home: await store.getHome(id) });
      }
      const home = await store.getHome(id);
      if (!home) return send(res, 404, { error: 'no such diary' });
      if (parts.length === 2 && m === 'GET') return send(res, 200, { home, entries: await store.entries(id) });
      if (parts[2] === 'entries' && parts.length === 3 && m === 'POST') {
        const body = await readJson(req);
        const list = Array.isArray(body.entries) ? body.entries.slice(0, 500) : [];
        return send(res, 200, { saved: (await store.addEntries(id, list)).length });
      }
      if (parts[2] === 'entries' && parts[3] && m === 'DELETE') return send(res, 200, { removed: await store.removeEntry(id, parts[3]) });
    }

    if (parts[0] === 'family' && parts[1] && parts.length === 2 && m === 'GET') {
      const code = parts[1].toUpperCase();
      if (!CODE.test(code)) return send(res, 400, { error: 'bad code' });
      const home = await store.homeByCode(code);
      if (!home) return send(res, 404, { error: 'no such diary' });
      return send(res, 200, { home: publicHome(home), entries: await store.entries(home.id, Date.now() - 30 * DAY) });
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

  return { handle };
}
