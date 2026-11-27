// The diary on the server: one SQLite file (Node's own node:sqlite, no packages). The phone keeps its own copy
// and sends entries when it's online; the server's job is to keep them safe and show them to the family.

import { DatabaseSync } from 'node:sqlite';

const KINDS = new Set(['sugar', 'bp', 'meal', 'med', 'symptom']);
const LEVELS = new Set(['good', 'watch', 'high', 'urgent', 'low']);
const GUIDES = new Set(['low_sugar', 'high_sugar', 'high_bp', 'chest', 'stroke', 'dizzy']);
const LANGS = new Set(['gu', 'hi', 'en']);

export const ID = /^[A-Za-z0-9_-]{16,64}$/;
export const CODE = /^[A-Z0-9]{6,12}$/;

const str = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const phone = (v) => (typeof v === 'string' && /^\+?\d{8,15}$/.test(v.replace(/[\s-]/g, '')) ? v.replace(/[\s+-]/g, '') : null);

/** An entry from a phone, checked; null if it isn't one. */
export function cleanEntry(e) {
  if (!e || typeof e !== 'object') return null;
  if (typeof e.id !== 'string' || !ID.test(e.id)) return null;
  if (!Number.isFinite(e.at) || e.at < 1.6e12 || e.at > Date.now() + 864e5) return null;
  const d = e.data;
  if (!d || typeof d !== 'object' || !KINDS.has(d.kind)) return null;
  const data = JSON.stringify(d);
  if (data.length > 2000) return null;
  if (!LEVELS.has(e.level)) return null;
  if (e.guide != null && !GUIDES.has(e.guide)) return null;
  return { id: e.id, at: Math.round(e.at), kind: d.kind, level: e.level, guide: e.guide ?? null, heard: str(e.heard, 500) ?? '', data };
}

export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS homes (
      id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, lang TEXT NOT NULL,
      phone TEXT, family_name TEXT, family_phone TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT PRIMARY KEY, home_id TEXT NOT NULL REFERENCES homes(id), at INTEGER NOT NULL, kind TEXT NOT NULL,
      level TEXT NOT NULL, guide TEXT, heard TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS entries_home_at ON entries(home_id, at);
  `);
  const q = {
    home: db.prepare('SELECT * FROM homes WHERE id = ?'),
    byCode: db.prepare('SELECT * FROM homes WHERE code = ?'),
    insertHome: db.prepare(`INSERT INTO homes (id, code, name, lang, phone, family_name, family_phone, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    updateHome: db.prepare(`UPDATE homes SET name = ?, lang = ?, phone = ?, family_name = ?, family_phone = ?, updated_at = ?
      WHERE id = ?`),
    insertEntry: db.prepare(`INSERT OR IGNORE INTO entries (id, home_id, at, kind, level, guide, heard, data, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    remove: db.prepare('UPDATE entries SET deleted = 1 WHERE id = ? AND home_id = ? AND deleted = 0'),
    since: db.prepare('SELECT * FROM entries WHERE home_id = ? AND at >= ? AND deleted = 0 ORDER BY at'),
  };
  const toHome = (r) => r && ({
    id: r.id, code: r.code, name: r.name, lang: r.lang, phone: r.phone ?? undefined,
    familyName: r.family_name ?? undefined, familyPhone: r.family_phone ?? undefined,
  });
  const toEntry = (r) => ({ id: r.id, at: r.at, level: r.level, guide: r.guide ?? undefined, heard: r.heard, data: JSON.parse(r.data) });

  return {
    close: () => db.close(),
    getHome: (id) => toHome(q.home.get(id)),
    homeByCode: (code) => toHome(q.byCode.get(code)),
    /** Create or update a home. Returns 'ok', 'bad' or 'code_taken'. */
    putHome(id, body) {
      const name = str(body?.name, 60), lang = LANGS.has(body?.lang) ? body.lang : null;
      if (!ID.test(id) || !name || !lang) return 'bad';
      const now = Date.now();
      const fields = [phone(body.phone), str(body.familyName, 60), phone(body.familyPhone)];
      if (q.home.get(id)) { q.updateHome.run(name, lang, ...fields, now, id); return 'ok'; }
      const code = typeof body.code === 'string' ? body.code.toUpperCase() : '';
      if (!CODE.test(code)) return 'bad';
      if (q.byCode.get(code)) return 'code_taken';
      q.insertHome.run(id, code, name, lang, ...fields, now, now);
      return 'ok';
    },
    /** Save entries; returns the ones that are new (already-sent ones are skipped, so a phone can resend). */
    addEntries(homeId, list) {
      const fresh = [];
      const now = Date.now();
      db.exec('BEGIN');
      try {
        for (const raw of list) {
          const e = cleanEntry(raw);
          if (!e) continue;
          const r = q.insertEntry.run(e.id, homeId, e.at, e.kind, e.level, e.guide, e.heard, e.data, now);
          if (r.changes) fresh.push(toEntry({ ...e }));
        }
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      return fresh;
    },
    removeEntry: (homeId, id) => q.remove.run(id, homeId).changes > 0,
    entries: (homeId, since = 0) => q.since.all(homeId, since).map(toEntry),
  };
}
