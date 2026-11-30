// Listening and speaking, with what the browser already has: the Web Speech API listens in gu-IN / hi-IN /
// en-IN (Chrome on Android and desktop, Edge, Safari), speechSynthesis talks back. No keys. If the browser
// can't listen and the server has a Sarvam key, the phone records a few seconds and the server transcribes it.

import { SPEECH_LANG } from '../lib/i18n';
import { fixed, numberWords, plain, type Speech } from '../lib/speech';
import type { Lang } from '../lib/types';

/* The Web Speech API isn't in TypeScript's DOM types yet. */
interface Alternative { transcript: string; confidence: number }
interface Result { isFinal: boolean; length: number; [i: number]: Alternative }
interface RecognitionEvent { resultIndex: number; results: { length: number; [i: number]: Result } }
interface Recognition {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number;
  onresult: ((e: RecognitionEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  onaudiostart: (() => void) | null;
  onstart: (() => void) | null;
  start(): void; stop(): void; abort(): void;
}
type RecognitionCtor = new () => Recognition;

const Ctor: RecognitionCtor | undefined = typeof window !== 'undefined'
  ? ((window as unknown as Record<string, RecognitionCtor>).SpeechRecognition ?? (window as unknown as Record<string, RecognitionCtor>).webkitSpeechRecognition)
  : undefined;

export const canListen = () => !!Ctor;

export type ListenError = 'blocked' | 'nothing' | 'failed';

export interface Listening {
  /** every way the recogniser heard it, best first; empty if nothing was said */
  done: Promise<string[]>;
  stop(): void;
}

/** @param onReady the microphone is really recording now: a chime sounds, and the screen can say "Speak now" */
export function listen(lang: Lang, onPartial: (text: string) => void, onReady?: () => void): Listening {
  if (!Ctor) return { done: Promise.reject<string[]>('failed' as ListenError), stop() {} };
  const r = new Ctor();
  r.lang = SPEECH_LANG[lang];
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 4;
  let finals: string[] = [];
  let latest = '';
  let ready = false;
  const nowReady = () => { if (ready) return; ready = true; chime(); navigator.vibrate?.(60); onReady?.(); };
  r.onaudiostart = nowReady;
  r.onstart = () => setTimeout(nowReady, 600);  // some browsers never report the audio starting
  const done = new Promise<string[]>((ok, bad) => {
    r.onresult = (e) => {
      let text = '';
      for (let i = 0; i < e.results.length; i++) {
        const res = e.results[i];
        text += res[0].transcript;
        if (res.isFinal) finals = Array.from({ length: res.length }, (_, k) => res[k].transcript.trim()).filter(Boolean);
      }
      latest = text.trim();
      onPartial(latest);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') bad('blocked' as ListenError);
      else if (e.error === 'no-speech' || e.error === 'aborted') ok([]);
      else bad('failed' as ListenError);
    };
    r.onend = () => { ready = true; ok(finals.length ? finals : latest ? [latest] : []); };
  });
  try { r.start(); } catch { /* already started */ }
  return { done, stop: () => { try { r.stop(); } catch { /* ended */ } } };
}

/** Record a few seconds and have the server transcribe it (only when the server has a key). */
export async function recordForServer(lang: Lang, seconds = 6, onLevel?: (on: boolean) => void): Promise<string[]> {
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const rec = new MediaRecorder(stream);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const stopped = new Promise((ok) => (rec.onstop = ok));
  rec.start();
  onLevel?.(true);
  setTimeout(() => rec.state !== 'inactive' && rec.stop(), seconds * 1000);
  await stopped;
  onLevel?.(false);
  stream.getTracks().forEach((t) => t.stop());
  const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
  const r = await fetch(`/api/stt?lang=${SPEECH_LANG[lang]}`, { method: 'POST', headers: { 'content-type': blob.type }, body: blob });
  if (!r.ok) throw new Error('stt');
  const { text } = await r.json();
  return text ? [text] : [];
}

let tones: AudioContext | null = null;
/** Two short rising notes: "your turn". */
export function chime() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const c = (tones ??= new AC());
    c.resume();
    [880, 1320].forEach((f, i) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * 0.09;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g).connect(c.destination);
      o.start(t); o.stop(t + 0.12);
    });
  } catch { /* no sound on this phone */ }
}

