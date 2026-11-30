// What was said, as diary entries. No AI model and no internet: the sentences people use for a sugar reading,
// a BP reading, a meal or a pill follow a few fixed shapes, so keyword lists and the number reader are enough,
// and they work the same in Gujarati script, Devanagari or Latin letters (everything is read in Latin letters).
//
//   "સવારે નરણા કોઠે સુગર 120"         -> sugar 120, fasting
//   "khana khane ke baad sugar 210"    -> sugar 210, after a meal
//   "BP 150/95 pulse 80"               -> BP 150 by 95, pulse 80
//   "બે થેપલા અને ખાંડ વગરની ચા"         -> breakfast: 2 thepla, tea without sugar
//   "dawai le li"                      -> medicine taken
//   "छाती में दर्द हो रहा है"              -> chest pain: the emergency guide

import { FOODS, PLAIN_TWIN } from './foods';
import { readNumber } from './numbers';
import { skeleton, soft, toLatin } from './translit';
import type { EntryData, FoodItem, Lang, MealSlot, SugarWhen, Symptom } from './types';

export type Intent = 'log' | 'summary' | 'insight' | 'undo' | 'help' | 'check_sugar' | 'check_bp' | 'advice' | 'doctor' | 'unknown';
export type Ask = 'sugar_value' | 'bp_value';

export interface Heard {
  intent: Intent;
  items: EntryData[];
  /** Something was started but a number is missing ("sugar aavi" with no value): ask for it. */
  ask?: Ask;
  /** For a follow-up answer: what we already know (fasting or after a meal). */
  when?: SugarWhen;
  /** Medicine was mentioned as not taken ("dava nathi lidhi"). */
  medNotTaken?: boolean;
  words: string[];
}

// ---------- words ----------

/** Sentence -> Latin words. "140/90" becomes "140 by 90", "140mg" becomes "140 mg", "b p" becomes "bp". */
export function tokens(text: string): string[] {
  let s = toLatin(text);
  s = s.replace(/(\d)\s*[/\\]\s*(\d)/g, '$1 by $2').replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2');
  const words = s.split(/[^a-z0-9₹.,]+/).map((w) => w.replace(/^[.,]+|[.,]+$/g, '')).filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    const pair = soft(words[i] + (words[i + 1] ?? ''));
    if (pair === 'bp' || pair === 'bipi' || pair === 'bipee' || pair === 'beepee') { out.push('bp'); i++; continue; }
    out.push(words[i]);
  }
  return out;
}

// Gujarati sticks its little words onto the end ("છાતીમાં", "થેપલાની"): look at the word without them too
const SUFFIXES = ['man', 'ma', 'thi', 'nun', 'nu', 'ni', 'no', 'na', 'ne', 'vali', 'valu', 'vala', 'vagarni', 'mein'];
function forms(word: string): string[] {
  const w = soft(word);
  const out = [w];
  for (const s of SUFFIXES) if (w.length >= s.length + 3 && w.endsWith(s)) out.push(w.slice(0, -s.length));
  if (w.length >= 5 && w.endsWith('s')) out.push(w.slice(0, -1));  // English plurals: "rotis"
  return out;
}

class Words {
  private exact = new Set<string>();
  private bones = new Set<string>();
  constructor(list: string) {
    for (const w of list.split(/\s+/).filter(Boolean)) {
      const s = soft(w);
      this.exact.add(s);
      if (s.length >= 5 && skeleton(s).length >= 3) this.bones.add(skeleton(s));
    }
  }
  has(word: string | undefined): boolean {
    if (!word) return false;
    return forms(word).some((f) => this.exact.has(f) || (f.length >= 5 && this.bones.has(skeleton(f))));
  }
  any(words: string[]): boolean { return words.some((w) => this.has(w)); }
  indexes(words: string[]): number[] { return words.flatMap((w, i) => (this.has(w) ? [i] : [])); }
}

