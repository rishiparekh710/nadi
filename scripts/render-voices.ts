// Records every piece of Nadi's speech once with ElevenLabs and bakes it into the app (public/voice/). After this,
// the app speaks in that voice with no key at all: the clips are plain files served with the page.
//
//   npm run voices -- --dry-run          how many clips and characters (no key needed, nothing spent)
//   npm run voices -- --limit 20         record 20 clips to try the voice
//   npm run voices                       record everything not yet recorded (cached: re-runs cost nothing)
//   npm run voices -- --list clips.json  the full list of clips, for checking the wording
//   npm run voices -- --env-file D:/Arena/.env.local --key-name ELEVENLABS_API_KEY3   use a key kept elsewhere
//
// Needs ELEVENLABS_API_KEY (in the environment or in .env.local, which git ignores). Optional: NADI_VOICE_ID (default
// "Sarah"), NADI_VOICE_MODEL (default eleven_v4, which speaks Gujarati) and NADI_VOICE_MODELS (default
// hi=eleven_flash_v2_5: half the credits).

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allVoiceLines } from '../src/lib/voicelines';
import { allNumberWords } from '../src/lib/speech';

const ROOT = process.cwd();
const OUT = join(ROOT, 'public', 'voice');
const args = process.argv.slice(2);
const flag = (k: string) => args.includes(`--${k}`);
const opt = (k: string) => { const i = args.indexOf(`--${k}`); return i >= 0 ? args[i + 1] : undefined; };

// --env-file <path> reads keys from another env file (e.g. D:/Arena/.env.local); --key-name <NAME> picks which key
const ENV_FILES = [opt('env-file'), join(ROOT, '.env.local'), join(ROOT, '.env')].filter(Boolean) as string[];
function env(name: string): string | undefined {
  if (process.env[name]) return process.env[name];
  for (const p of ENV_FILES) {
    if (!existsSync(p)) continue;
    const m = readFileSync(p, 'utf8').match(new RegExp(`^\\s*${name}\\s*=\\s*"?([^"\\r\\n]+)"?`, 'm'));
    if (m) return m[1].trim();
  }
  return undefined;
}

// "Sarah", an ElevenLabs built-in voice (free plans can't use Voice Library voices through the API)
const VOICE = env('NADI_VOICE_ID') ?? 'EXAVITQu4vr4xnSDxMaL';
const MODEL = env('NADI_VOICE_MODEL') ?? 'eleven_v4';
// a model per language, e.g. --models hi=eleven_flash_v2_5 (half the credits; Flash speaks Hindi and English, not Gujarati)
const MODELS: Record<string, string> = Object.fromEntries((opt('models') ?? env('NADI_VOICE_MODELS') ?? 'hi=eleven_flash_v2_5,en=eleven_flash_v2_5').split(',').filter(Boolean).map((x) => x.split('=')));
const modelFor = (lang: string) => MODELS[lang] ?? MODEL;
const COST: Record<string, number> = { eleven_flash_v2_5: 0.5, eleven_turbo_v2_5: 0.5 };
const credits = (xs: { text: string; lang: string }[]) => Math.round(xs.reduce((s, j) => s + j.text.length * (COST[modelFor(j.lang)] ?? 1), 0));
const KEY = env(opt('key-name') ?? 'ELEVENLABS_API_KEY');

interface Manifest { voice: string; model: string; models?: Record<string, string>; clips: Record<string, string> }
const manifestPath = join(OUT, 'manifest.json');
const manifest: Manifest = existsSync(manifestPath)
  ? JSON.parse(readFileSync(manifestPath, 'utf8'))
  : { voice: VOICE, model: MODEL, clips: {} };
if (manifest.voice !== VOICE) {
  console.log(`Voice changed (${manifest.voice} -> ${VOICE}): recording again.`);
  manifest.voice = VOICE; manifest.clips = {};
}
manifest.model = MODEL;
manifest.models = { ...(manifest.models ?? {}), ...Object.fromEntries(['gu', 'hi', 'en'].map((l) => [l, modelFor(l)])) };
const save = () => { mkdirSync(OUT, { recursive: true }); writeFileSync(manifestPath, JSON.stringify(manifest, null, 1)); };

// all three languages by default (--lang gu,hi to limit)
const only = (opt('lang') ?? env('NADI_VOICE_LANGS') ?? 'gu,hi,en').split(',');
const jobs = allVoiceLines()
  .filter(({ lang }) => only.includes(lang))
  .flatMap(({ lang, lines }) => lines.map((text) => {
    const file = `${lang}/${createHash('sha1').update(`${VOICE}|${modelFor(lang)}|${lang}|${text}`).digest('hex').slice(0, 12)}.mp3`;
    return { lang, text, key: `${lang}|${text}`, file };
  }));
