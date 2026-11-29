import { describe, expect, test } from 'vitest';
import { advise, bestFor, doctorSummary } from '../src/lib/advice';
import { carbsOf } from '../src/lib/foods';
import { sampleWeek } from '../src/lib/sample';
import type { Entry, EntryData, Level } from '../src/lib/types';

let n = 0;
const at = (h: number, m = 0, day = 0) => new Date(2026, 10, 28 + day, h, m).getTime();
const e = (time: number, data: EntryData, level: Level = 'good'): Entry => ({ id: `t_${String(n++).padStart(16, '0')}`, at: time, heard: '', level, data });

describe('what to do next', () => {
  test('a high reading after a meal: walk first', () => {
    const list = [e(at(8, 30), { kind: 'meal', slot: 'breakfast', items: [{ id: 'thepla', qty: 2 }] }), e(at(10, 30), { kind: 'sugar', value: 212, when: 'after_meal' }, 'high')];
    const a = advise(list, 'en', at(10, 40));
    expect(a[0].kind).toBe('walk');
    expect(a[0].body).toContain('212');
  });
  test('a meal just logged: when to check; two hours on: check now', () => {
    const list = [e(at(13, 0), { kind: 'meal', slot: 'lunch', items: [{ id: 'rice', qty: 1 }, { id: 'dal', qty: 1 }] })];
    const soon = advise(list, 'en', at(13, 10));
    expect(soon[0]).toMatchObject({ kind: 'check_later' });
    expect(soon[0].title).toMatch(/Check sugar at 3:00/);
    const later = advise(list, 'gu', at(15, 5));
    expect(later[0]).toMatchObject({ kind: 'check_after', action: 'check_sugar' });
  });
  test('the sample week: a swap for sweet tea, and their own best dinner', () => {
    const week = sampleWeek(at(19), 7, 'test');
    const a = advise(week, 'en', at(19));
    expect(a.find((x) => x.kind === 'swap')?.title).toBe('Try tea without sugar');
    const meal = a.find((x) => x.kind === 'meal')!;
    expect(meal.title).toMatch(/^Dinner: /);
    expect(bestFor(week, 'dinner')?.foods).toEqual(['chaas', 'rotlo', 'sabzi']);
  });
  test('several readings out of range in a week: see the doctor', () => {
    const list = [e(at(7, 0, -2), { kind: 'sugar', value: 260, when: 'fasting' }, 'urgent'), e(at(7, 0, -1), { kind: 'sugar', value: 195, when: 'fasting' }, 'high')];
    const a = advise(list, 'hi', at(12));
    expect(a.find((x) => x.kind === 'doctor')?.action).toBe('share_doctor');
    expect(doctorSummary(list, 'रमेश', 'hi', at(12))).toContain('सीमा से बाहर रीडिंग: 2');
  });
  test('morning with no reading yet: check fasting', () => {
    expect(advise([], 'gu', at(7))[0]).toMatchObject({ kind: 'check_fasting', title: 'ખાલી પેટે સુગર તપાસો' });
  });
  test('carbs add up per helping', () => {
    expect(carbsOf([{ id: 'thepla', qty: 2 }, { id: 'tea', qty: 1 }])).toBe(48);
  });
});