const SUGAR = new Words('sugar shugar sugur suger sugr glucose glukoz glucoz glucos dayabitis diabetes diabitis');
const BP = new Words('bp bipi bipee bipie pressure presar preshar presher prasar pressar raktchap');
const PULSE = new Words('pulse pals nadi dhabkara dhabkaro dhadkan heartrate');
const BY = new Words('by bai bay upon per slash');
const FASTING_ALONE = new Words('fasting fast fastin narna narane narana naranaa bhukhya bhukhye bhukhe empty');
const AFTER = new Words('pachhi pachi pachhe baad bad after post');
const MEALWORD = new Words(`jamya jamiya jaman jamva jamine jamvanu khana khane khaana khaya khaaya khadha khadhu khavanu
  khaine nasta nashta nasto naashta food meal lunch dinner breakfast`);
const BREAKFAST = new Words('nasto nasta nashta breakfast savar savare savaar subah subha sawere morning');
const LUNCH = new Words('bapor bapore lunch dopahar dupahar afternoon');
const SNACK = new Words('sanje saanje sanj shaam sham evening snack');
const DINNER = new Words('raat rat rate raate raatre ratre dinner vadu valu night');
const MED = new Words(`dava dawa davai dawai dvai goli goliyan tablet tablets tab medicine medicines insulin injection
  metformin glycomet glucophage telma telmisartan amlodipine amlo amlong ecosprin glimepiride amaryl januvia
  sitagliptin losar losartan atorva`);
const MED_NAMES = ['metformin', 'glycomet', 'insulin', 'telma', 'telmisartan', 'amlodipine', 'ecosprin', 'glimepiride',
  'januvia', 'losartan', 'atorva'];
const NEG: Record<Lang, Words> = {
  gu: new Words('nathi nahi nai bhuli bhulyo bhulya bhuli gayo bhuli gai missed'),
  hi: new Words('nahi nahin nai na bhool bhul bhuli bhoola missed'),
  en: new Words('not no didnt didn forgot forget missed'),
};
const UNITS = new Words(`vati vatki vataki katori katora bowl plate plet dish cup kap glass gilas glas pyalo pyala
  chamchi chamach chammach spoon nang piece pis tukda tukdo slice`);
const NO_SUGAR_WORD = new Words('khand cheeni chini sugar shakkar shugar');
const NO_SUGAR_MARK = new Words('vagar vagarni vina bina without free nahi nathi less lite');
const PLAIN_ALONE = new Words('fikki feeki phiki fiki black');
const UNDO = new Words('undo cancel delete galat khotu khotun khota wrong mistake hatao hata mitao nakho nakhi nikalo');
const SUMMARY = new Words('report summary halat haal kevu kevi kaisa kaisi kaisi how athvadiyu athvadiya hafta hafte week');
const INSIGHT_Q = new Words('khavathi khane kya kis shu food kai kayu kaun kaunsa which');
const INSIGHT_UP = new Words('vadhe vadhi vadhare vadhu badhe badhti badhta badhati raise raises rise increase up high barhe barhti barhati barhta barhata barhte');
const HELP = new Words('help madad sahay');
const DOCTOR = new Words('doctor doktar daktar dactor dakatar dawakhana davakhanu davakhana davakhane hospital hospitale haspatal aspatal clinic klinik');
// "I want to check my sugar" (not "I checked it": that asks for the number)
const CHECK = new Words(`check checking tapas tapasvi tapasvu tapasva tapasu tapaso tapasie tapasiye jaanch janch janchni janchani
  janchna janchana jaanchni jaanchna janchenge test mapvi mapva mapvu mapish mapu mapo mapie naapna naapni napna napni naapo nap naap`);
// "what should I do?"
const ADVICE_RE = /\b(shu (karu|karun|karvu|karvanu)|have shu|kya (karu|karun|karna|karoon)|ab kya|what (should|do) i do|what next|salah|sujhav|suggest|recommend|advice|tips?)\b/;
const QUESTION = new Words('kevu kevi kaisa kaisi kya shu how what kitna kitni ketlu ketli');

