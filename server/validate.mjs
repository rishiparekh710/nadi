// What the server accepts from a phone, checked the same way whichever database is behind it.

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

/** A diary's owner details, checked; null if the name or language is missing. */
export function cleanHome(body) {
  const name = str(body?.name, 60), lang = LANGS.has(body?.lang) ? body.lang : null;
  if (!name || !lang) return null;
  const code = typeof body.code === 'string' ? body.code.toUpperCase() : '';
  return { name, lang, code, phone: phone(body.phone), familyName: str(body.familyName, 60), familyPhone: phone(body.familyPhone) };
}

export const toHome = (r) => r && ({
  id: r.id, code: r.code, name: r.name, lang: r.lang, phone: r.phone ?? undefined,
  familyName: r.family_name ?? undefined, familyPhone: r.family_phone ?? undefined,
});

export const toEntry = (r) => ({
  id: r.id, at: Number(r.at), level: r.level, guide: r.guide ?? undefined, heard: r.heard,
  data: typeof r.data === 'string' ? JSON.parse(r.data) : r.data,
});
