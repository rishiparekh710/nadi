// The same diary in Postgres on Neon, over its HTTPS SQL endpoint (no packages): used by the live link on Vercel,
// where there is no disk for a SQLite file. DATABASE_URL is a Vercel environment variable, never in the code.

import { CODE, ID, cleanEntry, cleanHome, toEntry, toHome } from './validate.mjs';

export function openNeon(conn) {
  const host = new URL(conn).hostname;
  const sql = async (query, params = []) => {
    const r = await fetch(`https://${host}/sql`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Neon-Connection-String': conn },
      body: JSON.stringify({ query, params }),
    });
    if (!r.ok) throw new Error(`database ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return (await r.json()).rows ?? [];
  };
  let ready;
  const setup = () => (ready ??= (async () => {
    await sql(`CREATE TABLE IF NOT EXISTS homes (
      id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, lang TEXT NOT NULL,
      phone TEXT, family_name TEXT, family_phone TEXT, created_at BIGINT NOT NULL, updated_at BIGINT NOT NULL)`);
    await sql(`CREATE TABLE IF NOT EXISTS entries (
      id TEXT NOT NULL, home_id TEXT NOT NULL REFERENCES homes(id), at BIGINT NOT NULL, kind TEXT NOT NULL,
      level TEXT NOT NULL, guide TEXT, heard TEXT NOT NULL, data TEXT NOT NULL, created_at BIGINT NOT NULL,
      deleted BOOLEAN NOT NULL DEFAULT FALSE, PRIMARY KEY (home_id, id))`);
    await sql('CREATE INDEX IF NOT EXISTS entries_home_at ON entries(home_id, at)');
  })().catch((e) => { ready = undefined; throw e; }));
  const rows = async (query, params) => { await setup(); return sql(query, params); };
  const one = async (query, params) => (await rows(query, params))[0];

  return {
    kind: 'neon',
    close: async () => {},
    getHome: async (id) => toHome(await one('SELECT * FROM homes WHERE id = $1', [id])),
    homeByCode: async (code) => toHome(await one('SELECT * FROM homes WHERE code = $1', [code])),
    /** Create or update a home. Returns 'ok', 'bad' or 'code_taken'. */
    async putHome(id, body) {
      const h = cleanHome(body);
      if (!ID.test(id) || !h) return 'bad';
      const now = Date.now();
      if (await one('SELECT id FROM homes WHERE id = $1', [id])) {
        await rows('UPDATE homes SET name = $1, lang = $2, phone = $3, family_name = $4, family_phone = $5, updated_at = $6 WHERE id = $7',
          [h.name, h.lang, h.phone, h.familyName, h.familyPhone, now, id]);
        return 'ok';
      }
      if (!CODE.test(h.code)) return 'bad';
      const made = await one(`INSERT INTO homes (id, code, name, lang, phone, family_name, family_phone, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $8) ON CONFLICT DO NOTHING RETURNING id`,
      [id, h.code, h.name, h.lang, h.phone, h.familyName, h.familyPhone, now]);
      return made ? 'ok' : 'code_taken';
    },
    /** Save entries; returns the new ones (already-sent ones are skipped, so a phone can safely resend). */
    async addEntries(homeId, list) {
      const fresh = [];
      const now = Date.now();
      for (const raw of list) {
        const e = cleanEntry(raw);
        if (!e) continue;
        const r = await rows(`INSERT INTO entries (id, home_id, at, kind, level, guide, heard, data, created_at)
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (home_id, id) DO NOTHING RETURNING id`,
        [e.id, homeId, e.at, e.kind, e.level, e.guide, e.heard, e.data, now]);
        if (r.length) fresh.push(toEntry(e));
      }
      return fresh;
    },
    removeEntry: async (homeId, id) =>
      (await rows('UPDATE entries SET deleted = TRUE WHERE id = $1 AND home_id = $2 AND NOT deleted RETURNING id', [id, homeId])).length > 0,
    entries: async (homeId, since = 0) =>
      (await rows('SELECT * FROM entries WHERE home_id = $1 AND at >= $2 AND NOT deleted ORDER BY at', [homeId, since])).map(toEntry),
  };
}
