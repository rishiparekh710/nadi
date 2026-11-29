// What to do next: the recommendations that end every check and lead the Today screen. Rule-based and honest:
// every number comes from the person's own diary; the rest is standard home-care advice (check fasting before
// breakfast and 2 hours after meals, a short walk after meals, take a week of out-of-range readings to the doctor).
// It never touches medicine doses.

import { carbsOf, foodName, FOOD, LIGHT } from './foods';
import { SLOT, fill } from './i18n';
import { fixed, foodSpeech, template, type Speech } from './speech';
import { pairs, week } from './insight';
import type { Entry, Lang, MealSlot } from './types';

type Three = Record<Lang, string>;
const t3 = (en: string, gu: string, hi: string): Three => ({ en, gu, hi });

export type AdviceKind = 'walk' | 'check_after' | 'check_later' | 'doctor' | 'check_fasting' | 'med' | 'meal' | 'swap' | 'check_bp' | 'on_track';
export type AdviceAction = 'check_sugar' | 'check_bp' | 'speak' | 'share_doctor';

export interface Advice { kind: AdviceKind; title: string; body: string; action?: AdviceAction; foods?: string[]; speech: Speech }

/** A food list or a meal-time name: shown as text, spoken from recorded words. */
type Shown = { text: string; speech: Speech };

