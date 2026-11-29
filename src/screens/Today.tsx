// Today: a greeting, the last reading on a gauge, the two guided checks, what to do next, and the day so far.

import { Droplet, HeartPulse, Settings } from 'lucide-react';
import { AdviceCard, Aura, EntryRow, Gauge, greeting, startOfDay, timeOf } from '../components/ui';
import { diary, useDiary } from '../app/store';
import { advise, type AdviceAction } from '../lib/advice';
import { carbsOf } from '../lib/foods';
import { UI, WHEN } from '../lib/i18n';
import type { Home } from '../lib/types';
import { W } from '../lib/words';

export function Today({ home, onCheck, onSettings, onAction }: {
  home: Home; onCheck: (k: 'sugar' | 'bp') => void; onSettings: () => void; onAction: (a: AdviceAction) => void;
}) {
  const s = useDiary();
  const lang = home.lang;
  const today = s.entries.filter((e) => e.at >= startOfDay());
  const sugar = [...s.entries].reverse().find((e) => e.data.kind === 'sugar');
  const bp = [...today].reverse().find((e) => e.data.kind === 'bp');
  const carbs = today.reduce((n, e) => n + (e.data.kind === 'meal' ? carbsOf(e.data.items) : 0), 0);
  const med = today.some((e) => e.data.kind === 'med');
  const tips = advise(s.entries, lang).slice(0, 3);
  const date = new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' });
  const sugarToday = sugar && sugar.at >= startOfDay();

  return (
    <>
      <Aura />
      <main className="page">
        <header className="top enter">
          <div>
            <div className="eyebrow">{date}</div>
            <h1>{greeting(lang)},<br />{home.name}</h1>
          </div>
          <button className="iconbtn" onClick={onSettings} aria-label={W.settings[lang]}><Settings size={20} strokeWidth={1.6} /></button>
        </header>

        {s.sample && <div className="notice enter"><span>{UI.sampleOn[lang]}</span><button onClick={() => diary.clearSample()}>{UI.clearSample[lang]}</button></div>}

        <section className="glass card enter enter-2">
          <div className="eyebrow" style={{ textAlign: 'center' }}>{W.lastSugar[lang]}</div>
          <Gauge lang={lang} value={sugar?.data.kind === 'sugar' ? sugar.data.value : undefined} level={sugar?.level}
            label={sugar?.data.kind === 'sugar' ? `${WHEN[sugar.data.when][lang] ? `${WHEN[sugar.data.when][lang]} · ` : ''}${sugarToday ? timeOf(sugar.at, lang) : new Date(sugar.at).toLocaleDateString()}` : W.noReading[lang]} />
          <div className="stats">
            <div><b className={bp ? `c-${bp.level}` : 'faint'}>{bp?.data.kind === 'bp' ? `${bp.data.sys}/${bp.data.dia}` : '—'}</b><small>{W.bpShort[lang]}</small></div>
            <div><b className={carbs ? '' : 'faint'}>{carbs ? `${carbs}g` : '—'}</b><small>{W.carbsShort[lang]}</small></div>
            <div><b className={med ? 'c-good' : 'faint'}>{med ? '✓' : '—'}</b><small>{W.medsShort[lang]}</small></div>
          </div>
        </section>

        <section className="actions enter enter-3">
          <button className="action dark" onClick={() => onCheck('sugar')}>
            <span className="ic"><Droplet size={21} strokeWidth={1.6} /></span>
            <span><b>{W.checkSugar[lang]}</b><small>{W.guided[lang]}</small></span>
          </button>
          <button className="action warm" onClick={() => onCheck('bp')}>
            <span className="ic"><HeartPulse size={21} strokeWidth={1.6} /></span>
            <span><b>{W.checkBp[lang]}</b><small>{W.guided[lang]}</small></span>
          </button>
        </section>

        {tips.length > 0 && <div className="section-h enter enter-4"><h3>{W.forYou[lang]}</h3></div>}
        <div className="stack">{tips.map((a, k) => <AdviceCard key={a.kind} a={a} lang={lang} i={k + 2} onAction={onAction} />)}</div>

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
