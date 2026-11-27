// What the son or daughter sees, from the link on WhatsApp: the diary live, and a loud alert the moment a
// dangerous reading is spoken, wherever they are. No app to install, no login: the link is the key (read only).

import { useEffect, useRef, useState } from 'react';
import { describe, EntryList, Insight, Today, Week, timeOf } from '../components/bits';
import { beep, speak } from '../app/speech';
import { fill, GUIDES, LANG_NAME, UI } from '../lib/i18n';
import type { Entry, Lang } from '../lib/types';

interface PublicHome { code: string; name: string; lang: Lang; phone?: string; familyName?: string }

const ALERT_FOR = 12 * 3600e3;
const isAlert = (e: Entry) => e.level === 'urgent' || e.level === 'low' || !!e.guide;

export function Family({ code }: { code: string }) {
  const [home, setHome] = useState<PublicHome | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [missing, setMissing] = useState(false);
  const [live, setLive] = useState(false);
  const [sound, setSound] = useState(false);
  const [lang, setLang] = useState<Lang>('gu');
  // alerts the family has tapped "OK" on, remembered on this phone
  const [seen, setSeenState] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`tabiyat.seen.${code}`) ?? '[]')); } catch { return new Set(); }
  });
  const setSeen = (f: (s: Set<string>) => Set<string>) => setSeenState((s) => {
    const next = f(s);
    try { localStorage.setItem(`tabiyat.seen.${code}`, JSON.stringify([...next].slice(-200))); } catch { /* fine */ }
    return next;
  });
  const soundRef = useRef(false);
  const langRef = useRef<Lang>('gu');
  soundRef.current = sound;
  langRef.current = lang;

  useEffect(() => {
    let es: EventSource | undefined;
    let stopped = false;
    fetch(`/api/family/${code}`).then(async (r) => {
      if (!r.ok) { setMissing(true); return; }
      const j = await r.json();
      if (stopped) return;
      setHome(j.home);
      setLang(j.home.lang);
      setEntries(j.entries);
      es = new EventSource(`/api/family/${code}/events`);
      es.onopen = () => setLive(true);
      es.onerror = () => setLive(false);
      es.addEventListener('entry', (m) => {
        const e: Entry = JSON.parse((m as MessageEvent).data);
        setEntries((xs) => (xs.some((x) => x.id === e.id) ? xs : [...xs, e].sort((a, b) => a.at - b.at)));
        if (isAlert(e)) raise(e, j.home.name);
      });
      es.addEventListener('remove', (m) => {
        const { id } = JSON.parse((m as MessageEvent).data);
        setEntries((xs) => xs.filter((x) => x.id !== id));
      });
    }).catch(() => setMissing(true));
    return () => { stopped = true; es?.close(); };
  }, [code]);

  function raise(e: Entry, name: string) {
    const l = langRef.current;
    const what = `${name}: ${describe(e, l).main}${e.guide ? ` (${GUIDES[e.guide][l].title})` : ''}`;
    if (soundRef.current) { beep(4); setTimeout(() => speak(what, l), 2200); }
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(`⚠️ ${UI.app[l]}`, { body: what, tag: e.id, requireInteraction: true }); } catch { /* some phones need a service worker */ }
    }
  }

  if (missing) return <main className="mx-auto max-w-md px-4 py-16 text-center text-xl">{UI.notFound[lang]}</main>;
  if (!home) return <main className="mx-auto max-w-md px-4 py-16 text-center text-xl text-muted">…</main>;

  const alerts = entries.filter((e) => isAlert(e) && e.at > Date.now() - ALERT_FOR && !seen.has(e.id)).reverse();

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-5 pb-10">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="h-10 w-10" />
          <div>
            <div className="text-xl font-extrabold text-brand">{fill(UI.liveDiary[lang], { name: home.name })}</div>
            <div className={`text-sm font-semibold ${live ? 'text-good' : 'text-muted'}`}>{live ? `● ${UI.connected[lang]}` : UI.reconnecting[lang]}</div>
          </div>
        </div>
        <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} className="rounded-lg bg-white px-2 py-1 ring-1 ring-stone-200" aria-label={UI.language[lang]}>
          {(['gu', 'hi', 'en'] as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}
        </select>
      </header>

      {alerts.map((e) => {
        const d = describe(e, lang);
        return (
          <section key={e.id} role="alert" className="flash rounded-2xl p-4 text-white">
            <div className="text-sm font-semibold opacity-90">⚠️ {timeOf(e.at, lang)}{e.guide ? ` · ${GUIDES[e.guide][lang].title}` : ''}</div>
            <div className="my-1 text-3xl font-extrabold">{d.icon} {d.main}</div>
            {e.heard && <div className="mb-3 opacity-90">“{e.heard}”</div>}
            <div className="grid grid-cols-2 gap-2">
              {home.phone
                ? <a href={`tel:+${home.phone}`} className="truncate rounded-xl bg-white px-2 py-3 text-center text-base font-extrabold text-urgent">📞 {fill(UI.callPatient[lang], { name: home.name })}</a>
                : <span />}
              <button onClick={() => setSeen((s) => new Set(s).add(e.id))} className="rounded-xl border-2 border-white/70 py-3 text-lg font-bold">✓ OK</button>
            </div>
          </section>
        );
      })}

      {!sound ? (
        <button onClick={() => { setSound(true); beep(1); if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }}
          className="rounded-2xl bg-brand py-3 text-lg font-bold text-white">🔔 {UI.allowAlerts[lang]}</button>
      ) : (
        <div className="rounded-xl bg-good/10 px-3 py-2 text-center font-semibold text-good">🔔 {UI.alertsOn[lang]}</div>
      )}

      {entries.length === 0 && <p className="text-center text-muted">{UI.noEntries[lang]}</p>}
      <Today entries={entries} lang={lang} />
      <Insight entries={entries} lang={lang} />
      <Week entries={entries} lang={lang} />
      <EntryList entries={entries} lang={lang} />
      <footer className="text-center text-sm text-muted">{UI.disclaimer[lang]}</footer>
    </main>
  );
}
