// Listening and speaking, with what the browser already has: the Web Speech API listens in gu-IN / hi-IN /
// en-IN (Chrome on Android and desktop, Edge, Safari), speechSynthesis talks back. No keys. If the browser
// can't listen and the server has a Sarvam key, the phone records a few seconds and the server transcribes it.

import { SPEECH_LANG } from '../lib/i18n';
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

export function listen(lang: Lang, onPartial: (text: string) => void): Listening {
  if (!Ctor) return { done: Promise.reject<string[]>('failed' as ListenError), stop() {} };
  const r = new Ctor();
  r.lang = SPEECH_LANG[lang];
  r.interimResults = true;
  r.continuous = false;
  r.maxAlternatives = 4;
  let finals: string[] = [];
  let latest = '';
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
    r.onend = () => ok(finals.length ? finals : latest ? [latest] : []);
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

// ---------- speaking ----------

let voices: SpeechSynthesisVoice[] = [];
if (typeof speechSynthesis !== 'undefined') {
  const refresh = () => (voices = speechSynthesis.getVoices());
  refresh();
  speechSynthesis.addEventListener?.('voiceschanged', refresh);
}

export const canSpeak = (lang: Lang) =>
  typeof speechSynthesis !== 'undefined' && (lang === 'en' || voices.length === 0 || voices.some((v) => v.lang.toLowerCase().startsWith(lang)));

/** Say it out loud; resolves when finished (or straight away if the phone can't talk). */
export function speak(text: string, lang: Lang): Promise<void> {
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

export const stopSpeaking = () => typeof speechSynthesis !== 'undefined' && speechSynthesis.cancel();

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
