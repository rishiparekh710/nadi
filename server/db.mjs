// The diary in one SQLite file (Node's own node:sqlite, no packages): used by `docker compose up` and `npm start`.
// The phone keeps its own copy and sends entries when it's online; the server keeps them safe and shows the family.

import { DatabaseSync } from 'node:sqlite';
import { CODE, ID, cleanEntry, cleanHome, toEntry, toHome } from './validate.mjs';

export function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS homes (
      id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, lang TEXT NOT NULL,
      phone TEXT, family_name TEXT, family_phone TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS entries (
      id TEXT NOT NULL, home_id TEXT NOT NULL REFERENCES homes(id), at INTEGER NOT NULL, kind TEXT NOT NULL,
      level TEXT NOT NULL, guide TEXT, heard TEXT NOT NULL, data TEXT NOT NULL, created_at INTEGER NOT NULL,
      deleted INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (home_id, id));
    CREATE INDEX IF NOT EXISTS entries_home_at ON entries(home_id, at);
  `);
  const q = {
    home: db.prepare('SELECT * FROM homes WHERE id = ?'),
    byCode: db.prepare('SELECT * FROM homes WHERE code = ?'),
    insertHome: db.prepare(`INSERT INTO homes (id, code, name, lang, phone, family_name, family_phone, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    updateHome: db.prepare('UPDATE homes SET name = ?, lang = ?, phone = ?, family_name = ?, family_phone = ?, updated_at = ? WHERE id = ?'),
    insertEntry: db.prepare(`INSERT OR IGNORE INTO entries (id, home_id, at, kind, level, guide, heard, data, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`),
    remove: db.prepare('UPDATE entries SET deleted = 1 WHERE id = ? AND home_id = ? AND deleted = 0'),
    since: db.prepare('SELECT * FROM entries WHERE home_id = ? AND at >= ? AND deleted = 0 ORDER BY at'),
  };
  return {
    kind: 'sqlite',
    close: async () => db.close(),
    getHome: async (id) => toHome(q.home.get(id)),
    homeByCode: async (code) => toHome(q.byCode.get(code)),
    /** Create or update a home. Returns 'ok', 'bad' or 'code_taken'. */
    async putHome(id, body) {
      const h = cleanHome(body);
      if (!ID.test(id) || !h) return 'bad';
      const now = Date.now();
      if (q.home.get(id)) { q.updateHome.run(h.name, h.lang, h.phone, h.familyName, h.familyPhone, now, id); return 'ok'; }
      if (!CODE.test(h.code)) return 'bad';
      if (q.byCode.get(h.code)) return 'code_taken';
      q.insertHome.run(id, h.code, h.name, h.lang, h.phone, h.familyName, h.familyPhone, now, now);
      return 'ok';
    },
    /** Save entries; returns the new ones (already-sent ones are skipped, so a phone can safely resend). */
    async addEntries(homeId, list) {
      const fresh = [];
      const now = Date.now();
      db.exec('BEGIN');
      try {
        for (const raw of list) {
          const e = cleanEntry(raw);
          if (!e) continue;
          if (q.insertEntry.run(e.id, homeId, e.at, e.kind, e.level, e.guide, e.heard, e.data, now).changes) fresh.push(toEntry(e));
        }
        db.exec('COMMIT');
      } catch (err) { db.exec('ROLLBACK'); throw err; }
      return fresh;
    },
    removeEntry: async (homeId, id) => q.remove.run(id, homeId).changes > 0,
    entries: async (homeId, since = 0) => q.since.all(homeId, since).map(toEntry),
  };
}
