import { describe, expect, test } from 'vitest';
import { hear, hearAnswer } from '../src/lib/parse';
import type { EntryData, Lang } from '../src/lib/types';

const morning = new Date(2026, 10, 28, 8, 0);
const got = (text: string, lang: Lang = 'gu') => hear(text, lang, morning);
const only = (text: string, lang: Lang = 'gu'): EntryData[] => got(text, lang).items;

describe('sugar readings', () => {
  test.each<[string, Lang, number, string]>([
    ['સુગર 140', 'gu', 140, 'random'],
    ['સવારે નરણા કોઠે સુગર 120 આવી', 'gu', 120, 'fasting'],
    ['ખાલી પેટે સુગર ૧૧૦ છે', 'gu', 110, 'fasting'],
    ['જમ્યા પછી સુગર 210 આવી', 'gu', 210, 'after_meal'],
    ['સુગર એકસો એંસી છે', 'gu', 180, 'random'],
    ['sugar 180 che', 'gu', 180, 'random'],
    ['खाली पेट शुगर 110 आई', 'hi', 110, 'fasting'],
    ['खाना खाने के दो घंटे बाद शुगर 190', 'hi', 190, 'after_meal'],
    ['शुगर एक सौ चालीस', 'hi', 140, 'random'],
    ['fasting sugar is 126', 'en', 126, 'fasting'],
    ['sugar one forty', 'en', 140, 'random'],
    ['my sugar after lunch was 205', 'en', 205, 'after_meal'],
    ['PP 175', 'en', 175, 'after_meal'],
    ['fasting 98', 'en', 98, 'fasting'],
    ['140 sugar aavi', 'gu', 140, 'random'],
  ])('%s', (text, lang, value, when) => {
    expect(only(text, lang)).toEqual([{ kind: 'sugar', value, when }]);
  });

  test('"sugar" with no number asks for it', () => {
    const h = got('સુગર માપી');
    expect(h.items).toEqual([]);
    expect(h.ask).toBe('sugar_value');
    expect(hearAnswer('એકસો ચાલીસ', 'gu', 'sugar_value').items).toEqual([{ kind: 'sugar', value: 140, when: 'random' }]);
    expect(hearAnswer('145', 'gu', 'sugar_value', 'fasting').items).toEqual([{ kind: 'sugar', value: 145, when: 'fasting' }]);
  });
});

describe('BP readings', () => {
  test.each<[string, Lang, number, number, number?]>([
    ['બીપી 130 બાય 80', 'gu', 130, 80],
    ['BP 150/95', 'en', 150, 95],
    ['bp 140 by 90 pulse 78', 'en', 140, 90, 78],
    ['बीपी 160 100 है', 'hi', 160, 100],
    ['blood pressure 120 over 80', 'en', 120, 80],
    ['बी पी एक सौ चालीस नब्बे', 'hi', 140, 90],
    ['પ્રેશર ઉપરનું 145 નીચેનું 92', 'gu', 145, 92],
    ['140 by 90', 'en', 140, 90],
  ])('%s', (text, lang, sys, dia, pulse) => {
    const bp: EntryData = { kind: 'bp', sys, dia };
    if (pulse) bp.pulse = pulse;
    expect(only(text, lang)).toEqual([bp]);
  });

  test('one number asks for the rest', () => {
    expect(got('bp 140', 'en').ask).toBe('bp_value');
    expect(hearAnswer('140 by 85', 'en', 'bp_value').items).toEqual([{ kind: 'bp', sys: 140, dia: 85 }]);
  });

  test('sugar and BP in one breath', () => {
    expect(only('સુગર 150 અને બીપી 130 બાય 85')).toEqual([
      { kind: 'sugar', value: 150, when: 'random' }, { kind: 'bp', sys: 130, dia: 85 }]);
    expect(only('bp 130 80 and sugar 160', 'en')).toEqual([
      { kind: 'bp', sys: 130, dia: 80 }, { kind: 'sugar', value: 160, when: 'random' }]);
  });
});

