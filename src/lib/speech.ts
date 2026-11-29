// What Nadi says, as pieces that can be pre-recorded: fixed phrases, numbers and food names. A line like
// "સુગર {v}. થોડી વધારે છે." becomes ["સુગર", 140, "થોડી વધારે છે."], and 140 is spoken from two recorded words,
// "એકસો" + "ચાલીસ". So a few hundred clips, recorded once with a natural voice (ElevenLabs, scripts/render-voices),
// can say every reading, meal and recommendation. Anything that can't be recorded ahead (a person's name, a clock
// time) is left out of the voice but stays on screen.

import { FOODS } from './foods';
import type { Lang } from './types';

export type Part = { text: string } | { num: number };
export type Speech = Part[];

/** A phrase piece as it is recorded and looked up: trimmed, without stray punctuation at its ends. */
export function clean(s: string): string {
  return s.replace(/\s+/g, ' ').replace(/^[\s.,:;!?।"“”'’\-–—]+/, '').replace(/[\s,:;"“”'’\-–—]+$/, '').trim();
}

const meaningful = (s: string) => /[\p{L}\p{N}]/u.test(s);

/** Fixed words in a sentence, as speech. */
export function fixed(text: string): Speech {
  return text.split(/(?<=[.!?।])\s+/).map(clean).filter(meaningful).map((t) => ({ text: t }));
}

/**
 * A template with {gaps} as speech: numbers become number parts, food lists become their names, and gaps that
 * can't be recorded ahead (names, times) are dropped from the voice.
 */
export function template(tpl: string, vars: Record<string, string | number | Speech | undefined>): Speech {
  const out: Speech = [];
  for (const piece of tpl.split(/(\{\w+\})/)) {
    const m = piece.match(/^\{(\w+)\}$/);
    if (!m) { out.push(...fixed(piece)); continue; }
    const v = vars[m[1]];
    if (typeof v === 'number' && Number.isFinite(v)) out.push({ num: Math.round(v) });
    else if (Array.isArray(v)) out.push(...v);
    // strings (a name, a time) are not spoken
  }
  return out;
}

export const plain = (s: Speech): string => s.map((p) => ('num' in p ? String(p.num) : p.text)).join(' ');

// ---------- numbers as recorded words ----------

const GU_1_99 = `એક બે ત્રણ ચાર પાંચ છ સાત આઠ નવ દસ અગિયાર બાર તેર ચૌદ પંદર સોળ સત્તર અઢાર ઓગણીસ વીસ એકવીસ બાવીસ ત્રેવીસ ચોવીસ
પચ્ચીસ છવ્વીસ સત્તાવીસ અઠ્ઠાવીસ ઓગણત્રીસ ત્રીસ એકત્રીસ બત્રીસ તેત્રીસ ચોત્રીસ પાંત્રીસ છત્રીસ સાડત્રીસ આડત્રીસ ઓગણચાલીસ ચાલીસ
એકતાલીસ બેતાલીસ તેતાલીસ ચુંમાલીસ પિસ્તાલીસ છેંતાલીસ સુડતાલીસ અડતાલીસ ઓગણપચાસ પચાસ એકાવન બાવન ત્રેપન ચોપન પંચાવન છપ્પન
સત્તાવન અઠ્ઠાવન ઓગણસાઠ સાઠ એકસઠ બાસઠ ત્રેસઠ ચોસઠ પાંસઠ છાસઠ સડસઠ અડસઠ અગણોસિત્તેર સિત્તેર એકોતેર બોતેર તોતેર ચુંમોતેર
પંચોતેર છોતેર સિત્યોતેર ઇઠ્યોતેર ઓગણએંસી એંસી એક્યાસી બ્યાસી ત્યાસી ચોર્યાસી પંચાસી છ્યાસી સિત્યાસી અઠ્યાસી નેવ્યાસી નેવું
એકાણું બાણું ત્રાણું ચોરાણું પંચાણું છન્નું સત્તાણું અઠ્ઠાણું નવ્વાણું`.split(/\s+/);
const GU_100 = ['એકસો', 'બસો', 'ત્રણસો', 'ચારસો', 'પાંચસો', 'છસો', 'સાતસો'];

const HI_1_99 = `एक दो तीन चार पाँच छह सात आठ नौ दस ग्यारह बारह तेरह चौदह पंद्रह सोलह सत्रह अठारह उन्नीस बीस इक्कीस बाईस तेईस चौबीस
पच्चीस छब्बीस सत्ताईस अट्ठाईस उनतीस तीस इकतीस बत्तीस तैंतीस चौंतीस पैंतीस छत्तीस सैंतीस अड़तीस उनतालीस चालीस इकतालीस बयालीस
तैंतालीस चवालीस पैंतालीस छियालीस सैंतालीस अड़तालीस उनचास पचास इक्यावन बावन तिरपन चौवन पचपन छप्पन सत्तावन अट्ठावन उनसठ साठ
इकसठ बासठ तिरसठ चौंसठ पैंसठ छियासठ सड़सठ अड़सठ उनहत्तर सत्तर इकहत्तर बहत्तर तिहत्तर चौहत्तर पचहत्तर छिहत्तर सतहत्तर अठहत्तर
उन्यासी अस्सी इक्यासी बयासी तिरासी चौरासी पचासी छियासी सत्तासी अट्ठासी नवासी नब्बे इक्यानवे बानवे तिरानवे चौरानवे पचानवे
छियानवे सत्तानवे अट्ठानवे निन्यानवे`.split(/\s+/);
const HI_100 = ['एक सौ', 'दो सौ', 'तीन सौ', 'चार सौ', 'पाँच सौ', 'छह सौ', 'सात सौ'];

const EN_1_19 = 'one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const EN_1_99 = Array.from({ length: 99 }, (_, i) => {
  const n = i + 1;
  if (n < 20) return EN_1_19[n - 1];
  return EN_TENS[Math.floor(n / 10)] + (n % 10 ? `-${EN_1_19[(n % 10) - 1]}` : '');
});
const EN_100 = ['one hundred', 'two hundred', 'three hundred', 'four hundred', 'five hundred', 'six hundred', 'seven hundred'];