export const T = {
  walk: [t3('Take a 15-minute walk', '15 મિનિટ ચાલી આવો', '15 मिनट टहल आइए'),
    t3('Your last reading was {v}. A slow walk, especially after eating, helps bring sugar down.',
      'છેલ્લું રીડિંગ {v} હતું. ધીમું ચાલવાથી, ખાસ કરીને જમ્યા પછી, સુગર નીચે આવવામાં મદદ મળે છે.',
      'पिछली रीडिंग {v} थी. धीमी सैर से, ख़ासकर खाने के बाद, शुगर कम होने में मदद मिलती है.')],
  check_after: [t3('Check your sugar now', 'હવે સુગર તપાસો', 'अब शुगर जाँचिए'),
    t3('It\'s about 2 hours after {food}. This reading shows what that meal does to you.',
      '{food} ખાધાને લગભગ 2 કલાક થયા. આ રીડિંગથી ખબર પડશે કે એ જમવાની તમારા પર શું અસર થાય છે.',
      '{food} खाए लगभग 2 घंटे हुए. यह रीडिंग बताएगी कि उस खाने का आप पर क्या असर होता है.')],
  doctor: [t3('Show this week to your doctor', 'આ અઠવાડિયું ડૉક્ટરને બતાવો', 'यह हफ़्ता डॉक्टर को दिखाइए'),
    t3('{n} readings were out of range in the last 7 days. Send the summary before your next visit.',
      'છેલ્લા 7 દિવસમાં {n} રીડિંગ હદ બહાર હતાં. આગલી મુલાકાત પહેલાં સારાંશ મોકલો.',
      'पिछले 7 दिनों में {n} रीडिंग सीमा से बाहर थीं. अगली मुलाक़ात से पहले सारांश भेजिए.')],
  check_later: [t3('Check sugar at {time}', '{time} વાગ્યે સુગર તપાસો', '{time} बजे शुगर जाँचिए'),
    t3('A reading two hours after {food} shows what that meal does to you.',
      '{food} પછી બે કલાકે તપાસવાથી ખબર પડશે કે એ જમવાની તમારા પર શું અસર થાય છે.',
      '{food} के दो घंटे बाद जाँचने से पता चलेगा कि उस खाने का आप पर क्या असर होता है.')],
  check_later_voice: [t3('Check your sugar two hours after this meal.', 'આ જમવાના બે કલાક પછી સુગર તપાસો.', 'इस खाने के दो घंटे बाद शुगर जाँचिए.'), t3('', '', '')],
  check_fasting: [t3('Check fasting sugar', 'ખાલી પેટે સુગર તપાસો', 'खाली पेट शुगर जाँचिए'),
    t3('Before breakfast is the most useful reading of the day.', 'નાસ્તા પહેલાંનું રીડિંગ દિવસનું સૌથી કામનું રીડિંગ છે.', 'नाश्ते से पहले की रीडिंग दिन की सबसे काम की रीडिंग है.')],
  med: [t3('Medicine taken today?', 'આજે દવા લીધી?', 'आज दवाई ली?'),
    t3('Say "took my medicine" when you do, so your family knows.', 'લો ત્યારે "દવા લીધી" બોલો, એટલે ઘરનાને પણ ખબર રહે.', 'लें तो "दवाई ले ली" बोलिए, ताकि घरवालों को भी पता रहे.')],
  meal_best: [t3('{slot}: {foods}', '{slot}: {foods}', '{slot}: {foods}'),
    t3('Your best {slot} so far: your sugar averaged {v} after it.', 'અત્યાર સુધીનો તમારો સૌથી સારો {slot}: પછી સુગર સરેરાશ {v} રહી.', 'अब तक का आपका सबसे अच्छा {slot}: इसके बाद शुगर औसत {v} रही.')],
  meal_light: [t3('{slot}: {foods}', '{slot}: {foods}', '{slot}: {foods}'),
    t3('About {c} g of carbs: lighter on sugar than most. Check 2 hours later to see how it suits you.',
      'લગભગ {c} ગ્રામ કાર્બ્સ: સુગર ઓછી વધારે એવું. 2 કલાક પછી તપાસો કે તમને કેવું માફક આવે છે.',
      'लगभग {c} ग्राम कार्ब्स: शुगर कम बढ़ाने वाला. 2 घंटे बाद जाँचिए कि आपको कैसा सूट करता है.')],
  swap_tea: [t3('Try tea without sugar', 'ખાંડ વગરની ચા અજમાવો', 'बिना चीनी की चाय आज़माइए'),
    t3('After {worst}, your sugar averaged {wv}. The sugar in tea is the easiest thing to cut.',
      '{worst} પછી સુગર સરેરાશ {wv} રહી. ચામાંથી ખાંડ ઓછી કરવી સૌથી સહેલું છે.',
      '{worst} के बाद शुगर औसत {wv} रही. चाय में चीनी कम करना सबसे आसान है.')],
  swap: [t3('Go easy on {worst}', '{worst} ઓછું લો', '{worst} कम लीजिए'),
    t3('It sent your sugar to {wv} on average. Try a smaller helping, with dal or salad alongside.',
      'એનાથી સુગર સરેરાશ {wv} સુધી ગઈ. થોડું ઓછું લો, સાથે દાળ કે સલાડ લો.',
      'इससे शुगर औसत {wv} तक गई. थोड़ा कम लीजिए, साथ में दाल या सलाद लीजिए.')],
  check_bp: [t3('Check BP today', 'આજે બીપી તપાસો', 'आज बीपी जाँचिए'),
    t3('A reading at the same time each day gives your doctor a clear pattern.', 'રોજ એક જ સમયે માપવાથી ડૉક્ટરને સાફ ચિત્ર મળે છે.', 'रोज़ एक ही समय पर नापने से डॉक्टर को साफ़ तस्वीर मिलती है.')],
  on_track: [t3('You\'re on track', 'તમે બરાબર ચાલો છો', 'आप सही राह पर हैं'),
    t3('Most of this week\'s readings were in range. Keep checking at the same times.', 'આ અઠવાડિયાનાં મોટા ભાગનાં રીડિંગ બરાબર હતાં. એ જ સમયે તપાસતા રહો.', 'इस हफ़्ते की ज़्यादातर रीडिंग ठीक थीं. उसी समय जाँचते रहिए.')],
};

