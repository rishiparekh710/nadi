// One spoken turn, shared by the home screen and the guided checks: understand it, save it, open the emergency
// guide if needed, and say the answer out loud.

import { useSyncExternalStore } from 'react';
import { describe } from '../components/ui';
import { understand, type Pending, type Turn } from '../lib/understand';
import type { Guide, Home } from '../lib/types';
import { diary, randomId } from './store';
import { speak } from './speech';
import { careSheet } from '../components/Care';
import { careFor } from '../lib/care';

// ---------- the emergency sheet, open from anywhere ----------
export interface Alarm { guide: Guide; what: string }
let alarm: Alarm | null = null;
const subs = new Set<() => void>();
export const alarms = {
  get: () => alarm,
  set(a: Alarm | null) { alarm = a; subs.forEach((s) => s()); },
  subscribe(s: () => void) { subs.add(s); return () => subs.delete(s); },
};
export const useAlarm = () => useSyncExternalStore(alarms.subscribe, alarms.get);

/** Understand, save, alarm, speak. Resolves when the answer has been spoken. */
export async function takeTurn(guesses: string[], home: Home, pending?: Pending, onTurn?: (t: Turn) => void): Promise<Turn> {
  const lang = home.lang;
  const t = understand(guesses, lang, diary.get().entries, { pending, familyName: home.familyName, makeId: () => randomId('e_', 22) });
  if (t.undo) diary.removeLast();
  if (t.entries.length) diary.add(t.entries);
  onTurn?.(t);
  if (t.reply.guide) {
    const what = t.entries.filter((e) => e.guide).map((e) => describe(e, lang).main).join(', ');
    alarms.set({ guide: t.reply.guide, what });
  }
  await speak(t.reply.speech, lang);
  if (t.heard.intent === 'doctor') careSheet.set(careFor(diary.get().entries));
  return t;
}
