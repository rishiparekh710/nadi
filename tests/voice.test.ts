import { describe, expect, test } from 'vitest';
import { advise } from '../src/lib/advice';
import { STEPS } from '../src/lib/checks';
import { GUIDES, SAY } from '../src/lib/i18n';
import { sampleWeek } from '../src/lib/sample';
import { fixed, foodSpeech, numberWords, template, type Speech } from '../src/lib/speech';
import { understand } from '../src/lib/understand';
import { voiceLines } from '../src/lib/voicelines';
import type { Lang } from '../src/lib/types';
import { GREET_SAY, W } from '../src/lib/words';

const LANGS: Lang[] = ['gu', 'hi', 'en'];
let n = 0;
const makeId = () => `v_${String(n++).padStart(16, '0')}`;

/** Every recorded piece a line needs, and whether each one is on the recording list. */
function missing(speech: Speech, lang: Lang, lines: Set<string>): string[] {
  const out: string[] = [];
  for (const p of speech) {
    if ('num' in p) { const w = numberWords(p.num, lang); if (!w) out.push(`#${p.num}`); else w.forEach((x) => !lines.has(x) && out.push(x)); }
    else if (!lines.has(p.text)) out.push(p.text);
  }
  return out;
}

describe('numbers as recorded words', () => {
  test.each([
    [140, 'gu', ['એકસો', 'ચાલીસ']], [210, 'gu', ['બસો', 'દસ']], [62, 'gu', ['બાસઠ']], [90, 'gu', ['નેવું']],
    [140, 'hi', ['एक सौ', 'चालीस']], [85, 'hi', ['पचासी']], [140, 'en', ['one hundred', 'forty']], [21, 'en', ['twenty-one']],
  ] as const)('%i in %s', (num, lang, words) => {
    expect(numberWords(num, lang)).toEqual(words);
  });
  test('every language has 99 words and the hundreds', () => {
    for (const lang of LANGS) for (let i = 0; i < 700; i++) expect(numberWords(i, lang)?.length).toBeGreaterThan(0);
  });
});

describe('a line becomes recorded pieces', () => {
  test('a template with a number', () => {
    expect(template(SAY.sugar_watch.gu, { v: 165 })).toEqual([{ text: 'સુગર' }, { num: 165 }, { text: 'થોડી વધારે છે.' }]);
  });
  test('names and times are left out of the voice', () => {
    expect(template(SAY.family_told.en, { name: 'Rohan' })).toEqual([{ text: 'has been told.' }]);
  });
  test('a meal', () => {
    expect(foodSpeech([{ id: 'thepla', qty: 2 }, { id: 'tea', qty: 1 }], 'gu')).toEqual([{ num: 2 }, { text: 'થેપલા' }, { text: 'અને' }, { text: 'ચા' }]);
  });
});

describe('everything the app says has a recording', () => {
  for (const lang of LANGS) {
    test(lang, () => {
      const lines = new Set(voiceLines(lang));
      const said: Speech[] = [];
      const now = new Date(2026, 10, 28, 19).getTime();
      const week = sampleWeek(now, 7, 'voice');
      const sentences: Record<Lang, string[]> = {
        gu: ['સુગર 62', 'સુગર 95', 'ખાલી પેટે સુગર 150', 'સુગર 210', 'સુગર 320', 'બીપી 118 બાય 76', 'બીપી 135 બાય 85', 'બીપી 150 બાય 95 પલ્સ 80', 'બીપી 190 બાય 120', 'બીપી 85 બાય 55',
          'બે થેપલા અને ચા', 'બાજરીનો રોટલો શાક અને છાશ', 'દવા લીધી', 'દવા નથી લીધી', 'છાતીમાં દુખે છે', 'મોઢું વાંકું થઈ ગયું', 'ચક્કર આવે છે', 'સુગર માપી', 'બીપી 140',
          'આ અઠવાડિયે કેવું રહ્યું', 'શું ખાવાથી સુગર વધે છે', 'હવે શું કરું', 'સુગર તપાસવી છે', 'કાઢી નાખો', 'મદદ', 'આજે વરસાદ છે'],
        hi: ['शुगर 62', 'शुगर 210', 'खाली पेट शुगर 150', 'बीपी 190 बाय 120', 'दो रोटी और दाल', 'दवाई ले ली', 'सीने में दर्द है', 'मेरी शुगर कैसी है',
          'किस खाने से शुगर बढ़ती है', 'अब क्या करूँ', 'बीपी जाँचना है', 'मदद', 'कुछ भी'],
        en: ['sugar 62', 'sugar 210', 'fasting sugar 150', 'bp 190 by 120 pulse 90', 'two rotis and dal', 'took my medicine', 'chest pain',
          'how was my week', 'which food raises my sugar', 'what should i do', 'check my sugar', 'help', 'blah'],
      };
      for (const s of sentences[lang]) said.push(understand([s], lang, week, { now, familyName: 'Rohan', makeId }).reply.speech);
      for (const h of [7, 10, 13, 16, 19, 22]) for (const a of advise(week, lang, new Date(2026, 10, 28, h).getTime())) said.push(a.speech);
      for (const steps of Object.values(STEPS)) for (const s of steps) said.push([...fixed(s.title[lang]), ...fixed(s.body[lang])]);
      for (const g of Object.values(GUIDES)) said.push([...fixed(g[lang].title), ...g[lang].steps.flatMap((s) => template(s, {}))]);
      said.push(fixed(GREET_SAY[lang]), fixed(W.obLang[lang]), [...template(W.obReady[lang], {}), ...fixed(W.obReadyBody[lang])], fixed(SAY.greet_ask[lang]));
      const gaps = [...new Set(said.flatMap((sp) => missing(sp, lang, lines)))];
      expect(gaps).toEqual([]);
      expect(said.length).toBeGreaterThan(30);
    });
  }
  test('how much there is to record', () => {
    const counts = LANGS.map((l) => voiceLines(l)).map((ls) => ({ clips: ls.length, chars: ls.join('').length }));
    const total = counts.reduce((s, c) => s + c.chars, 0);
    expect(total).toBeGreaterThan(5000);
    expect(total).toBeLessThan(40000);
  });
});

describe('playing a line from recorded clips', () => {
  test('a reading plays as phrase + number words + phrase; anything missing falls back', async () => {
    const { planClips } = await import('../src/app/speech');
    const clips = { 'gu|સુગર': 'gu/a.mp3', 'gu|એકસો': 'gu/b.mp3', 'gu|ચાલીસ': 'gu/c.mp3', 'gu|થોડી વધારે છે.': 'gu/d.mp3' };
    const plan = planClips(template(SAY.sugar_watch.gu, { v: 140 }), 'gu', clips);
    expect(plan?.map((c) => c.url)).toEqual(['/voice/gu/a.mp3', '/voice/gu/b.mp3', '/voice/gu/c.mp3', '/voice/gu/d.mp3']);
    expect(plan?.[3].gap).toBeGreaterThan(plan![1].gap);
    expect(planClips(template(SAY.sugar_watch.gu, { v: 150 }), 'gu', clips)).toBeNull();
  });
});