const HOUR = 3600e3, DAY = 24 * HOUR;
const and = (lang: Lang) => (lang === 'gu' ? ' અને ' : lang === 'hi' ? ' और ' : ' and ');
const names = (ids: string[], lang: Lang): Shown => {
  const n = ids.map((id) => foodName(id, lang));
  return { text: n.length <= 1 ? n.join('') : n.slice(0, -1).join(', ') + and(lang) + n[n.length - 1], speech: foodSpeech(ids, lang) };
};
const slotName = (slot: MealSlot, lang: Lang): Shown => ({ text: SLOT[slot][lang], speech: fixed(SLOT[slot][lang]) });
export const slotNow = (h: number): MealSlot => (h < 10 ? 'breakfast' : h < 15 ? 'lunch' : h < 18 ? 'snack' : 'dinner');
const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** The person's best meal for a part of the day: the one followed by the lowest sugar. */
export function bestFor(entries: Entry[], slot: MealSlot): { foods: string[]; avg: number } | undefined {
  const g = new Map<string, number[]>();
  for (const { meal, sugar } of pairs(entries)) {
    if (meal.data.slot !== slot) continue;
    const key = meal.data.items.map((f) => f.id).sort().join('+');
    g.set(key, [...(g.get(key) ?? []), sugar.data.value]);
  }
  const all = [...g.entries()].map(([k, v]) => ({ foods: k.split('+'), avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length) }));
  return all.sort((a, b) => a.avg - b.avg)[0];
}

export function advise(entries: Entry[], lang: Lang, now = Date.now()): Advice[] {
  const out: (Advice & { p: number })[] = [];
  const say = (kind: AdviceKind, key: keyof typeof T, p: number, vars: Record<string, string | number | Shown> = {}, extra: Partial<Advice> = {}, voiceTitle?: keyof typeof T) => {
    const tv = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v.text : v]));
    const sv = Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === 'object' ? v.speech : v]));
    const speech = [...template(T[voiceTitle ?? key][0][lang], sv), ...template(T[key][1][lang], sv)];
    out.push({ kind, p, title: fill(T[key][0][lang], tv), body: fill(T[key][1][lang], tv), speech, ...extra });
  };
  const h = new Date(now).getHours();
  const today = startOfDay(now);
  const sugars = entries.filter((e) => e.data.kind === 'sugar');
  const meals = entries.filter((e) => e.data.kind === 'meal');
  const lastSugar = sugars[sugars.length - 1];
  const lastMeal = meals[meals.length - 1];

  // a high reading after a meal, just now: walk
  // (not for 250+: that gets the emergency guide, and exercise isn't advised until it's checked again)
  if (lastSugar?.data.kind === 'sugar' && lastSugar.data.when !== 'fasting' && now - lastSugar.at < 1.5 * HOUR
    && lastSugar.level === 'high') say('walk', 'walk', 1, { v: lastSugar.data.value });

  // a meal about 2 hours ago with no reading since: check now, which is what teaches the app this meal
  if (lastMeal?.data.kind === 'meal' && now - lastMeal.at >= 1.25 * HOUR && now - lastMeal.at <= 3.5 * HOUR
    && !sugars.some((s) => s.at > lastMeal.at)) {
    say('check_after', 'check_after', 2, { food: names(lastMeal.data.items.map((f) => f.id).slice(0, 3), lang) }, { action: 'check_sugar' });
  } else if (lastMeal?.data.kind === 'meal' && now - lastMeal.at < 1.25 * HOUR && !sugars.some((s) => s.at > lastMeal.at)) {
    const time = new Date(lastMeal.at + 2 * HOUR).toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: 'numeric', minute: '2-digit' });
    say('check_later', 'check_later', 2, { time, food: names(lastMeal.data.items.map((f) => f.id).slice(0, 3), lang) }, {}, 'check_later_voice');
  }

  // a week with several readings out of range: the doctor should see it
  const recent = entries.filter((e) => e.at > now - 7 * DAY);
  const out_ = recent.filter((e) => (e.data.kind === 'sugar' && (e.level === 'urgent' || e.level === 'low' || (e.data.when === 'fasting' && e.level === 'high')))
    || (e.data.kind === 'bp' && (e.level === 'urgent' || e.data.sys >= 160)));
  if (out_.length >= 2) say('doctor', 'doctor', 3, { n: out_.length }, { action: 'share_doctor' });

  // morning, no fasting reading yet
  if (h >= 5 && h < 11 && !sugars.some((s) => s.at >= today && s.data.kind === 'sugar' && s.data.when === 'fasting')
    && !meals.some((m) => m.at >= today)) say('check_fasting', 'check_fasting', 4, {}, { action: 'check_sugar' });

  // medicine is usually taken, but not yet today
  const medDays = new Set(recent.filter((e) => e.data.kind === 'med').map((e) => startOfDay(e.at)));
  if (h >= 11 && medDays.size >= 2 && !medDays.has(today)) say('med', 'med', 5, {}, { action: 'speak' });

  // the next meal: their own best for this part of the day, or a lighter idea
  const slot = slotNow(h);
  const best = bestFor(entries, slot);
  if (best && best.avg <= 180) say('meal', 'meal_best', 6, { slot: slotName(slot, lang), foods: names(best.foods, lang), v: best.avg }, { foods: best.foods });
  else {
    const pick = LIGHT[slot][new Date(now).getDate() % LIGHT[slot].length];
    say('meal', 'meal_light', 6, { slot: slotName(slot, lang), foods: names(pick, lang), c: carbsOf(pick.map((id) => ({ id, qty: 1 }))) }, { foods: pick });
  }

  // the meal that sends sugar highest: a swap
  const groups = new Map<string, number[]>();
  for (const { meal, sugar } of pairs(entries)) {
    const key = meal.data.items.map((f) => f.id).sort().join('+');
    groups.set(key, [...(groups.get(key) ?? []), sugar.data.value]);
  }
  const worst = [...groups.entries()].map(([k, v]) => ({ foods: k.split('+'), avg: Math.round(v.reduce((a, b) => a + b, 0) / v.length) }))
    .sort((a, b) => b.avg - a.avg)[0];
  if (worst && worst.avg > 180) {
    const vars = { worst: names(worst.foods, lang), wv: worst.avg };
    if (worst.foods.includes('tea') || worst.foods.includes('coffee')) say('swap', 'swap_tea', 7, vars, { foods: worst.foods });
    else {
      const heavy = worst.foods.filter((f) => FOOD[f]?.load !== 'low');
      say('swap', 'swap', 7, { ...vars, worst: heavy.length ? names(heavy, lang) : vars.worst }, { foods: worst.foods });
    }
  }

  // BP not checked for 3 days (only for people who check BP)
  const bps = entries.filter((e) => e.data.kind === 'bp');
  if (bps.length && now - bps[bps.length - 1].at > 3 * DAY) say('check_bp', 'check_bp', 8, {}, { action: 'check_bp' });

  if (!out.some((a) => a.p <= 3)) {
    const w = week(entries, now);
    if (w.readings >= 3 && w.high === 0) say('on_track', 'on_track', 9);
  }
  return out.sort((a, b) => a.p - b.p).map(({ p: _p, ...a }) => a);
}

