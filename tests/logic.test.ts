import { describe, expect, test } from 'vitest';
import { judge } from '../src/lib/judge';
import { bestAndWorst, foodEffects, placeSugar, week } from '../src/lib/insight';
import { sampleWeek } from '../src/lib/sample';
import { understand } from '../src/lib/understand';
import { insightLine } from '../src/lib/reply';
import type { Entry } from '../src/lib/types';

let n = 0;
const makeId = () => `test_${String(n++).padStart(16, '0')}`;
const NOW = new Date(2026, 10, 28, 11, 0).getTime();

describe('judging readings', () => {
  test.each([
    [{ kind: 'sugar', value: 62, when: 'random' }, 'low', 'low_sugar'],
    [{ kind: 'sugar', value: 110, when: 'fasting' }, 'good', undefined],
    [{ kind: 'sugar', value: 150, when: 'fasting' }, 'watch', undefined],
    [{ kind: 'sugar', value: 190, when: 'fasting' }, 'high', undefined],
    [{ kind: 'sugar', value: 175, when: 'after_meal' }, 'good', undefined],
    [{ kind: 'sugar', value: 210, when: 'after_meal' }, 'high', undefined],
    [{ kind: 'sugar', value: 320, when: 'after_meal' }, 'urgent', 'high_sugar'],
    [{ kind: 'bp', sys: 118, dia: 76 }, 'good', undefined],
    [{ kind: 'bp', sys: 134, dia: 82 }, 'watch', undefined],
    [{ kind: 'bp', sys: 150, dia: 95 }, 'high', undefined],
    [{ kind: 'bp', sys: 185, dia: 110 }, 'urgent', 'high_bp'],
    [{ kind: 'bp', sys: 85, dia: 55 }, 'watch', undefined],
    [{ kind: 'symptom', symptom: 'chest' }, 'urgent', 'chest'],
    [{ kind: 'symptom', symptom: 'stroke' }, 'urgent', 'stroke'],
  ] as const)('%j', (data, level, guide) => {
    expect(judge(data)).toEqual(guide ? { level, guide } : { level });
  });
});

describe('a conversation', () => {
  test('a low reading: the guide, and the family told', () => {
    const t = understand(['સુગર 62 છે'], 'gu', [], { now: NOW, familyName: 'રોહન', makeId });
    expect(t.entries[0]).toMatchObject({ level: 'low', guide: 'low_sugar', data: { kind: 'sugar', value: 62 } });
    expect(t.alert).toBe(true);
    expect(t.reply.guide).toBe('low_sugar');
    expect(t.reply.text).toContain('ત્રણ ચમચી ખાંડ');
    expect(t.reply.text).toContain('રોહનને જાણ કરી દીધી છે');
  });

  test('the recogniser\'s second guess is used when the first makes no sense', () => {
    const t = understand(['sugar ko', 'sugar 140'], 'en', [], { now: NOW, makeId });
    expect(t.text).toBe('sugar 140');
    expect(t.entries).toHaveLength(1);
  });

  test('asking for a missing number, then hearing it', () => {
    const t1 = understand(['bp measured'], 'en', [], { now: NOW, makeId });
    expect(t1.pending).toEqual({ ask: 'bp_value', when: undefined });
    expect(t1.reply.text).toMatch(/What was your BP/);
    const t2 = understand(['150 by 92'], 'en', [], { now: NOW, makeId, pending: t1.pending });
    expect(t2.entries[0].data).toEqual({ kind: 'bp', sys: 150, dia: 92 });
    expect(t2.reply.text).toBe("BP 150 by 92. That's high. Rest, and measure again later.");
  });

  test('a reading two hours after a meal counts as after the meal', () => {
    const meal: Entry = { id: makeId(), at: NOW - 2 * 3600e3, heard: '', level: 'good', data: { kind: 'meal', slot: 'breakfast', items: [{ id: 'thepla', qty: 2 }] } };
    const t = understand(['સુગર 205'], 'gu', [meal], { now: NOW, makeId });
    expect(t.entries[0].data).toEqual({ kind: 'sugar', value: 205, when: 'after_meal' });
    expect(placeSugar({ kind: 'sugar', value: 120, when: 'random' }, [], new Date(2026, 10, 28, 7, 0).getTime()))
      .toEqual({ kind: 'sugar', value: 120, when: 'fasting' });
  });
});

describe('what the week shows', () => {
  const week7 = sampleWeek(NOW);
  test('the sample week finds thepla with sweet tea as the meal that raises sugar most', () => {
    const { worst, best } = bestAndWorst(week7);
    expect(worst?.foods).toEqual(['tea', 'thepla']);
    expect(worst!.avg).toBeGreaterThan(195);
    expect(best?.foods).toEqual(['chaas', 'rotlo', 'sabzi']);
    expect(insightLine(week7, 'en')).toMatch(/^After Tea and Thepla, your sugar went to \d+ on average\. After Buttermilk, Bajra rotla and Sabzi, only \d+\.$/);
    expect(insightLine(week7, 'gu')).toMatch(/ચા અને થેપલા ખાધા પછી સુગર સરેરાશ \d+ સુધી ગઈ/);
    expect(['tea', 'thepla']).toContain(foodEffects(week7)[0].key);
  });
  test('the week in numbers', () => {
    const w = week(week7, NOW);
    expect(w.fasting).toBeGreaterThan(115);
    expect(w.fasting).toBeLessThan(140);
    expect(w.medDays).toBeGreaterThanOrEqual(6);  // the window is 7 x 24 h back from 11 am
    expect(w.bp?.sys).toBeGreaterThan(125);
  });
  test('asking about the week and about food', () => {
    expect(understand(['मेरी शुगर कैसी है'], 'hi', week7, { now: NOW, makeId }).reply.text).toMatch(/^पिछले 7 दिनों में खाली पेट शुगर औसत \d+/);
    expect(understand(['શું ખાવાથી સુગર વધે છે?'], 'gu', week7, { now: NOW, makeId }).reply.text).toMatch(/થેપલા/);
    expect(understand(['बे थेपला अने चा'], 'gu', week7, { now: NOW, makeId }).reply.text).toMatch(/ગયા વખતે આ ખાધા પછી સુગર \d+ હતી/);
  });
});

describe('the guided check', () => {
  test('"next", "repeat" and "back" in three languages', async () => {
    const { command } = await import('../src/lib/checks');
    const { tokens } = await import('../src/lib/parse');
    const c = (s: string) => command(tokens(s));
    expect(c('આગળ')).toBe('next');
    expect(c('હા, થઈ ગયું')).toBe('next');
    expect(c('आगे चलो')).toBe('next');
    expect(c('हो गया')).toBe('next');
    expect(c('ok next')).toBe('next');
    expect(c('ફરીથી બોલો')).toBe('repeat');
    expect(c('फिर से')).toBe('repeat');
    expect(c('પાછળ')).toBe('back');
    expect(c('पीछे')).toBe('back');
    expect(c('આજે વરસાદ છે')).toBe(null);
  });
  test('the number at the end of a check, said on its own', () => {
    const t = understand(['એકસો ચાલીસ'], 'gu', [], { now: NOW, makeId, pending: { ask: 'sugar_value' } });
    expect(t.entries[0].data).toMatchObject({ kind: 'sugar', value: 140 });
    const b = understand(['130 बाय 85'], 'hi', [], { now: NOW, makeId, pending: { ask: 'bp_value' } });
    expect(b.entries[0].data).toEqual({ kind: 'bp', sys: 130, dia: 85 });
  });
});
