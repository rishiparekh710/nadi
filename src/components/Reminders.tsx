// Daily reminders on the Today screen: switch them on, pick the times, add them to the phone's calendar. While the
// app is open, a due reminder is spoken, notified and shown at the top until the check is done.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { BellRing, CalendarPlus, ChevronDown, Droplet, HeartPulse, Pill } from 'lucide-react';
import { chime, speak } from '../app/speech';
import { diary, useDiary } from '../app/store';
import { calendarFile, defaultReminders, dueNow, isDone, ORDER, REMINDERS, type Reminder, type ReminderId } from '../lib/reminders';
import { fixed } from '../lib/speech';
import type { Lang } from '../lib/types';
import { W } from '../lib/words';

// ---------- kept on this phone ----------
const KEY = 'nadi.reminders';
const load = (): Reminder[] => {
  try {
    const saved: Reminder[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return defaultReminders().map((d) => ({ ...d, ...saved.find((x) => x.id === d.id) }));
  } catch { return defaultReminders(); }
};
let list = typeof localStorage === 'undefined' ? defaultReminders() : load();
const subs = new Set<() => void>();
function update(id: ReminderId, patch: Partial<Reminder>) {
  list = list.map((r) => (r.id === id ? { ...r, ...patch } : r));
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private window */ }
  subs.forEach((s) => s());
}
const useReminders = () => useSyncExternalStore((s) => { subs.add(s); return () => subs.delete(s); }, () => list);

const askPermission = () => { if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); };

async function notify(title: string, body: string, tag: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const options = { body, tag, icon: '/icon.svg', requireInteraction: true };
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) await reg.showNotification(title, options); else new Notification(title, options);
  } catch { /* this phone only allows the calendar alarms */ }
}

const ICON = { sugar: Droplet, bp: HeartPulse, med: Pill };

/** Watches the clock while the app is open; shows what is due. */
export function DueReminders({ lang, onCheck, onSpeak }: { lang: Lang; onCheck: (k: 'sugar' | 'bp') => void; onSpeak: () => void }) {
  const reminders = useReminders();
  const s = useDiary();
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 20_000); return () => clearInterval(t); }, []);
  const due = dueNow(reminders, s.entries, Math.max(now, Date.now()));
  const first = due[0];

  // tell once a day for each reminder
  useEffect(() => {
    if (!first) return;
    const key = `nadi.told.${first.id}.${first.time}`;
    const today = new Date().toDateString();
    if (localStorage.getItem(key) === today) return;
    localStorage.setItem(key, today);
    const r = REMINDERS[first.id];
    chime();
    navigator.vibrate?.([200, 100, 200]);
    notify(`Nadi: ${r.label[lang]}`, r.say[lang], `nadi-${first.id}`);
    setTimeout(() => speak(fixed(r.say[lang]), lang), 500);
  }, [first?.id, first?.time]);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      {due.map((r) => {
        const info = REMINDERS[r.id];
        const Icon = ICON[info.kind];
        return (
          <button key={r.id} className="due enter" onClick={() => (info.kind === 'med' ? onSpeak() : onCheck(info.kind))}>
            <span className="ic"><Icon size={22} /></span>
            <span className="grow"><b>{info.say[lang]}</b><small>{info.kind === 'med' ? W.dueMed[lang] : W.dueTap[lang]}</small></span>
            <BellRing size={20} />
          </button>
        );
      })}
    </>
  );
}

export function ReminderCard({ lang }: { lang: Lang }) {
  const reminders = useReminders();
  const [open, setOpen] = useState(false);
  const on = reminders.filter((r) => r.on);

  const addToCalendar = () => {
    const file = new Blob([calendarFile(reminders, lang, location.origin)], { type: 'text/calendar' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = 'nadi-reminders.ics';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };

  return (
    <section className="glass card tight enter enter-4">
      <button className="rem-head" onClick={() => setOpen((x) => !x)} aria-expanded={open}>
        <span className="ic"><BellRing size={20} strokeWidth={1.8} /></span>
        <span className="grow">
          <b>{W.reminders[lang]}</b>
          <small>{on.length ? on.map((r) => `${REMINDERS[r.id].label[lang]} ${r.time}`).join(' · ') : W.remindersOff[lang]}</small>
        </span>
        <ChevronDown size={18} style={{ transform: open ? 'rotate(180deg)' : undefined, flex: 'none' }} />
      </button>
      {open && (
        <div className="rem-list">
          {ORDER.map((id) => {
            const r = reminders.find((x) => x.id === id)!;
            return (
              <div key={id} className="rem-row">
                <span className="grow">{REMINDERS[id].label[lang]}{r.on && isDone(r, diary.get().entries) ? ' ✓' : ''}</span>
                <input type="time" value={r.time} onChange={(e) => e.target.value && update(id, { time: e.target.value })} aria-label={`${REMINDERS[id].label[lang]} time`} />
                <button role="switch" aria-checked={r.on} aria-label={REMINDERS[id].label[lang]} className={`switch ${r.on ? 'on' : ''}`}
                  onClick={() => { update(id, { on: !r.on }); if (!r.on) askPermission(); }}><i /></button>
              </div>
            );
          })}
          <button className="btn ghost" onClick={addToCalendar} disabled={!on.length}><CalendarPlus size={18} /> {W.addCalendar[lang]}</button>
          <p className="fine">{W.reminderNote[lang]}</p>
        </div>
      )}
    </section>
  );
}