/** The week in words, for the doctor or the family (WhatsApp). */
export function doctorSummary(entries: Entry[], name: string, lang: Lang, now = Date.now()): string {
  const w = week(entries, now);
  const L = {
    en: [`${name}: last 7 days (from Nadi)`, 'Fasting sugar, average', 'After meals, average', 'BP, average', 'Readings out of range', 'Medicine logged on', 'days'],
    gu: [`${name}: છેલ્લા 7 દિવસ (નાડી પરથી)`, 'ખાલી પેટે સુગર, સરેરાશ', 'જમ્યા પછી, સરેરાશ', 'બીપી, સરેરાશ', 'હદ બહારનાં રીડિંગ', 'દવા નોંધી', 'દિવસ'],
    hi: [`${name}: पिछले 7 दिन (नाड़ी से)`, 'खाली पेट शुगर, औसत', 'खाने के बाद, औसत', 'बीपी, औसत', 'सीमा से बाहर रीडिंग', 'दवाई दर्ज', 'दिन'],
  }[lang];
  return [L[0], `${L[1]}: ${w.fasting ?? '-'}`, `${L[2]}: ${w.afterMeal ?? '-'}`, `${L[3]}: ${w.bp ? `${w.bp.sys}/${w.bp.dia}` : '-'}`,
    `${L[4]}: ${w.high}`, `${L[5]}: ${w.medDays} ${L[6]}`].join('\n');
}
