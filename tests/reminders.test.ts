import { describe, expect, test } from 'vitest';
import { calendarFile, defaultReminders, dueNow, type Reminder } from '../src/lib/reminders';
import type { Entry, EntryData } from '../src/lib/types';

const at = (h: number, m = 0) => new Date(2026, 10, 30, h, m).getTime();
const entry = (time: number, data: EntryData): Entry => ({ id: `r_${String(time).padStart(16, '0')}`, at: time, heard: '', level: 'good', data });
const on: Reminder[] = defaultReminders().map((r) => ({ ...r, on: true }));
const ids = (list: Reminder[], entries: Entry[], now: number) => dueNow(list, entries, now).map((r) => r.id);

describe('daily reminders', () => {
  test('nothing is on until the person switches it on', () => {
    expect(ids(defaultReminders(), [], at(12))).toEqual([]);
  });
  test('due from its time, for six hours', () => {
    expect(ids(on, [], at(6, 59))).toEqual([]);
    expect(ids(on, [], at(7, 0))).toEqual(['fasting']);
    expect(ids(on, [], at(8, 30))).toEqual(['fasting', 'bp']);
    expect(ids(on, [], at(14, 30))).toEqual(['medicine']);
  });
  test('done when the check is saved', () => {
    const sugar = entry(at(7, 10), { kind: 'sugar', value: 110, when: 'fasting' });
    expect(ids(on, [sugar], at(8, 30))).toEqual(['bp']);
    expect(ids(on, [sugar], at(15, 30))).toContain('after_lunch'); // the morning reading does not count for after lunch
  });
  test('a calendar file with one daily alarm per reminder that is on', () => {
    const f = calendarFile(on.slice(0, 2), 'en', 'https://example.test', at(6));
    expect(f.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(f.match(/RRULE:FREQ=DAILY/g)).toHaveLength(2);
    expect(f).toContain('DTSTART:20261130T070000');
    expect(f).toContain('SUMMARY:Nadi: Fasting sugar');
    expect(f.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
  });
});
