// The live link's API on Vercel: the same handler as the Node server, on Neon Postgres (DATABASE_URL) because a
// Vercel function has no disk. vercel.json sends every /api/... request here with its path in ?path=.

import { makeApi } from '../server/api.mjs';
import { openNeon } from '../server/neon.mjs';

let api;

export default async function handler(req, res) {
  if (!process.env.DATABASE_URL) {
    res.writeHead(500, { 'content-type': 'application/json' });
    return res.end(JSON.stringify({ error: 'DATABASE_URL is not set on this deployment' }));
  }
  api ??= makeApi({ store: openNeon(process.env.DATABASE_URL), sarvamKey: process.env.SARVAM_API_KEY ?? '' });
  const url = new URL(req.url, 'http://x');
  const rest = url.searchParams.get('path') ?? url.pathname.replace(/^\/api\/?/, '');
  return api.handle(req, res, `/api/${rest}`);
}
