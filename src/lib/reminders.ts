// Daily reminders to check sugar and BP and take medicine. The app reminds while it is open; for alarms when it is
// closed, the same times go into the phone's calendar (a daily event with an alert), so no server or push key is
// needed. Pure functions here; the screen and the timer are in components/Reminders.tsx.

import type { Entry, Lang } from './types';

export type ReminderId = 'fasting' | 'bp' | 'after_lunch' | 'medicine';
export interface Reminder { id: ReminderId; time: string; on: boolean }
export type DoneKind = 'sugar' | 'bp' | 'med';

type Three = Record<Lang, string>;
const t3 = (en: string, gu: string, hi: string): Three => ({ en, gu, hi });

export const REMINDERS: Record<ReminderId, { kind: DoneKind; time: string; label: Three; say: Three }> = {
  fasting: { kind: 'sugar', time: '07:00', label: t3('Fasting sugar', 'ખાલી પેટે સુગર', 'खाली पेट शुगर'),
    say: t3('Time to check your sugar before breakfast.', 'નાસ્તા પહેલાં સુગર તપાસવાનો સમય થયો.', 'नाश्ते से पहले शुगर जाँचने का समय हो गया.') },
  bp: { kind: 'bp', time: '08:00', label: t3('Blood pressure', 'બ્લડ પ્રેશર', 'ब्लड प्रेशर'),
    say: t3('Time to check your BP.', 'બીપી તપાસવાનો સમય થયો.', 'बीपी जाँचने का समय हो गया.') },
  medicine: { kind: 'med', time: '09:00', label: t3('Medicine', 'દવા', 'दवाई'),
    say: t3('Time for your medicine.', 'દવા લેવાનો સમય થયો.', 'दवाई लेने का समय हो गया.') },
  after_lunch: { kind: 'sugar', time: '15:00', label: t3('Sugar after lunch', 'જમ્યા પછી સુગર', 'खाने के बाद शुगर'),
    say: t3('Time to check your sugar after lunch.', 'બપોરે જમ્યા પછી સુગર તપાસવાનો સમય થયો.', 'दोपहर के खाने के बाद शुगर जाँचने का समय हो गया.') },
};

export const ORDER: ReminderId[] = ['fasting', 'bp', 'medicine', 'after_lunch'];
export const defaultReminders = (): Reminder[] => ORDER.map((id) => ({ id, time: REMINDERS[id].time, on: false }));

const MIN = 60_000;
/** Today's moment for "HH:MM". */
export function timeToday(time: string, now = Date.now()): number {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(now);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.getTime();
}

/** Done if a matching entry was saved from 90 minutes before the reminder time onwards, today. */
export function isDone(r: Reminder, entries: Entry[], now = Date.now()): boolean {
  const from = timeToday(r.time, now) - 90 * MIN;
  return entries.some((e) => e.data.kind === REMINDERS[r.id].kind && e.at >= from && e.at <= now + MIN);
}

/** Reminders whose time has come today (within the last 6 hours) and are not done. */
export function dueNow(list: Reminder[], entries: Entry[], now = Date.now()): Reminder[] {
  return list.filter((r) => {
    const at = timeToday(r.time, now);
    return r.on && now >= at && now - at < 6 * 60 * MIN && !isDone(r, entries, now);
  });
}

const esc = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
const stamp = (d: Date) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`
  + `T${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}00`;

/** A calendar file: one daily event with an alert for each reminder that is on. */
export function calendarFile(list: Reminder[], lang: Lang, url: string, now = Date.now()): string {
  const events = list.filter((r) => r.on).flatMap((r) => {
    const start = new Date(timeToday(r.time, now));
    const title = `Nadi: ${REMINDERS[r.id].label[lang]}`;
    return ['BEGIN:VEVENT', `UID:nadi-${r.id}@nadi`, `DTSTAMP:${stamp(new Date(now))}`, `DTSTART:${stamp(start)}`, 'DURATION:PT10M',
      'RRULE:FREQ=DAILY', `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(`${REMINDERS[r.id].say[lang]} ${url}`)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Nadi//Reminders//EN', 'CALSCALE:GREGORIAN', ...events, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
