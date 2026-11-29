// A diary kept in memory: the live link's stand-in until a database is connected (DATABASE_URL). It can reset
// whenever the host restarts, so /api/health says "memory" and nothing important should live here.

import { CODE, ID, cleanEntry, cleanHome } from './validate.mjs';

export function openMemory() {
  const homes = new Map();     // id -> home
  const codes = new Map();     // code -> id
  const entries = new Map();   // home id -> Map(entry id -> entry)
  return {
    kind: 'memory',
    close: async () => {},
    getHome: async (id) => homes.get(id),
    homeByCode: async (code) => homes.get(codes.get(code)),
    async putHome(id, body) {
      const h = cleanHome(body);
      if (!ID.test(id) || !h) return 'bad';
      const old = homes.get(id);
      const fields = { name: h.name, lang: h.lang, phone: h.phone ?? undefined, familyName: h.familyName ?? undefined, familyPhone: h.familyPhone ?? undefined };
      if (old) { homes.set(id, { ...old, ...fields }); return 'ok'; }
      if (!CODE.test(h.code)) return 'bad';
      if (codes.has(h.code)) return 'code_taken';
      homes.set(id, { id, code: h.code, ...fields });
      codes.set(h.code, id);
      return 'ok';
    },
    async addEntries(homeId, list) {
      const mine = entries.get(homeId) ?? new Map();
      entries.set(homeId, mine);
      const fresh = [];
      for (const raw of list) {
        const e = cleanEntry(raw);
        if (!e || mine.has(e.id)) continue;
        const entry = { id: e.id, at: e.at, level: e.level, guide: e.guide ?? undefined, heard: e.heard, data: JSON.parse(e.data) };
        mine.set(e.id, entry);
        fresh.push(entry);
      }
      return fresh;
    },
    removeEntry: async (homeId, id) => entries.get(homeId)?.delete(id) ?? false,
    entries: async (homeId, since = 0) => [...(entries.get(homeId)?.values() ?? [])].filter((e) => e.at >= since).sort((a, b) => a.at - b.at),
  };
}