const WORDS: Record<Lang, { ones: string[]; hundreds: string[]; zero: string }> = {
  gu: { ones: GU_1_99, hundreds: GU_100, zero: 'શૂન્ય' },
  hi: { ones: HI_1_99, hundreds: HI_100, zero: 'शून्य' },
  en: { ones: EN_1_99, hundreds: EN_100, zero: 'zero' },
};

/** The recorded words that say a whole number from 0 to 799: 140 in Gujarati is ["એકસો", "ચાલીસ"]. */
export function numberWords(n: number, lang: Lang): string[] | null {
  if (!Number.isInteger(n) || n < 0 || n > 799) return null;
  const w = WORDS[lang];
  if (n === 0) return [w.zero];
  const h = Math.floor(n / 100), r = n % 100;
  return [...(h ? [w.hundreds[h - 1]] : []), ...(r ? [w.ones[r - 1]] : [])];
}

/** Every number word, for recording. */
export const allNumberWords = (lang: Lang) => [WORDS[lang].zero, ...WORDS[lang].ones, ...WORDS[lang].hundreds];

// ---------- food ----------

const AND: Record<Lang, string> = { gu: 'અને', hi: 'और', en: 'and' };
export const andWord = (lang: Lang) => AND[lang];

/** "2 thepla and tea" as speech. Halves and quarters are left out of the voice ("thepla"), kept on screen. */
export function foodSpeech(items: { id: string; qty: number }[] | string[], lang: Lang): Speech {
  const out: Speech = [];
  items.forEach((f, i) => {
    const id = typeof f === 'string' ? f : f.id;
    const qty = typeof f === 'string' ? 1 : f.qty;
    if (i > 0 && i === items.length - 1) out.push({ text: AND[lang] });
    if (Number.isInteger(qty) && qty > 1) out.push({ num: qty });
    const food = FOODS.find((x) => x.id === id);
    if (food) out.push({ text: clean(food[lang].split(' / ')[0]) });
  });
  return out;
}