// ---------- speaking ----------

let voices: SpeechSynthesisVoice[] = [];
if (typeof speechSynthesis !== 'undefined') {
  const refresh = () => (voices = speechSynthesis.getVoices());
  refresh();
  speechSynthesis.addEventListener?.('voiceschanged', refresh);
}

export const canSpeak = (lang: Lang) =>
  typeof speechSynthesis !== 'undefined' && (lang === 'en' || voices.length === 0 || voices.some((v) => v.lang.toLowerCase().startsWith(lang)));

// ---------- the recorded voice ----------
// public/voice/manifest.json maps "gu|સુગર" to a clip recorded once with ElevenLabs (scripts/render-voices.ts).
// A line is played clip after clip, with the silence at each clip's edges trimmed so it flows as one sentence.
// If any piece of a line hasn't been recorded, the whole line is read by the phone's own voice instead.

interface Manifest { voice?: string; model?: string; clips: Record<string, string> }
let manifest: Manifest | null = null;
let manifestLoad: Promise<void> | undefined;
export const loadVoice = () => (manifestLoad ??= fetch('/voice/manifest.json', { cache: 'no-cache' })
  .then((r) => (r.ok ? r.json() : null))
  .then((m) => { manifest = m && m.clips && Object.keys(m.clips).length ? m : null; })
  .catch(() => { manifest = null; }));
if (typeof window !== 'undefined') loadVoice();

/** Which voice said the last line: the recorded one, or the phone's own (a piece wasn't recorded). */
export let lastVoice: 'recorded' | 'browser' | '' = '';
if (typeof window !== 'undefined') Object.defineProperty(window, '__nadiVoice', { get: () => lastVoice });

/** Whether lines are spoken by the recorded voice (true) or the phone's own (false). */
export const hasRecordedVoice = () => !!manifest;

export type Clip = { url: string; gap: number };
const clipsFor = (speech: Speech, lang: Lang) => (manifest ? planClips(speech, lang, manifest.clips) : null);

/** The recorded clips that say a line, in order with the pause after each; null if any piece isn't recorded. */
export function planClips(speech: Speech, lang: Lang, clips: Record<string, string>): Clip[] | null {
  if (!speech.length) return null;
  const out: Clip[] = [];
  for (const part of speech) {
    const words = 'num' in part ? numberWords(part.num, lang) : [part.text];
    if (!words) return null;
    for (let i = 0; i < words.length; i++) {
      const file = clips[`${lang}|${words[i]}`];
      if (!file) return null;
      const end = 'text' in part && /[.!?।]$/.test(part.text);
      out.push({ url: `/voice/${file}`, gap: 'num' in part ? (i < words.length - 1 ? 0.02 : 0.08) : end ? 0.3 : 0.12 });
    }
  }
  return out;
}

let ctx: AudioContext | null = null;
const decoded = new Map<string, Promise<AudioBuffer>>();
let sources: AudioBufferSourceNode[] = [];
let token = 0;

/** A clip without the quiet at its start and end. */
function trim(b: AudioBuffer): AudioBuffer {
  const d = b.getChannelData(0), th = 0.012, pad = Math.round(b.sampleRate * 0.025);
  let a = 0, z = d.length - 1;
  while (a < z && Math.abs(d[a]) < th) a++;
  while (z > a && Math.abs(d[z]) < th) z--;
  a = Math.max(0, a - pad); z = Math.min(d.length - 1, z + pad);
  if (z - a < b.sampleRate * 0.05) return b;
  const out = ctx!.createBuffer(b.numberOfChannels, z - a + 1, b.sampleRate);
  for (let c = 0; c < b.numberOfChannels; c++) out.copyToChannel(b.getChannelData(c).subarray(a, z + 1), c);
  return out;
}
const load = (url: string) => {
  let p = decoded.get(url);
  if (!p) {
    p = fetch(url).then((r) => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); }).then((ab) => ctx!.decodeAudioData(ab)).then(trim);
    p.catch(() => decoded.delete(url));
    decoded.set(url, p);
  }
  return p;
};

