// Trends: the last seven days of sugar or BP as a line against the target band, the averages, and the full history.

import { useState } from 'react';
import { Aura, History, WeekChart } from '../components/ui';
import { diary, useDiary } from '../app/store';
import { week } from '../lib/insight';
import { UI } from '../lib/i18n';
import type { Home } from '../lib/types';
import { W } from '../lib/words';

export function Trends({ home }: { home: Home }) {
  const s = useDiary();
  const lang = home.lang;
  const [kind, setKind] = useState<'sugar' | 'bp'>(home.tracks?.includes('sugar') === false ? 'bp' : 'sugar');
  const w = week(s.entries);
  return (
    <>
      <Aura />
      <main className="page">
        <header className="top enter"><div><div className="eyebrow">{W.trendsTitle[lang]}</div><h1>{W.trends[lang]}</h1></div></header>
        <div className="seg enter enter-2" role="tablist">
          <button role="tab" aria-selected={kind === 'sugar'} className={kind === 'sugar' ? 'on' : ''} onClick={() => setKind('sugar')}>{UI.sugar[lang]}</button>
          <button role="tab" aria-selected={kind === 'bp'} className={kind === 'bp' ? 'on' : ''} onClick={() => setKind('bp')}>{UI.bp[lang]}</button>
        </div>
        <section className="glass card enter enter-2">
          <WeekChart entries={s.entries} kind={kind} lang={lang} />
          <div className="stats">
            {kind === 'sugar' ? (
              <>
                <div><b>{w.fasting ?? '—'}</b><small>{W.fasting[lang]}</small></div>
                <div><b>{w.afterMeal ?? '—'}</b><small>{W.afterMeals[lang]}</small></div>
                <div><b className={w.high ? 'c-high' : ''}>{w.high}</b><small>{W.outOfRange[lang]}</small></div>
              </>
            ) : (
              <>
                <div><b>{w.bp ? `${w.bp.sys}/${w.bp.dia}` : '—'}</b><small>{W.average[lang]}</small></div>
                <div><b>{s.entries.filter((e) => e.data.kind === 'bp' && e.at > Date.now() - 7 * 864e5).length}</b><small>{W.trendsTitle[lang]}</small></div>
                <div><b className={w.high ? 'c-high' : ''}>{w.high}</b><small>{W.outOfRange[lang]}</small></div>
              </>
            )}
          </div>
        </section>
        <div className="section-h"><h3>{W.history[lang]}</h3></div>
        <section className="glass card tight">
          {s.entries.length ? <History entries={s.entries} lang={lang} onRemove={(id) => diary.remove(id)} /> : <p className="empty">{W.noTrends[lang]}</p>}
        </section>
      </main>
    </>
  );
}
