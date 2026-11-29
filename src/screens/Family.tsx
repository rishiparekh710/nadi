// What the son or daughter sees, from the link on WhatsApp: the diary, kept up to date every 2 seconds, and a loud
// alert when a dangerous reading is spoken, wherever they are. No app to install, no login: the link is the key
// (read only).

import { useEffect, useRef, useState } from 'react';
import { BellRing, Check, Phone } from 'lucide-react';
import { Aura, dayOf, describe, Gauge, History, Ranked, timeOf, WeekChart } from '../components/ui';
import { week } from '../lib/insight';
import { W } from '../lib/words';
import { fixed, type Speech } from '../lib/speech';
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
    try { return new Set(JSON.parse(localStorage.getItem(`nadi.seen.${code}`) ?? '[]')); } catch { return new Set(); }
  });
  const dismiss = (id: string) => setSeenState((s) => {
    const next = new Set(s).add(id);
    try { localStorage.setItem(`nadi.seen.${code}`, JSON.stringify([...next].slice(-200))); } catch { /* fine */ }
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
    const said: Speech = e.data.kind === 'sugar' ? [...fixed(UI.sugar[l]), { num: e.data.value }]
      : e.data.kind === 'bp' ? [...fixed(UI.bp[l]), { num: e.data.sys }, { text: l === 'en' ? 'by' : l === 'gu' ? 'બાય' : 'बाय' }, { num: e.data.dia }] : [];
    if (e.guide) said.push(...fixed(GUIDES[e.guide][l].title));
    if (soundRef.current) { beep(4); setTimeout(() => speak(said.length ? said : what, l), 2200); }
    navigator.vibrate?.([400, 200, 400, 200, 400]);
    if ('Notification' in window && Notification.permission === 'granted') {
      try { new Notification(UI.app[l], { body: what, tag: e.id, requireInteraction: true }); } catch { /* some phones need a service worker */ }
    }
  }

  if (missing) return <><Aura /><main className="page full"><div className="glass card" style={{ marginTop: 'auto' }}>{UI.notFound[lang]}</div></main></>;
  if (!home) return <><Aura /><main className="page full"><div className="glass card faint" style={{ marginTop: 'auto' }}>…</div></main></>;

  const alerts = entries.filter((e) => isAlert(e) && e.at > Date.now() - ALERT_FOR && !seen.has(e.id)).reverse();
  const sugar = [...entries].reverse().find((e) => e.data.kind === 'sugar');
  const bp = [...entries].reverse().find((e) => e.data.kind === 'bp');

  return (
    <>
      <Aura alert={alerts.length > 0} />
      <main className="page full">
        <header className="top enter">
          <div>
            <span className={`live ${live ? '' : 'off'}`}><i className="dot" />{live ? UI.connected[lang] : UI.reconnecting[lang]}</span>
            <h1 style={{ marginTop: 10 }}>{fill(UI.liveDiary[lang], { name: home.name })}</h1>
          </div>
          <select value={lang} onChange={(e) => setLang(e.target.value as Lang)} aria-label={UI.language[lang]}>
            {(['gu', 'hi', 'en'] as Lang[]).map((l) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}
          </select>
        </header>

        {alerts.map((e) => (
          <section key={e.id} role="alert" className="alertcard enter">
            <div className="when">{timeOf(e.at, lang)}{e.guide ? ` · ${GUIDES[e.guide][lang].title}` : ''}</div>
            <div className="what">{describe(e, lang).main}</div>
            {e.heard && <div style={{ opacity: .9 }}>“{e.heard}”</div>}
            <div className="two">
              {home.phone ? <a href={`tel:+${home.phone}`}><Phone size={17} /> {fill(UI.callPatient[lang], { name: home.name })}</a> : <span />}
              <button onClick={() => dismiss(e.id)}><Check size={17} /> OK</button>
            </div>
          </section>
        ))}

        {!sound
          ? <button className="btn primary" onClick={() => { setSound(true); beep(1); if ('Notification' in window && Notification.permission === 'default') Notification.requestPermission(); }}><BellRing size={19} /> {UI.allowAlerts[lang]}</button>
          : <div className="notice"><span className="row" style={{ gap: 8 }}><BellRing size={16} /> {UI.alertsOn[lang]}</span></div>}

        <section className="glass card enter enter-2">
          <div className="eyebrow" style={{ textAlign: 'center' }}>{W.lastSugar[lang]}</div>
          <Gauge lang={lang} value={sugar?.data.kind === 'sugar' ? sugar.data.value : undefined} level={sugar?.level} big />
          <p className="fine" style={{ textAlign: 'center', marginTop: 10 }}>{sugar ? `${dayOf(sugar.at, lang)} · ${timeOf(sugar.at, lang)}` : W.noReading[lang]}</p>
          <div className="stats">
            <div><b className={bp ? `c-${bp.level}` : 'faint'}>{bp?.data.kind === 'bp' ? `${bp.data.sys}/${bp.data.dia}` : '—'}</b><small>{W.bpShort[lang]}</small></div>
            <div><b>{week(entries).fasting ?? '—'}</b><small>{W.fasting[lang]}</small></div>
            <div><b>{week(entries).afterMeal ?? '—'}</b><small>{W.afterMeals[lang]}</small></div>
          </div>
        </section>

        <div className="section-h"><h3>{W.trendsTitle[lang]}</h3></div>
        <section className="glass card"><WeekChart entries={entries} kind="sugar" lang={lang} /></section>
        <div className="section-h"><h3>{W.ranked[lang]}</h3></div>
        <section className="glass card"><Ranked entries={entries} lang={lang} /></section>
        <div className="section-h"><h3>{W.history[lang]}</h3></div>
        <section className="glass card tight">{entries.length ? <History entries={entries} lang={lang} /> : <p className="empty">{UI.noEntries[lang]}</p>}</section>
        <p className="foot-note">{UI.disclaimer[lang]}</p>
      </main>
    </>
  );
}
