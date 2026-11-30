// What the app says back after it has heard something: the reading and what it means, the meal and what it did
// last time, the week, or the question it needs answered. Each reply comes as text for the screen and as speech
// pieces for the recorded voice (speech.ts).

import { advise } from './advice';
import { CARE, careFor } from './care';
import { foodName, FOOD } from './foods';
import { fill, GUIDES, SAY, UI } from './i18n';
import { bestAndWorst, mealEffects, week } from './insight';
import { worstGuide } from './judge';
import type { Heard } from './parse';
import { fixed, foodSpeech, template, type Speech } from './speech';
import type { Entry, EntryData, FoodItem, Guide, Lang, Level } from './types';

export interface Done { data: EntryData; level: Level; guide?: Guide }

/** A line: what's shown and what's spoken. */
export interface Line { text: string; speech: Speech }
type Vars = Record<string, string | number | Speech>;

const textVars = (vars: Vars) => Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, Array.isArray(v) ? '' : v])) as Record<string, string | number>;

/** A SAY line with its gaps filled. Food lists are passed as { text, speech } through `foods`. */
function line(key: keyof typeof SAY, lang: Lang, vars: Vars = {}, foods: Record<string, Line> = {}): Line {
  const tv = textVars(vars);
  for (const [k, f] of Object.entries(foods)) tv[k] = f.text;
  const sv: Record<string, string | number | Speech> = { ...vars };
  for (const [k, f] of Object.entries(foods)) sv[k] = f.speech;
  return { text: fill(SAY[key][lang], tv), speech: template(SAY[key][lang], sv) };
}

const join = (lines: Line[]): Line => ({ text: lines.map((l) => l.text).filter(Boolean).join(' '), speech: lines.flatMap((l) => l.speech) });

const qtyText = (q: number) => (q === 0.5 ? '½' : q === 1.5 ? '1½' : String(q));

export function foodList(items: FoodItem[] | string[], lang: Lang): string {
  const names = items.map((f) => (typeof f === 'string' ? foodName(f, lang) : (f.qty !== 1 ? `${qtyText(f.qty)} ` : '') + foodName(f.id, lang)));
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + SAY.and[lang] + names[names.length - 1];
}
export const foodLine = (items: FoodItem[] | string[], lang: Lang): Line => ({ text: foodList(items, lang), speech: foodSpeech(items, lang) });

function sayOne(d: Done, lang: Lang, history: Entry[]): Line | null {
  const x = d.data;
  switch (x.kind) {
    case 'sugar': {
      const key = d.level === 'low' ? 'sugar_low' : d.level === 'urgent' ? 'sugar_urgent' : d.level === 'high' ? 'sugar_high'
        : d.level === 'watch' ? 'sugar_watch' : x.when === 'fasting' ? 'sugar_good_fasting' : 'sugar_good';
      return line(key, lang, { v: x.value });
    }
    case 'bp': {
      const low = x.sys < 90 || x.dia < 60;
      const key = d.level === 'urgent' ? 'bp_urgent' : d.level === 'high' ? 'bp_high' : low ? 'bp_low' : d.level === 'watch' ? 'bp_watch' : 'bp_good';
      const main = line(key, lang, { s: x.sys, d: x.dia });
      return x.pulse ? join([main, line('pulse', lang, { p: x.pulse })]) : main;
    }
    case 'meal': {
      const base = line('meal', lang, {}, { items: foodLine(x.items, lang) });
      const key = x.items.map((f) => f.id).sort().join('+');
      const known = mealEffects(history).find((e) => e.key === key);
      if (known) return join([base, line('meal_known', lang, { v: known.avg })]);
      const risky = x.items.some((f) => FOOD[f.id]?.load !== 'low');
      return risky ? join([base, line('meal_check', lang)]) : base;
    }
    case 'med':
      return line('med', lang);
    case 'symptom':
      return null;
  }
}