// symptoms
const CHEST = new Words('chhati chati chest sina sine seena seene chhatima dil hriday heart hart');
const PAIN = new Words('dard dukhe dukhavo dukhavu dukhe dukh pain bhar bhare dabav dabaav jakdan jakadan gabhraman ghabrahat');
const ATTACK = new Words('attack atak');
const BREATH = new Words('shvas swas shwas swaas saans sans breath breathing hamf hanf');
const BREATH_BAD = new Words('chade chadhe chadhi fule fool phool phul phula taklif takleef dikkat problem nathi nahi short difficult');
const STROKE = new Words('lakvo lakva lakwa paralysis stroke');
const FACE = new Words('modhu mo moh munh muh mooh chehra face');
const CROOKED = new Words('vanku vaku vaanku tedha teda tedhaa crooked latki latak');
const SPEECH = new Words('bolva bolavu bolvanu bolava bolne bolna bol speak speech zuban jibh');
const TROUBLE = new Words('taklif takleef dikkat problem atke atak lathdi lathadi');
const LIMB = new Words('hath haath pag pair hand leg');
const NUMB = new Words('sun sunn jhanjhan jhanjhanati numb kamjor');
const DIZZY = new Words('chakkar chakar chakkara chakra dizzy dizziness');
const SWEAT = new Words('pasino pasina paseena parsevo parsevu sweat sweating');
const SHAKE = new Words('dhruj dhruje dhrujari dhrujan kanp kaanp kampan kampkampi shaking tremble');

// ---------- food ----------

interface Alias { id: string; parts: string[] }
const ALIASES: Alias[] = FOODS.flatMap((f) => {
  const names = [f.en, toLatin(f.gu), toLatin(f.hi), ...f.also.split(',')].map((n) => n.trim().toLowerCase()).filter(Boolean);
  return [...new Set(names)].map((n) => ({ id: f.id, parts: n.split(/[^a-z]+/).filter(Boolean).map(soft) }));
}).filter((a) => a.parts.length > 0).sort((a, b) => b.parts.length - a.parts.length);

/** Exact (after evening out long vowels) first; then without a stuck-on Gujarati ending, or by the word's bones. */
function sameWord(spoken: string, known: string, strict: boolean): boolean {
  if (strict) return soft(spoken) === known;
  return forms(spoken).some((f) => f === known || (f.length >= 5 && known.length >= 4 && skeleton(f).length >= 3 && skeleton(f) === skeleton(known)));
}
function aliasAt(words: string[], i: number, consumed: Set<number>): Alias | undefined {
  const fits = (al: Alias, strict: boolean) =>
    al.parts.every((p, k) => i + k < words.length && !consumed.has(i + k) && sameWord(words[i + k], p, strict));
  return ALIASES.find((al) => fits(al, true)) ?? ALIASES.find((al) => fits(al, false));
}

// ---------- reading ----------

interface Num { value: number; start: number; end: number; used: boolean }

function findNumbers(words: string[], lang: Lang): Num[] {
  const out: Num[] = [];
  for (let i = 0; i < words.length;) {
    const r = readNumber(words, i, lang);
    if (r && r.used > 0) { out.push({ value: r.value, start: i, end: i + r.used, used: false }); i += r.used; }
    else i++;
  }
  return out;
}

function slotFor(words: string[], now: Date): MealSlot {
  if (BREAKFAST.any(words)) return 'breakfast';
  if (LUNCH.any(words)) return 'lunch';
  if (SNACK.any(words)) return 'snack';
  if (DINNER.any(words)) return 'dinner';
  const h = now.getHours();
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 19 ? 'snack' : 'dinner';
}

function whenFor(words: string[]): SugarWhen | undefined {
  if (words.some((w) => w === 'pp')) return 'after_meal';
  if (AFTER.any(words) && MEALWORD.any(words)) return 'after_meal';
  if (FASTING_ALONE.any(words)) return 'fasting';
  for (let i = 0; i < words.length - 1; i++) if (soft(words[i]) === 'khali' && soft(words[i + 1]).startsWith('pet')) return 'fasting';
  return undefined;
}

