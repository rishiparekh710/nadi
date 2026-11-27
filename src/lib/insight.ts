// What the diary has learned: which meals are followed by high sugar for this person, and how the week went.
// A meal is linked to the first sugar reading taken 45 minutes to 4 hours after it (not a fasting reading).

import type { Entry, EntryData, SugarWhen } from './types';

const MIN = 60_000, HOUR = 60 * MIN, DAY = 24 * HOUR;
export const AFTER_FROM = 45 * MIN, AFTER_TO = 4 * HOUR;

export interface Effect {
  /** a food id, or several joined by "+" for a whole meal */
  key: string;
  foods: string[];
  avg: number;
  max: number;
  n: number;
}

type Sugar = Entry & { data: Extract<EntryData, { kind: 'sugar' }> };
type Meal = Entry & { data: Extract<EntryData, { kind: 'meal' }> };

const isSugar = (e: Entry): e is Sugar => e.data.kind === 'sugar';
const isMeal = (e: Entry): e is Meal => e.data.kind === 'meal';

/** Each meal with the sugar reading that followed it. */
export function pairs(entries: Entry[]): { meal: Meal; sugar: Sugar }[] {
  const sorted = [...entries].sort((a, b) => a.at - b.at);
  const out: { meal: Meal; sugar: Sugar }[] = [];
  const meals = sorted.filter(isMeal);
  for (const meal of meals) {
    const sugar = sorted.find((e): e is Sugar => isSugar(e) && e.data.when !== 'fasting'
      && e.at - meal.at >= AFTER_FROM && e.at - meal.at <= AFTER_TO);
    // a later meal in between means the reading belongs to that one
    if (sugar && !meals.some((m) => m.at > meal.at && m.at < sugar.at)) out.push({ meal, sugar });
  }
  return out;
}

function summarise(groups: Map<string, { foods: string[]; values: number[] }>): Effect[] {
  return [...groups.entries()].map(([key, g]) => ({
    key, foods: g.foods, n: g.values.length,
    avg: Math.round(g.values.reduce((s, v) => s + v, 0) / g.values.length), max: Math.max(...g.values),
  })).sort((a, b) => b.avg - a.avg || b.n - a.n);
}

/** Per food: the average sugar after meals that had it, highest first. */
export function foodEffects(entries: Entry[]): Effect[] {
  const g = new Map<string, { foods: string[]; values: number[] }>();
  for (const { meal, sugar } of pairs(entries)) {
    for (const f of meal.data.items) {
      const x = g.get(f.id) ?? { foods: [f.id], values: [] };
      x.values.push(sugar.data.value);
      g.set(f.id, x);
    }
  }
  return summarise(g);
}

/** Per whole meal ("thepla + tea"): the average sugar after it, highest first. */
export function mealEffects(entries: Entry[]): Effect[] {
  const g = new Map<string, { foods: string[]; values: number[] }>();
  for (const { meal, sugar } of pairs(entries)) {
    const foods = meal.data.items.map((f) => f.id).sort();
    const key = foods.join('+');
    const x = g.get(key) ?? { foods, values: [] };
    x.values.push(sugar.data.value);
    g.set(key, x);
  }
  return summarise(g);
}

/** The two meals worth telling the person about: the one followed by the highest sugar and the lowest. */
export function bestAndWorst(entries: Entry[]): { worst?: Effect; best?: Effect } {
  const m = mealEffects(entries);
  if (!m.length) return {};
  const worst = m[0], best = m[m.length - 1];
  if (m.length === 1 || worst.avg - best.avg < 15) return { worst };
  return { worst, best };
}

export interface Week {
  fasting?: number;
  afterMeal?: number;
  bp?: { sys: number; dia: number };
  readings: number;
  high: number;
  medDays: number;
  sugars: { at: number; value: number; when: SugarWhen }[];
}

const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((s, x) => s + x, 0) / xs.length) : undefined);

export function week(entries: Entry[], now = Date.now()): Week {
  const recent = entries.filter((e) => e.at > now - 7 * DAY && e.at <= now + MIN);
  const sugars = recent.filter(isSugar).sort((a, b) => a.at - b.at);
  const bps = recent.flatMap((e) => (e.data.kind === 'bp' ? [e.data] : []));
  const sys = avg(bps.map((b) => b.sys)), dia = avg(bps.map((b) => b.dia));
  return {
    fasting: avg(sugars.filter((s) => s.data.when === 'fasting').map((s) => s.data.value)),
    afterMeal: avg(sugars.filter((s) => s.data.when !== 'fasting').map((s) => s.data.value)),
    bp: sys && dia ? { sys, dia } : undefined,
    readings: sugars.length + bps.length,
    high: recent.filter((e) => (e.data.kind === 'sugar' || e.data.kind === 'bp') && e.level !== 'good' && e.level !== 'watch').length,
    medDays: new Set(recent.filter((e) => e.data.kind === 'med').map((e) => new Date(e.at).toDateString())).size,
    sugars: sugars.map((s) => ({ at: s.at, value: s.data.value, when: s.data.when })),
  };
}

/**
 * A sugar reading said without "fasting" or "after food": after a meal if one was logged 45 min to 4 h ago;
 * fasting if it's early morning and nothing has been eaten yet today.
 */
export function placeSugar(d: EntryData, entries: Entry[], now = Date.now()): EntryData {
  if (d.kind !== 'sugar' || d.when !== 'random') return d;
  const meals = entries.filter(isMeal);
  if (meals.some((m) => now - m.at >= AFTER_FROM && now - m.at <= AFTER_TO)) return { ...d, when: 'after_meal' };
  const today = new Date(now);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (today.getHours() < 10 && !meals.some((m) => m.at >= start)) return { ...d, when: 'fasting' };
  return d;
}