/** A saved reading said again ("Sugar 120. Good."), e.g. from the Today screen's speaker button. */
export const readingLine = (e: Entry, lang: Lang): Line | null => sayOne({ data: e.data, level: e.level, guide: e.guide }, lang, []);

/** An emergency guide, read in full. */
export function guideLine(guide: Guide, lang: Lang, now = Date.now()): Line {
  const g = GUIDES[guide][lang];
  const time = new Date(now).toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: 'numeric', minute: '2-digit' });
  return {
    text: [g.title + '.', ...g.steps.map((s) => fill(s, { time }))].join(' '),
    speech: [...fixed(g.title), ...g.steps.flatMap((s) => template(s, {}))],
  };
}

export interface Reply { text: string; speech: Speech; guide?: Guide }

/**
 * @param done what was saved, judged
 * @param history the diary before this sentence
 */
export function reply(heard: Heard, done: Done[], lang: Lang, history: Entry[], opts: { familyName?: string; now?: number } = {}): Reply {
  if (heard.intent === 'log') {
    const lines = done.map((d) => sayOne(d, lang, history)).filter((l): l is Line => !!l);
    if (heard.medNotTaken) lines.push(line('med_not', lang));
    if (heard.ask) lines.push(line(heard.ask === 'sugar_value' ? 'ask_sugar' : 'ask_bp', lang));
    const guide = worstGuide(done.map((d) => d.guide));
    if (guide) {
      lines.push(guideLine(guide, lang, opts.now));
      if (opts.familyName) {
        const shown = line('family_told', lang, { name: opts.familyName });
        lines.push({ text: shown.text, speech: line('family_told_voice', lang).speech });
      }
    }
    return { ...join(lines), guide };
  }
  if (heard.intent === 'summary') {
    const w = week(history, opts.now);
    if (!w.readings) return line('sum_none', lang);
    const lines: Line[] = [];
    if (w.fasting) lines.push(line('sum_fasting', lang, { v: w.fasting }));
    if (w.afterMeal) lines.push(line('sum_after', lang, { v: w.afterMeal }));
    if (w.bp) lines.push(line('sum_bp', lang, { s: w.bp.sys, d: w.bp.dia }));
    if (w.high) lines.push(line('sum_high', lang, { n: w.high }));
    return join(lines);
  }
  if (heard.intent === 'insight') return insight(history, lang) ?? { text: UI.insightEmpty[lang], speech: fixed(UI.insightEmpty[lang]) };
  if (heard.intent === 'check_sugar' || heard.intent === 'check_bp') return line('okay_check', lang);
  if (heard.intent === 'doctor') {
    const c = CARE[careFor(history, opts.now)];
    return { text: `${c.title[lang]}. ${c.body[lang]}`, speech: [...fixed(c.title[lang]), ...fixed(c.body[lang])] };
  }
  if (heard.intent === 'advice') {
    const a = advise(history, lang, opts.now).slice(0, 2);
    if (!a.length) return line('no_advice', lang);
    return { text: a.map((x) => `${x.title}. ${x.body}`).join(' '), speech: a.flatMap((x) => x.speech) };
  }
  if (heard.intent === 'help') return line('help', lang);
  if (heard.intent === 'undo') return history.length ? line('undone', lang) : line('nothing_to_undo', lang);
  return line('not_understood', lang);
}

/** "After thepla and tea your sugar went to 210 on average. After bajra rotla and sabzi, only 140." */
export function insight(history: Entry[], lang: Lang): Line | undefined {
  const { worst, best } = bestAndWorst(history);
  if (!worst) return undefined;
  if (!best) return line('insight_one', lang, { wv: worst.avg }, { worst: foodLine(worst.foods, lang) });
  return line('insight_two', lang, { wv: worst.avg, bv: best.avg }, { worst: foodLine(worst.foods, lang), best: foodLine(best.foods, lang) });
}
export const insightLine = (history: Entry[], lang: Lang) => insight(history, lang)?.text;