function symptomIn(words: string[]): Symptom | undefined {
  if ((CHEST.any(words) && (PAIN.any(words) || ATTACK.any(words))) || (ATTACK.any(words) && words.some((w) => /^h[ae]a?rt$/.test(w)))) return 'chest';
  if (BREATH.any(words) && BREATH_BAD.any(words)) return 'breath';
  if (STROKE.any(words) || (FACE.any(words) && CROOKED.any(words)) || (SPEECH.any(words) && TROUBLE.any(words))
    || (LIMB.any(words) && NUMB.any(words))) return 'stroke';
  if (DIZZY.any(words) || (SWEAT.any(words) && SHAKE.any(words))) return 'dizzy';
  return undefined;
}

/** The first unused number in [from, to) inside [lo, hi]. */
function take(nums: Num[], from: number, to: number, lo: number, hi: number): Num | undefined {
  const n = nums.find((x) => !x.used && x.start >= from && x.start < to && x.value >= lo && x.value <= hi);
  if (n) n.used = true;
  return n;
}
function takeBefore(nums: Num[], at: number, reach: number, lo: number, hi: number): Num | undefined {
  const n = [...nums].reverse().find((x) => !x.used && x.end <= at && x.end >= at - reach && x.value >= lo && x.value <= hi);
  if (n) n.used = true;
  return n;
}