const audio = () => {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  return (ctx ??= new AC());
};
/** Start the audio, giving up after a moment: while a browser blocks sound, resume() never finishes. */
const resume = async (c: AudioContext) => {
  if (c.state !== 'running') await Promise.race([c.resume().catch(() => {}), new Promise((ok) => setTimeout(ok, 500))]);
  return (c.state as string) === 'running';
};

/** Whether the app may speak before anyone has touched the screen. */
export async function canAutoplay(): Promise<boolean> {
  try { return await resume(audio()); } catch { return false; }
}

/** Called on a touch: browsers (iPhones above all) only allow sound that was started from one. */
export function unlockAudio() {
  try {
    const c = audio();
    if (c.state === 'running') return;
    c.resume();
    const src = c.createBufferSource();
    src.buffer = c.createBuffer(1, 1, 22050);
    src.connect(c.destination);
    src.start();
    tones?.resume();
  } catch { /* no sound on this phone */ }
}
if (typeof document !== 'undefined') {
  for (const type of ['pointerdown', 'touchend', 'keydown']) document.addEventListener(type, unlockAudio, { capture: true, passive: true });
}

async function playClips(clips: Clip[]): Promise<boolean> {
  try {
    if (!(await resume(audio()))) return false;
    const mine = ++token;
    const bufs = await Promise.all(clips.map((c) => load(c.url)));
    if (!ctx) return false;
    if (mine !== token) return true;  // something newer is being said
    let t = ctx.currentTime + 0.05;
    sources = bufs.map((b, i) => {
      const src = ctx!.createBufferSource();
      src.buffer = b;
      src.connect(ctx!.destination);
      src.start(t);
      t += b.duration + (i < bufs.length - 1 ? clips[i].gap : 0);
      return src;
    });
    await new Promise((ok) => setTimeout(ok, (t - ctx!.currentTime) * 1000));
    return true;
  } catch {
    return false;
  }
}

function browserVoice(text: string, lang: Lang): Promise<void> {
  if (typeof speechSynthesis === 'undefined' || !text) return Promise.resolve();
  speechSynthesis.cancel();
  return new Promise((ok) => {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = SPEECH_LANG[lang];
    const voice = voices.find((v) => v.lang === SPEECH_LANG[lang]) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang));
    if (voice) u.voice = voice;
    u.rate = lang === 'en' ? 0.95 : 0.9;
    u.onend = () => ok();
    u.onerror = () => ok();
    // Chrome sometimes never fires onend for long text: don't hang the conversation
    setTimeout(ok, 1500 + text.length * 90);
    speechSynthesis.speak(u);
  });
}

/** Say it out loud, in the recorded voice when every piece has been recorded; resolves when finished. */
export async function speak(what: string | Speech, lang: Lang): Promise<void> {
  stopSpeaking();
  const speech = typeof what === 'string' ? fixed(what) : what;
  if (!speech.length) return;
  await Promise.race([loadVoice(), new Promise((ok) => setTimeout(ok, 800))]);
  const clips = clipsFor(speech, lang);
  if (clips && (await playClips(clips))) { lastVoice = 'recorded'; return; }
  lastVoice = 'browser';
  return browserVoice(plain(speech), lang);
}

export function stopSpeaking() {
  token++;
  for (const s of sources) { try { s.stop(); } catch { /* already ended */ } }
  sources = [];
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}

/** A short two-tone alarm for the family screen (WebAudio, no sound files). */
export function beep(times = 3) {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  for (let i = 0; i < times * 2; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = i % 2 ? 660 : 880;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.25);
    g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + i * 0.25 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.25 + 0.22);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + i * 0.25);
    o.stop(ctx.currentTime + i * 0.25 + 0.24);
  }
  setTimeout(() => ctx.close(), times * 600);
}
