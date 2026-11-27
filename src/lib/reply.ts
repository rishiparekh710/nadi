// What the app says back after it has heard something: the reading and what it means, the meal and what it
// did last time, the week, or the question it needs answered.

import { foodName, FOOD } from './foods';
import { fill, GUIDES, SAY, UI } from './i18n';
import { bestAndWorst, mealEffects, week } from './insight';
import { worstGuide } from './judge';
import type { Heard } from './parse';
import type { Entry, EntryData, FoodItem, Guide, Lang, Level } from './types';

export interface Done { data: EntryData; level: Level; guide?: Guide }

const say = (key: keyof typeof SAY, lang: Lang, vars?: Record<string, string | number>) => fill(SAY[key][lang], vars);

const qtyText = (q: number) => (q === 0.5 ? '½' : q === 1.5 ? '1½' : String(q));

export function foodList(items: FoodItem[] | string[], lang: Lang): string {
  const names = items.map((f) => (typeof f === 'string' ? foodName(f, lang) : (f.qty !== 1 ? `${qtyText(f.qty)} ` : '') + foodName(f.id, lang)));
  if (names.length <= 1) return names.join('');
  return names.slice(0, -1).join(', ') + SAY.and[lang] + names[names.length - 1];
}

function sayOne(d: Done, lang: Lang, history: Entry[]): string {
  const x = d.data;
  switch (x.kind) {
    case 'sugar': {
      const key = d.level === 'low' ? 'sugar_low' : d.level === 'urgent' ? 'sugar_urgent' : d.level === 'high' ? 'sugar_high'
        : d.level === 'watch' ? 'sugar_watch' : x.when === 'fasting' ? 'sugar_good_fasting' : 'sugar_good';
      return say(key, lang, { v: x.value });
    }
    case 'bp': {
      const low = x.sys < 90 || x.dia < 60;
      const key = d.level === 'urgent' ? 'bp_urgent' : d.level === 'high' ? 'bp_high' : low ? 'bp_low' : d.level === 'watch' ? 'bp_watch' : 'bp_good';
      return say(key, lang, { s: x.sys, d: x.dia }) + (x.pulse ? ' ' + say('pulse', lang, { p: x.pulse }) : '');
    }
    case 'meal': {
      const base = say('meal', lang, { items: foodList(x.items, lang) });
      const key = x.items.map((f) => f.id).sort().join('+');
      const known = mealEffects(history).find((e) => e.key === key);
      if (known) return `${base} ${say('meal_known', lang, { v: known.avg })}`;
      const risky = x.items.some((f) => FOOD[f.id]?.load !== 'low');
      return risky ? `${base} ${say('meal_check', lang)}` : base;
    }
    case 'med':
      return say('med', lang);
    case 'symptom':
      return '';
  }
}

export interface Reply { text: string; guide?: Guide }

/**
 * @param done what was saved, judged
 * @param history the diary before this sentence
 */
export function reply(heard: Heard, done: Done[], lang: Lang, history: Entry[], opts: { familyName?: string; now?: number } = {}): Reply {
  if (heard.intent === 'log') {
    const parts = done.map((d) => sayOne(d, lang, history)).filter(Boolean);
    if (heard.medNotTaken) parts.push(say('med_not', lang));
    if (heard.ask) parts.push(say(heard.ask === 'sugar_value' ? 'ask_sugar' : 'ask_bp', lang));
    const guide = worstGuide(done.map((d) => d.guide));
    if (guide) {
      const g = GUIDES[guide][lang];
      parts.push(g.title + '.', ...g.steps.map((s) => fill(s, { time: new Date(opts.now ?? Date.now()).toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: 'numeric', minute: '2-digit' }) })));
      if (opts.familyName) parts.push(say('family_told', lang, { name: opts.familyName }));
    }
    return { text: parts.join(' '), guide };
  }
  if (heard.intent === 'summary') {
    const w = week(history, opts.now);
    if (!w.readings) return { text: say('sum_none', lang) };
    const parts: string[] = [];
    if (w.fasting) parts.push(say('sum_fasting', lang, { v: w.fasting }));
    if (w.afterMeal) parts.push(say('sum_after', lang, { v: w.afterMeal }));
    if (w.bp) parts.push(say('sum_bp', lang, { s: w.bp.sys, d: w.bp.dia }));
    if (w.high) parts.push(say('sum_high', lang, { n: w.high }));
    return { text: parts.join(' ') };
  }
  if (heard.intent === 'insight') return { text: insightLine(history, lang) ?? UI.insightEmpty[lang] };
  if (heard.intent === 'help') return { text: say('help', lang) };
  if (heard.intent === 'undo') return { text: history.length ? say('undone', lang) : say('nothing_to_undo', lang) };
  return { text: say('not_understood', lang) };
}

/** "After thepla and tea your sugar went to 210 on average. After bajra rotla and sabzi, only 140." */
export function insightLine(history: Entry[], lang: Lang): string | undefined {
  const { worst, best } = bestAndWorst(history);
  if (!worst) return undefined;
  if (!best) return say('insight_one', lang, { worst: foodList(worst.foods, lang), wv: worst.avg });
  return say('insight_two', lang, { worst: foodList(worst.foods, lang), wv: worst.avg, best: foodList(best.foods, lang), bv: best.avg });
}