describe('meals', () => {
  const meal = (text: string, lang: Lang = 'gu') => {
    const m = only(text, lang).find((x) => x.kind === 'meal');
    return m && m.kind === 'meal' ? m : undefined;
  };
  test.each<[string, Lang, [string, number][]]>([
    ['બે થેપલા અને ચા', 'gu', [['thepla', 2], ['tea', 1]]],
    ['નાસ્તામાં પૌંઆ ખાધા', 'gu', [['poha', 1]]],
    ['ત્રણ રોટલી દાળ ભાત અને શાક', 'gu', [['roti', 3], ['dal', 1], ['rice', 1], ['sabzi', 1]]],
    ['ખાંડ વગરની ચા અને બે ખાખરા', 'gu', [['tea_plain', 1], ['khakhra', 2]]],
    ['બાજરીનો રોટલો અને છાશ', 'gu', [['rotlo', 1], ['chaas', 1]]],
    ['दो रोटी और दाल खाई', 'hi', [['roti', 2], ['dal', 1]]],
    ['बिना चीनी की चाय और दो बिस्किट', 'hi', [['tea_plain', 1], ['biscuit', 2]]],
    ['एक कटोरी खिचड़ी', 'hi', [['khichdi', 1]]],
    ['पाव भाजी खाई', 'hi', [['pav_bhaji', 1]]],
    ['two rotis, dal and a bowl of curd', 'en', [['roti', 2], ['dal', 1], ['curd', 1]]],
    ['had idli and sambar for breakfast', 'en', [['idli', 1], ['sambar', 1]]],
    ['ek plate pani puri', 'hi', [['pani_puri', 1]]],
  ])('%s', (text, lang, items) => {
    expect(meal(text, lang)?.items).toEqual(items.map(([id, qty]) => ({ id, qty })));
  });

  test('the meal slot comes from the words, or the clock', () => {
    expect(meal('રાત્રે ખીચડી કઢી')?.slot).toBe('dinner');
    expect(meal('बपोरे दाल भात')?.slot).toBe('lunch');  // Gujarati "bapore" in Devanagari letters
    expect(meal('दाल भात')?.slot).toBe('breakfast');  // no word for the time: 8 am says breakfast
    expect(hear('ખીચડી', 'gu', new Date(2026, 10, 28, 20, 30)).items[0]).toMatchObject({ slot: 'dinner' });
  });

  test('a meal and a reading together', () => {
    expect(only('નાસ્તામાં બે થેપલા અને ચા, પછી સુગર 210').map((x) => x.kind)).toEqual(['sugar', 'meal']);
  });
});

describe('medicine', () => {
  test.each<[string, Lang]>([['દવા લીધી', 'gu'], ['सुबह की दवाई ले ली', 'hi'], ['took my metformin', 'en'], ['ગોળી લઈ લીધી', 'gu']])('%s', (text, lang) => {
    expect(only(text, lang)[0]).toMatchObject({ kind: 'med' });
  });
  test('not taken is not logged', () => {
    const h = got('આજે દવા નથી લીધી');
    expect(h.items).toEqual([]);
    expect(h.medNotTaken).toBe(true);
    expect(got('दवाई लेना भूल गया', 'hi').medNotTaken).toBe(true);
  });
});

describe('symptoms', () => {
  test.each<[string, Lang, string]>([
    ['છાતીમાં દુખે છે', 'gu', 'chest'],
    ['सीने में दर्द हो रहा है', 'hi', 'chest'],
    ['I have chest pain', 'en', 'chest'],
    ['શ્વાસ ચડે છે', 'gu', 'breath'],
    ['साँस फूल रही है', 'hi', 'breath'],
    ['મોઢું વાંકું થઈ ગયું', 'gu', 'stroke'],
    ['बोलने में दिक्कत हो रही है', 'hi', 'stroke'],
    ['ચક્કર આવે છે', 'gu', 'dizzy'],
    ['पसीना आ रहा है और कांप रहा हूँ', 'hi', 'dizzy'],
  ])('%s', (text, lang, symptom) => {
    expect(only(text, lang)).toContainEqual({ kind: 'symptom', symptom });
  });
  test('low sugar with dizziness gives both', () => {
    expect(only('સુગર 62 છે અને ચક્કર આવે છે')).toEqual([{ kind: 'sugar', value: 62, when: 'random' }, { kind: 'symptom', symptom: 'dizzy' }]);
  });
});

describe('questions and commands', () => {
  test.each<[string, Lang, string]>([
    ['આ અઠવાડિયે સુગર કેવી રહી?', 'gu', 'summary'],
    ['मेरी शुगर कैसी है', 'hi', 'summary'],
    ['how was my week', 'en', 'summary'],
    ['શું ખાવાથી સુગર વધે છે?', 'gu', 'insight'],
    ['किस खाने से शुगर बढ़ती है', 'hi', 'insight'],
    ['which food raises my sugar', 'en', 'insight'],
    ['ખોટું લખાયું, કાઢી નાખો', 'gu', 'undo'],
    ['cancel', 'en', 'undo'],
    ['madad', 'hi', 'help'],
    ['આજે વરસાદ છે', 'gu', 'unknown'],
  ])('%s', (text, lang, intent) => {
    expect(got(text, lang).intent).toBe(intent);
  });
});
