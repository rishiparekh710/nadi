// Spoken numbers in Gujarati, Hindi and English, as the speech recogniser writes them: digits ("140", "૧૪૦",
// "140/90"), or words in any script once turned into Latin letters ("ekso vis", "ek sau bees", "one forty").
// Each language has its own table: Gujarati "છે" ("is") is Hindi's six, so a Gujarati sentence is never read
// with Hindi numbers.

import { skeleton, soft } from './translit';
import type { Lang } from './types';

type Table = Record<string, number>;

/** Words listed from `from` upwards, one entry per number; spellings of the same number joined by "/". */
const counted = (from: number, list: string): [number, string][] =>
  list.trim().split(/\s+/).map((w, i) => [from + i, w.replace(/\//g, ' ')]);

const table = (pairs: [number, string][]): Table => {
  const t: Table = {};
  for (const [n, words] of pairs) for (const w of words.split(' ')) if (w) t[soft(w)] = n;
  return t;
};

const GU: Table = table([
  ...counted(1, `ek be/bey tran/tren char panch chh/chha/chhah sat ath nav das agiyar/agiar bar ter chaud pandar/pandara
    sol sattar adhar ognis/oganis vis ekvis/ekavis bavis trevis chovis pachis/pachchis chhavvis/chhavis sattavis
    atthavis/athavis ogantris tris ekatris batris tetris chotris pantris chhatris sadatris adatris ogantalis chalis
    ektalis/ekatalis betalis tetalis chumalis pistalis chhetalis sudtalis/sudatalis adtalis/adatalis oganpachas pachas
    ekavan bavan trepan chopan pachavan chhappan sattavan atthavan ogansaith saith/sath eksath/ekasath basath tresath
    chosath pasath chhasath sadsath/sadasath adsath/adasath ognotter/oganotter sitter/sittera ekoter boter toter
    choter panchoter chhoter sitoter ithoter/athoter oganaensi ensi ekyasi byasi tryasi choryasi pachasi/panchyasi
    chhyasi sityasi athyasi nevyasi nevu/nevun ekanu banu tranu choranu panchanu chhannu sattanu atthanu navvanu`),
  [100, 'so ekso'], [200, 'baso'], [300, 'transo tranaso'], [400, 'charso'], [500, 'panchso'], [600, 'chhaso'],
  [1000, 'hajar hazar'], [100000, 'lakh'],
  [1.5, 'dodh'], [2.5, 'adhi'], [0.5, 'adadho adadhu adadhi ardho ardhu'], [1.25, 'sava'], [0.75, 'pono pona'],
]);

const HI: Table = table([
  ...counted(1, `ek do tin/teen char panch chhah/chhe/chha sat ath nau das gyarah/gyara barah/bara terah/tera
    chaudah/chauda pandrah/pandra solah/sola satrah/satra atharah/athara unnis bis/bees ikkis bais teis chaubis
    pachchis/pachis chhabbis sattais atthais untis tis/tees ikattis battis taintis chauntis paintis chhattis saintis
    artis/adtis untalis chalis iktalis bayalis taintalis chavalis/chauvalis paintalis chhiyalis saintalis artalis/adtalis
    unchas pachas ikyavan bavan tirpan chauvan pachpan chhappan sattavan atthavan unsath sath iksath basath tirsath
    chausath painsath chhiyasath sarsath/sadsath arsath/adsath unhattar sattar ikhattar bahattar tihattar chauhattar
    pachhattar/pachahattar chhihattar sathattar/satattar athhattar/athattar unasi assi ikyasi bayasi tirasi chaurasi
    pachasi chhiyasi sattasi athasi navasi nabbe/nabe ikyanve banve tiranve chauranve pachanve chhiyanve sattanve
    atthanve ninyanve`),
  [100, 'sau'], [1000, 'hazar hajar'], [100000, 'lakh'],
  [1.5, 'dedh'], [2.5, 'dhai'], [0.5, 'adha'], [1.25, 'sava'], [0.75, 'pauna'],
]);

const EN: Table = table([
  ...counted(0, `zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen
    seventeen eighteen nineteen`),
  [20, 'twenty'], [30, 'thirty'], [40, 'forty'], [50, 'fifty'], [60, 'sixty'], [70, 'seventy'], [80, 'eighty'],
  [90, 'ninety'], [100, 'hundred'], [1000, 'thousand'], [100000, 'lakh'], [0.5, 'half'],
]);

// English number words of 4+ letters can't be anything else, so they work for every speaker ("sugar one forty")
const EN_SAFE: Table = Object.fromEntries(Object.entries(EN).filter(([w]) => w.length > 3));
const TABLES: Record<Lang, Table[]> = { gu: [GU, EN_SAFE], hi: [HI, EN_SAFE], en: [EN] };
const MULTIPLIERS = new Set([100, 1000, 100000]);
// "saadhe tran" is three and a half
const PLUS_HALF = new Set(['sadhe', 'sade', 'sadha']);

const DIGITS = /^₹?(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d+))?$/;

export const isDigits = (w: string) => DIGITS.test(w);

/** The value of one word or digit string, or null if it isn't a number. */
export function wordValue(latinWord: string, lang: Lang): number | null {
  const m = latinWord.match(DIGITS);
  if (m) return Number(m[1].replace(/,/g, '') + (m[2] ? `.${m[2]}` : ''));
  const w = soft(latinWord);
  for (const t of TABLES[lang]) if (w in t) return t[w];
  // a spelling the recogniser chose differently ("ekaso" for "ekso"): compare the bones of long words
  const bones = skeleton(w);
  if (w.length >= 4 && bones.length >= 3) {
    for (const t of TABLES[lang]) for (const [k, v] of Object.entries(t)) if (k.length >= 4 && skeleton(k) === bones) return v;
  }
  return null;
}

export const isPlusHalf = (latinWord: string) => PLUS_HALF.has(soft(latinWord));

/**
 * Read one number starting at `start`: "ekso vis" -> 120, "do sau" -> 200, "140" -> 140. Two numbers side by
 * side ("140 90", "be 90") are not added together: reading stops at the end of the first.
 */
export function readNumber(words: string[], start: number, lang: Lang): { value: number; used: number } | null {
  let total = 0, current = 0, used = 0, half = false, any = false, lastDigits = false;
  for (let i = start; i < words.length; i++) {
    if (isPlusHalf(words[i]) && !any) { half = true; used++; continue; }
    const v = wordValue(words[i], lang);
    if (v === null) break;
    const digits = isDigits(words[i]);
    if (MULTIPLIERS.has(v) && !digits) {
      if (v === 100) current = (current || 1) * 100;
      else { total += (current || 1) * v; current = 0; }
    } else if (any && (digits || lastDigits)) {
      break;  // "140 90", "140 nevu": two readings, not one
    } else if (any && current >= 1 && current <= 9 && v >= 10 && v < 100 && soft(words[i]) in EN && soft(words[i - 1]) in EN) {
      current = current * 100 + v;  // Indian English "one forty" is 140
    } else if (any && current !== 0 && !(current >= 20 && current % 10 === 0 && v < 10) && !(current % 100 === 0 && v < 100)) {
      break;  // "be nevu": two numbers
    } else {
      current += v;
    }
    any = true;
    lastDigits = digits;
    used++;
  }
  if (!any) return null;
  return { value: total + current + (half ? 0.5 : 0), used };
}