// number words first: if credits run out part-way, readings still get the recorded voice
const isNumber = (j: { lang: string; text: string }) => allNumberWords(j.lang as 'gu' | 'hi' | 'en').includes(j.text);
const todo = jobs.filter((j) => !(manifest.clips[j.key] === j.file && existsSync(join(OUT, j.file))))
  .sort((a, b) => Number(isNumber(b)) - Number(isNumber(a)));
const chars = (xs: { text: string }[]) => xs.reduce((s, j) => s + j.text.length, 0);

console.log(`Nadi voice: ${jobs.length} clips (${chars(jobs)} characters) in ${only.join(', ')}; ${jobs.length - todo.length} already recorded.`);
for (const lang of ['gu', 'hi', 'en']) {
  const mine = todo.filter((j) => j.lang === lang);
  if (mine.length) console.log(`  ${lang}: ${mine.length} to record, ${chars(mine)} characters, about ${credits(mine)} credits with ${modelFor(lang)}`);
}
console.log(`  to spend now: about ${credits(todo)} ElevenLabs credits (voice ${VOICE})`);
if (opt('list')) { writeFileSync(opt('list')!, JSON.stringify(jobs, null, 1)); console.log(`clip list written to ${opt('list')}`); process.exit(0); }
if (flag('dry-run')) process.exit(0);
if (!KEY) {
  console.error('\nELEVENLABS_API_KEY is not set. Put ELEVENLABS_API_KEY=... in .env.local (git ignores it) and run again.');
  process.exit(1);
}

const limit = Number(opt('limit') ?? Infinity);
const queue = todo.slice(0, limit);
let useLanguageCode = true;
let done = 0, failed = 0;

async function record(j: (typeof queue)[number]): Promise<void> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const body: Record<string, unknown> = { text: j.text, model_id: modelFor(j.lang) };
    if (useLanguageCode) body.language_code = j.lang;
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
      method: 'POST', headers: { 'xi-api-key': KEY!, 'content-type': 'application/json', accept: 'audio/mpeg' }, body: JSON.stringify(body),
    });
    if (r.ok) {
      const audio = Buffer.from(await r.arrayBuffer());
      mkdirSync(join(OUT, j.lang), { recursive: true });
      writeFileSync(join(OUT, j.file), audio);
      manifest.clips[j.key] = j.file;
      done++;
      if (done % 25 === 0) { save(); console.log(`  ${done}/${queue.length}`); }
      return;
    }
    const msg = await r.text();
    if ((r.status === 400 || r.status === 422) && useLanguageCode && /language/i.test(msg)) { useLanguageCode = false; continue; }
    if (/quota|credits|insufficient/i.test(msg)) throw new Error(`This key is out of ElevenLabs credits: ${msg.slice(0, 160)}`);
    if (r.status === 401) throw new Error('ElevenLabs refused the key (401). Check ELEVENLABS_API_KEY.');
    if (r.status === 402 || /paid_plan_required|library voices/i.test(msg)) {
      throw new Error('This account is on the free plan, and free plans cannot use Voice Library voices through the API. Upgrade it (Starter is enough), or set NADI_VOICE_ID to a voice you designed in this account.');
    }
    if (r.status === 404 || /voice_not_found|voice.*not.*found/i.test(msg)) {
      throw new Error(`Voice ${VOICE} isn't in this account's library. Add it at https://elevenlabs.io/app/voice-library (search its name), or set NADI_VOICE_ID.`);
    }
    if (r.status === 429 || r.status >= 500) { await new Promise((ok) => setTimeout(ok, 2000 * (attempt + 1))); continue; }
    throw new Error(`ElevenLabs ${r.status}: ${msg.slice(0, 200)}`);
  }
  failed++;
  console.warn(`  gave up on: ${j.lang} "${j.text}"`);
}

let next = 0;
const worker = async () => { while (next < queue.length) await record(queue[next++]); };
try {
  await Promise.all([worker(), worker()]);  // free plans allow 2 requests at a time
} catch (e) {
  save();
  console.error(`\nStopped: ${(e as Error).message}\nRecorded ${done} clips; run again to continue (nothing is recorded twice).`);
  process.exit(1);
}
save();
console.log(`Recorded ${done} clips${failed ? `, ${failed} failed (run again)` : ''}. They're in public/voice/; commit them and deploy.`);
