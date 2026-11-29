// The live link's API on Vercel: the same handler as the Node server. A Vercel function has no disk, so it uses
// Neon Postgres when DATABASE_URL is set (Vercel → Storage → Neon), and keeps diaries in memory until then
// (/api/health says which). vercel.json sends every /api/... request here with its path in ?path=.

import { makeApi } from '../server/api.mjs';
import { openMemory } from '../server/memory.mjs';
import { openNeon } from '../server/neon.mjs';

let api;

export default async function handler(req, res) {
  const db = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  api ??= makeApi({ store: db ? openNeon(db) : openMemory(), sarvamKey: process.env.SARVAM_API_KEY ?? '' });
  const url = new URL(req.url, 'http://x');
  const rest = url.searchParams.get('path') ?? url.pathname.replace(/^\/api\/?/, '');
  return api.handle(req, res, `/api/${rest}`);
}
