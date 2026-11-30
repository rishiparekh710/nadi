// Today: a greeting; one card with the last sugar (gauge), BP and the week's line; the two guided checks as the
// main actions; "Ask Nadi" to do anything by voice; what to do next; and the day so far.

import { useEffect, useState } from 'react';
import { CalendarDays, ChevronRight, Droplet, HeartPulse, Mic, Settings, Volume2 } from 'lucide-react';
import { AdviceCard, Aura, EntryRow, Gauge, Sparkline, greeting, startOfDay, timeOf } from '../components/ui';
import { diary, useDiary } from '../app/store';
import { speak } from '../app/speech';
import { advise, type AdviceAction } from '../lib/advice';
import { UI, WHEN } from '../lib/i18n';
import { readingLine } from '../lib/reply';
import type { Home } from '../lib/types';
import { W } from '../lib/words';
import { DueReminders, ReminderCard } from '../components/Reminders';
import { CareCard } from '../components/Care';
import { careFor } from '../lib/care';

export function Today({ home, onCheck, onSettings, onAction, onSpeak }: {
  home: Home; onCheck: (k: 'sugar' | 'bp') => void; onSettings: () => void; onAction: (a: AdviceAction) => void; onSpeak: () => void;
}) {
  const s = useDiary();
  const lang = home.lang;
  const [all, setAll] = useState(false);
  const [ex, setEx] = useState(0);
  useEffect(() => { const t = setInterval(() => setEx((x) => x + 1), 3200); return () => clearInterval(t); }, []);

  const today = s.entries.filter((e) => e.at >= startOfDay());
  const sugar = [...s.entries].reverse().find((e) => e.data.kind === 'sugar');
  const bp = [...s.entries].reverse().find((e) => e.data.kind === 'bp');
  const week = s.entries.filter((e) => e.data.kind === 'sugar' && e.at > Date.now() - 7 * 864e5).map((e) => (e.data.kind === 'sugar' ? e.data.value : 0));
  const tips = advise(s.entries, lang);
  const shown = all ? tips : tips.slice(0, 2);
  const date = new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' });
  const when = (t: number) => (t >= startOfDay() ? timeOf(t, lang) : new Date(t).toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { day: 'numeric', month: 'short' }));
  const examples = W.askExamples[lang];

  const readAloud = () => {
    const lines = [sugar, bp].flatMap((e) => (e ? [readingLine(e, lang)] : [])).filter(Boolean);
    if (lines.length) speak(lines.flatMap((l) => l!.speech), lang);
  };

  return (
    <>
      <Aura />
      <main className="page">
        <header className="top enter">
          <div>
            <div className="date"><CalendarDays size={16} strokeWidth={1.8} /> {date}</div>
            <h1>{greeting(lang)},<br /><span className="name">{home.name}</span></h1>
          </div>
          <button className="iconbtn" onClick={onSettings} aria-label={W.settings[lang]}><Settings size={20} strokeWidth={1.7} /></button>
        </header>

        {s.sample && <div className="notice enter"><span>{UI.sampleOn[lang]}</span><button onClick={() => diary.clearSample()}>{UI.clearSample[lang]}</button></div>}

        <DueReminders lang={lang} onCheck={onCheck} onSpeak={onSpeak} />

        <section className="glass vitals enter enter-2" aria-label={W.lastReading[lang]}>
          <Gauge lang={lang} value={sugar?.data.kind === 'sugar' ? sugar.data.value : undefined} level={sugar?.level} />
          <div className="side">
            <div className="vital">
              <span className="ic bp"><HeartPulse size={19} strokeWidth={1.8} /></span>
              <div className="grow">
                <b className={bp && bp.level !== 'good' ? `c-${bp.level}` : ''}>{bp?.data.kind === 'bp' ? `${bp.data.sys}/${bp.data.dia}` : '—'}</b>
                <small>{W.bpShort[lang]}{bp?.data.kind === 'bp' && bp.data.pulse ? ` · ${W.pulse[lang]} ${bp.data.pulse}` : ' · mmHg'}</small>
              </div>
            </div>
            <div className="lastread">
              <b>{W.lastReading[lang]}</b>
              <small>{sugar?.data.kind === 'sugar' ? `${WHEN[sugar.data.when][lang] ? `${WHEN[sugar.data.when][lang]} · ` : ''}${when(sugar.at)}` : W.noReading[lang]}</small>
              <Sparkline values={week} />
            </div>
            {(sugar || bp) && <button className="speakread" onClick={readAloud}><Volume2 size={16} /> {W.hearIt[lang]}</button>}
          </div>
        </section>

        <section className="actions enter enter-3">
          <button className="action sugar" onClick={() => onCheck('sugar')}>
            <span className="ic"><Droplet size={22} strokeWidth={1.7} /></span>
            <span className="grow"><b>{W.checkSugar[lang]}</b><small>{W.guided[lang]}</small></span>
            <span className="chev"><ChevronRight size={17} /></span>
          </button>
          <button className="action bp" onClick={() => onCheck('bp')}>
            <span className="ic"><HeartPulse size={22} strokeWidth={1.7} /></span>
            <span className="grow"><b>{W.checkBp[lang]}</b><small>{W.guided[lang]}</small></span>
            <span className="chev"><ChevronRight size={17} /></span>
          </button>
        </section>

        {(sugar || bp) && <CareCard level={careFor(s.entries)} lang={lang} />}

        <ReminderCard lang={lang} />

        <button className="glass ask enter enter-4" onClick={onSpeak}>
          <span className="mic"><Mic size={20} strokeWidth={1.8} /></span>
          <span className="grow"><b>{W.askNadi[lang]}</b><small>“{examples[ex % examples.length]}”</small></span>
          <span className="wave" aria-hidden><i /><i /><i /><i /></span>
        </button>

        {tips.length > 0 && (
          <div className="section-h enter enter-4">
            <h3>{W.forYou[lang]}</h3>
            {tips.length > 2 && <button onClick={() => setAll((x) => !x)}>{all ? W.showLess[lang] : W.viewAll[lang]} <ChevronRight size={15} /></button>}
          </div>
        )}
        <div className="stack">{shown.map((a, k) => <AdviceCard key={a.kind} a={a} lang={lang} i={k + 3} onAction={onAction} />)}</div>

        <div className="section-h"><h3>{W.yourDay[lang]}</h3></div>
        <section className="glass card tight">
          {today.length ? <div className="entries">{[...today].reverse().map((e) => <EntryRow key={e.id} e={e} lang={lang} onRemove={() => diary.remove(e.id)} />)}</div>
            : <p className="empty">{W.nothingToday[lang]}</p>}
        </section>
        <p className="foot-note">{UI.disclaimer[lang]}<br />{W.voiceCredit[lang]}</p>
      </main>
    </>
  );
}
