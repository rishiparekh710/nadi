import { describe, expect, test } from 'vitest';
import { mealFrom, mealTime, questionsFor, yesNo } from '../src/lib/followup';
import type { Entry, EntryData } from '../src/lib/types';

const NOW = new Date(2026, 10, 30, 14).getTime();
const e = (hoursAgo: number, data: EntryData): Entry => ({ id: `f_${String(hoursAgo * 10).padStart(16, '0')}`, at: NOW - hoursAgo * 3600e3, heard: '', level: 'good', data });
const after = e(0, { kind: 'sugar', value: 190, when: 'after_meal' });

describe('the questions after a check', () => {
  test('asks both when nothing is logged', () => {
    expect(questionsFor([after], after, NOW)).toEqual({ food: true, med: true });
  });
  test('no food question for a fasting reading or a recent meal; no medicine question if already taken', () => {
    const fasting = e(0, { kind: 'sugar', value: 110, when: 'fasting' });
    expect(questionsFor([fasting], fasting, NOW).food).toBe(false);
    expect(questionsFor([e(1, { kind: 'meal', slot: 'lunch', items: [] }), after], after, NOW).food).toBe(false);
    expect(questionsFor([e(3, { kind: 'med' }), after], after, NOW).med).toBe(false);
  });
  test('the meal is placed before the reading', () => {
    expect(NOW - mealTime(after)).toBe(2 * 3600e3);
    expect(NOW - mealTime(e(0, { kind: 'bp', sys: 130, dia: 80 }))).toBe(3600e3);
  });
  test('foods from a spoken answer', () => {
    expect(mealFrom(['बस दो रोटी और दाल'], 'hi', NOW)?.items.map((f) => f.id)).toEqual(['roti', 'dal']);
    expect(mealFrom(['કંઈ નહીં'], 'gu', NOW)).toBeNull();
  });
  test.each<[string, boolean | null]>([
    ['હા લીધી', true], ['हाँ ले ली', true], ['yes taken', true], ['નથી લીધી', false], ['नहीं', false], ['no', false], ['કંઈ નહીં', false], ['weather', null],
  ])('%s', (said, want) => {
    expect(yesNo([said])).toBe(want);
  });
});
