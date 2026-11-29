// What the son or daughter sees, from the link on WhatsApp: the diary, kept up to date every 2 seconds, and a loud
// alert when a dangerous reading is spoken, wherever they are. No app to install, no login: the link is the key
// (read only).

import { useEffect, useRef, useState } from 'react';
import { describe, EntryList, Insight, Sky, Today, Week, timeOf } from '../components/bits';
import { beep, speak } from '../app/speech';
import { fill, GUIDES, LANG_NAME, UI } from '../lib/i18n';
import type { Entry, Lang } from '../lib/types';

interface PublicHome { code: string; name: string; lang: Lang; phone?: string; familyName?: string }

const ALERT_FOR = 12 * 3600e3;
const POLL = 2000;
const isAlert = (e: Entry) => e.level === 'urgent' || e.level === 'low' || !!e.guide;

export function Family({ code }: { code: string }) {
  const [home, setHome] = useState<PublicHome | null>(null);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [missing, setMissing] = useState(false);
  const [live, setLive] = useState(false);
  const [sound, setSound] = useState(false);
  const [lang, setLang] = useState<Lang>('gu');
  const soundRef = useRef(false);
  const langRef = useRef<Lang>('gu');
  soundRef.current = sound;
  langRef.current = lang;

  // alerts the family has tapped "OK" on, remembered on this phone
  const [seen, setSeenState] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(`tabiyat.seen.${code}`) ?? '[]')); } catch { return new Set(); }
  });
  const dismiss = (id: string) => setSeenState((s) => {
    const next = new Set(s).add(id);
    try { localStorage.setItem(`tabiyat.seen.${code}`, JSON.stringify([...next].slice(-200))); } catch { /* fine */ }
    return next;
  });

  useEffect(() => {
    let stopped = false;
    let known = new Set<string>();
    let first = true;
    const tick = async () => {
      try {
        const r = await fetch(`/api/family/${code}`, { cache: 'no-store' });
        if (r.status === 404) { setMissing(true); return; }
        if (!r.ok) throw new Error(String(r.status));
        const j: { home: PublicHome; entries: Entry[] } = await r.json();
        if (stopped) return;
        if (first) { setLang(j.home.lang); langRef.current = j.home.lang; }
        setHome(j.home);
        setEntries(j.entries);
        setLive(true);
        if (!first) for (const e of j.entries) if (!known.has(e.id) && isAlert(e)) raise(e, j.home.name);
        known = new Set(j.entries.map((e) => e.id));
        first = false;
      } catch { setLive(false); }
      if (!stopped) timer = setTimeout(tick, POLL);
    };
    let timer = setTimeout(tick, 0);
    return () => { stopped = true; clearTimeout(timer); };
  }, [code]);

  function raise(e: Entry, name: string) {
    const l = langRef.current;
    const what = `${name}: ${describe(e, l).main}${e.guide ? `. ${GUIDES[e.guide][l].title}` : ''}`;
    if (soundRef.current) { beep(4); setTimeout(() => speak(what, l), 2200); }
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(`⚠️ ${UI.app[l]}`, { body: what, tag: e.id, requireInteraction: true }); } catch { /* some phones need a service worker */ }
    }
  }

  if (missing) return <><Sky /><main className="app bottom"><div className="sheet">{UI.notFound[lang]}</div></main></>;
  if (!home) return <><Sky /><main className="app bottom"><div className="sheet muted">…</div></main></>;

  const alerts = entries.filter((e) => isAlert(e) && e.at > Date.now() - ALERT_FOR && !seen.has(e.id)).reverse();

  return (
    <>
      <Sky alarm={alerts.length > 0} />
      <main className="app">
        <header className="top">
          <div className="brand"><img src="/icon.svg" alt="" /><div><b>{fill(UI.liveDiary[lang], { name: home.name })}</b><span className={`live ${live ? '' : 'off'}`}>{live ? `● ${UI.connected[lang]}` : UI.reconnecting[lang]}</span></div></div>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label={UI.language[lang]}>
            {(['gu', 'hi', 'en'] as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}
          </select>
        </header>

        {alerts.map((e) => {
          const d = describe(e, lang);
          return (
            <section key={e.id} role="alert" className="alert flash">
              <div className="when">⚠️ {timeOf(e.at, lang)}{e.guide ? ` · ${GUIDES[e.guide][lang].title}` : ''}</div>
              <div className="what">{d.icon} {d.main}</div>
              {e.heard && <div>“{e.heard}”</div>}
              <div className="two">
                {home.phone ? <a href={`tel:+${home.phone}`}>📞 {fill(UI.callPatient[lang], { name: home.name })}</a> : <span />}
                <button onClick={() => dismiss(e.id)}>✓ OK</button>
              </div>
            </section>
          );
        })}

        {!sound
          ? <button className="btn primary" onClick={() => { setSound(true); beep(1); if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }}>🔔 {UI.allowAlerts[lang]}</button>
          : <div className="notice" style={{ background: '#E2F2E8', color: '#1D5B39' }}>🔔 {UI.alertsOn[lang]}</div>}

        {entries.length === 0 && <div className="card muted">{UI.noEntries[lang]}</div>}
        <Today entries={entries} lang={lang} />
        <Insight entries={entries} lang={lang} />
        <Week entries={entries} lang={lang} />
        <EntryList entries={entries} lang={lang} />
        <footer className="foot">{UI.disclaimer[lang]}</footer>
      </main>
    </>
  );
}