export function hear(text: string, lang: Lang, now = new Date()): Heard {
  const words = tokens(text);
  const items: EntryData[] = [];
  const consumed = new Set<number>();
  const nums = findNumbers(words, lang);
  const heard = (intent: Intent, extra: Partial<Heard> = {}): Heard => ({ intent, items, words, ...extra });
  // "ખોટું, કાઢી નાખો" is "wrong, remove it", not a bowl of kadhi
  if (UNDO.any(words) && !nums.length) return heard('undo');

  // "no sugar" in a drink: those words are neither food nor a reading
  const plainAt = new Set<number>();
  words.forEach((w, i) => {
    if (NO_SUGAR_WORD.has(w) && (NO_SUGAR_MARK.has(words[i + 1]) || NO_SUGAR_MARK.has(words[i - 1]))) {
      consumed.add(i); plainAt.add(i);
      if (NO_SUGAR_MARK.has(words[i + 1])) consumed.add(i + 1); else consumed.add(i - 1);
    }
    if (PLAIN_ALONE.has(w)) { consumed.add(i); plainAt.add(i); }
  });

  // food first, so "be rotli" keeps its 2 and the readings can't take it
  const food: FoodItem[] = [];
  for (let i = 0; i < words.length; i++) {
    if (consumed.has(i)) continue;
    const a = aliasAt(words, i, consumed);
    if (!a) continue;
    for (let k = 0; k < a.parts.length; k++) consumed.add(i + k);
    let qty = 1;
    const before = UNITS.has(words[i - 1]) ? i - 1 : i;
    const q = nums.find((n) => !n.used && n.end === before && n.value > 0 && n.value <= 20);
    if (q) { q.used = true; qty = q.value; if (before !== i) consumed.add(before); }
    let id = a.id;
    if (PLAIN_TWIN[id] && [...plainAt].some((p) => Math.abs(p - i) <= 4)) id = PLAIN_TWIN[id];
    const same = food.find((f) => f.id === id);
    if (same) same.qty += qty; else food.push({ id, qty });
    i += a.parts.length - 1;
  }

  // readings, in the order they were said; each looks forward until the next reading starts
  const marks = [
    ...SUGAR.indexes(words).filter((i) => !consumed.has(i)).map((i) => ({ i, kind: 'sugar' as const })),
    ...BP.indexes(words).map((i) => ({ i, kind: 'bp' as const })),
  ].sort((a, b) => a.i - b.i);
  const when = whenFor(words);
  let ask: Ask | undefined;
  marks.forEach((m, k) => {
    const end = k + 1 < marks.length ? marks[k + 1].i : words.length;
    if (m.kind === 'sugar') {
      const n = take(nums, m.i, end, 20, 700) ?? takeBefore(nums, m.i, 4, 20, 700);
      if (n) items.push({ kind: 'sugar', value: n.value, when: when ?? 'random' });
      else ask ??= 'sugar_value';
    } else {
      const a = take(nums, m.i, end, 40, 300) ?? takeBefore(nums, m.i, 5, 40, 300);
      const b = a && (take(nums, a.end, end, 30, 200) ?? undefined);
      if (a && b) {
        const [sys, dia] = a.value >= b.value ? [a.value, b.value] : [b.value, a.value];
        const bp: EntryData = { kind: 'bp', sys, dia };
        const p = PULSE.indexes(words).find((i) => i >= m.i && i < end);
        const pulse = p !== undefined ? take(nums, p, end, 30, 220) : take(nums, b.end, end, 40, 180);
        if (pulse) bp.pulse = pulse.value;
        items.push(bp);
      } else {
        if (a) a.used = false;
        ask ??= 'bp_value';
      }
    }
  });

  // "140 by 90" with no "BP" said
  if (!marks.some((m) => m.kind === 'bp')) {
    for (let i = 0; i + 1 < nums.length; i++) {
      const a = nums[i], b = nums[i + 1];
      if (!a.used && !b.used && b.start === a.end + 1 && BY.has(words[a.end]) && a.value >= 70 && b.value >= 40) {
        a.used = b.used = true;
        items.push({ kind: 'bp', sys: Math.max(a.value, b.value), dia: Math.min(a.value, b.value) });
      }
    }
  }
  // "fasting 120" with no "sugar" said
  if (when && !items.some((x) => x.kind === 'sugar') && !marks.some((m) => m.kind === 'sugar')) {
    const n = nums.find((x) => !x.used && x.value >= 40 && x.value <= 600);
    if (n) { n.used = true; items.push({ kind: 'sugar', value: n.value, when }); }
  }

  if (food.length) items.push({ kind: 'meal', slot: slotFor(words, now), items: food });

  let medNotTaken = false;
  if (MED.any(words)) {
    if (NEG[lang].any(words) || NEG.en.any(words)) medNotTaken = true;
    else {
      const name = words.map(soft).find((w) => MED_NAMES.includes(w));
      items.push(name ? { kind: 'med', name } : { kind: 'med' });
    }
  }

  const symptom = symptomIn(words);
  if (symptom) items.push({ kind: 'symptom', symptom });

  if (items.length) return heard('log', { medNotTaken });
  if (!nums.length && DOCTOR.any(words)) return heard('doctor');
  if (!nums.length && CHECK.any(words) && BP.any(words)) return heard('check_bp');
  if (!nums.length && CHECK.any(words) && SUGAR.any(words)) return heard('check_sugar');
  if (!nums.length && ADVICE_RE.test(words.map(soft).join(' '))) return heard('advice');
  if (!nums.length && INSIGHT_Q.any(words) && INSIGHT_UP.any(words)) return heard('insight');
  if (!nums.length && (SUMMARY.any(words) || QUESTION.any(words))) return heard('summary');
  if (ask) return heard('log', { ask, when });
  if (medNotTaken) return heard('log', { medNotTaken });
  if (HELP.any(words)) return heard('help');
  return heard('unknown');
}

/** The answer to "how much was your sugar?" / "what was your BP?": just the number(s) will do. */
export function hearAnswer(text: string, lang: Lang, ask: Ask, when: SugarWhen = 'random', now = new Date()): Heard {
  const full = hear(text, lang, now);
  if (full.items.length) return full;
  const words = full.words;
  const nums = findNumbers(words, lang);
  if (ask === 'sugar_value') {
    const n = nums.find((x) => x.value >= 20 && x.value <= 700);
    if (n) return { intent: 'log', items: [{ kind: 'sugar', value: n.value, when: whenFor(words) ?? when }], words };
  } else {
    const [a, b] = nums.filter((x) => x.value >= 30 && x.value <= 300);
    if (a && b) return { intent: 'log', items: [{ kind: 'bp', sys: Math.max(a.value, b.value), dia: Math.min(a.value, b.value) }], words };
  }
  return { ...full, ask: full.intent === 'unknown' ? ask : full.ask, when };
}
