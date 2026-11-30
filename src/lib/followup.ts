// After a check, two questions: what did you eat, and did you take your medicine. Which to ask, when the meal
// probably happened, and what a spoken answer means. Pure; the card is in components/FollowUp.tsx.

import { hear } from './parse';
import { toLatin } from './translit';
import type { Entry, EntryData, Lang } from './types';

const HOUR = 3600e3;
const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** Food: not for a fasting reading, nor if a meal was logged in the last 4 hours. Medicine: not if logged today. */
export function questionsFor(entries: Entry[], reading: Entry, now = Date.now()): { food: boolean; med: boolean } {
  const fasting = reading.data.kind === 'sugar' && reading.data.when === 'fasting';
  return {
    food: !fasting && !entries.some((e) => e.data.kind === 'meal' && now - e.at < 4 * HOUR),
    med: !entries.some((e) => e.data.kind === 'med' && e.at >= startOfDay(now)),
  };
}

/** When the meal told after a check probably was: 2 hours before an after-meal sugar, otherwise 1 hour before. */
export const mealTime = (reading: Entry) => reading.at - (reading.data.kind === 'sugar' && reading.data.when === 'after_meal' ? 2 : 1) * HOUR;

export type Meal = Extract<EntryData, { kind: 'meal' }>;

/** The foods in a spoken answer, or null if none were named. */
export function mealFrom(guesses: string[], lang: Lang, at: number): Meal | null {
  for (const g of guesses) {
    const m = hear(g, lang, new Date(at)).items.find((x): x is Meal => x.kind === 'meal');
    if (m) return m;
  }
  return null;
}

/** "હા લીધી" / "नहीं ली" / "nothing" -> true, false, or null when it is neither. */
export function yesNo(guesses: string[]): boolean | null {
  for (const g of guesses) {
    const w = ` ${toLatin(g).toLowerCase().replace(/[^a-z' ]/g, ' ')} `.replace(/aa+/g, 'a').replace(/ii+/g, 'i');
    if (/ (no|not|nope|na|nahi|nahin|nathi|nai|nothing|skip|baki|bhuli|bhul|bhool|forgot) /.test(w)) return false;
    if (/ (yes|yeah|ya|ha|haa|han|haan|ji|ok|okay|taken|took|lidhi|lidhu|li|liya|liyu|kha) /.test(w)) return true;
  }
  return null;
}
