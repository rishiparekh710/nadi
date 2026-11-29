// Pieces several screens use: the sky, the 3D drop, today's tiles, what-raises-your-sugar, the week and the diary.

import { useEffect, useRef } from 'react';
import { FOOD } from '../lib/foods';
import { fill, LEVEL, SLOT, SYMPTOM_NAME, UI, WHEN } from '../lib/i18n';
import { mealEffects, week } from '../lib/insight';
import { foodList } from '../lib/reply';
import { SCENE_LABELS } from '../lib/checks';
import type { Entry, Lang, Level } from '../lib/types';

const locale = (lang: Lang) => (lang === 'en' ? 'en-IN' : `${lang}-IN`);
export const timeOf = (at: number, lang: Lang) => new Date(at).toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit' });
export const dayOf = (at: number, lang: Lang) => new Date(at).toLocaleDateString(locale(lang), { weekday: 'long', day: 'numeric', month: 'short' });
const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** The sky behind the app follows the clock; red during an emergency. */
export function Sky({ alarm = false }: { alarm?: boolean }) {
  const h = new Date().getHours();
  const kind = alarm ? 'red' : h < 5 || h >= 20 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk';
  return <><div className={`sky ${kind}`} />{(kind === 'day' || kind === 'dawn') && <div className="sun" />}</>;
}

// The 3D guide (public/vendor/guide3d.js) and its flat fallback (art.js) are plain scripts on window.
interface Guide3D { ok: boolean; show(el: HTMLElement, scene: string, freezeAt?: number | null): void; stop(): void; has(n: string): boolean }
const g3d = () => (window as unknown as { HX3D?: Guide3D }).HX3D;
const flat = () => (window as unknown as { HX_ART?: Record<string, string> }).HX_ART;

/** One of the 3D scenes, with its labels in the person's language. */
export function Scene({ name, lang, className = 'art' }: { name: string; lang: Lang; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    (window as unknown as { HX3D_TR: (s: string) => string }).HX3D_TR = (s) => SCENE_LABELS[s]?.[lang] ?? s;
    const el = ref.current;
    if (!el) return;
    const g = g3d();
    if (g?.ok && g.has(name)) { g.show(el, name); return () => g.stop(); }
    const art = flat()?.[name];
    if (art) el.innerHTML = art;
    return () => { el.innerHTML = ''; };
  }, [name, lang]);
  return <div ref={ref} className={className} aria-hidden />;
}

export function Badge({ level, lang }: { level: Level; lang: Lang }) {
  return <span className={`pill lv-${level}`}>{LEVEL[level][lang]}</span>;
}

/** One line describing an entry: "Sugar 140 (fasting)", "BP 130/80", "2 Thepla and Tea". */
export function describe(e: Entry, lang: Lang): { icon: string; main: string; sub?: string } {
  const d = e.data;
  switch (d.kind) {
    case 'sugar': return { icon: '🩸', main: `${UI.sugar[lang]} ${d.value}`, sub: WHEN[d.when][lang] || undefined };
    case 'bp': return { icon: '❤️', main: `${UI.bp[lang]} ${d.sys}/${d.dia}`, sub: d.pulse ? `${UI.pulse[lang]} ${d.pulse}` : undefined };
    case 'meal': return { icon: d.items.map((f) => FOOD[f.id]?.emoji ?? '🍽️').slice(0, 3).join(''), main: foodList(d.items, lang), sub: SLOT[d.slot][lang] };
    case 'med': return { icon: '💊', main: `${UI.medicine[lang]}: ${UI.medTaken[lang]}`, sub: d.name };
    case 'symptom': return { icon: '⚠️', main: SYMPTOM_NAME[d.symptom][lang] };
  }
}

export function EntryLine({ e, lang }: { e: Entry; lang: Lang }) {
  const d = describe(e, lang);
  return (
    <div className="entry">
      <span className="em" aria-hidden>{d.icon}</span>
      <div className="grow"><b>{d.main}</b>{d.sub && <small>{d.sub}</small>}</div>
      {e.data.kind !== 'meal' && e.data.kind !== 'med' && <Badge level={e.level} lang={lang} />}
    </div>
  );
}

export function Today({ entries, lang }: { entries: Entry[]; lang: Lang }) {
  const today = entries.filter((e) => e.at >= startOfDay());
  const last = (k: Entry['data']['kind']) => [...today].reverse().find((e) => e.data.kind === k);
  const sugar = last('sugar'), bp = last('bp'), med = last('med');
  const meals = today.filter((e) => e.data.kind === 'meal');
  return (
    <section className="card">
      <h3>{UI.today[lang]}</h3>
      <div className="tiles">
        <div className="tile">
          <div className="k">🩸 {UI.sugar[lang]}</div>
          {sugar?.data.kind === 'sugar'
            ? <><div className={`v tx-${sugar.level}`}>{sugar.data.value}</div><div className="s">{WHEN[sugar.data.when][lang] || timeOf(sugar.at, lang)}</div></>
            : <div className="v none">—</div>}
        </div>
        <div className="tile">
          <div className="k">❤️ {UI.bp[lang]}</div>
          {bp?.data.kind === 'bp'
            ? <><div className={`v tx-${bp.level}`}>{bp.data.sys}/{bp.data.dia}</div><div className="s">{timeOf(bp.at, lang)}</div></>
            : <div className="v none">—</div>}
        </div>
        <div className="tile">
          <div className="k">🍽️ {UI.meals[lang]}</div>
          <div className={`v ${meals.length ? '' : 'none'}`}>{meals.length || '—'}</div>
          <div className="s">{meals.flatMap((m) => (m.data.kind === 'meal' ? m.data.items.map((f) => FOOD[f.id]?.emoji) : [])).slice(0, 6).join('')}</div>
        </div>
        <div className="tile">
          <div className="k">💊 {UI.medicine[lang]}</div>
          <div className={`v ${med ? 'tx-good' : 'none'}`} style={{ fontSize: 24 }}>{med ? `✓ ${UI.medTaken[lang]}` : UI.medNotYet[lang]}</div>
          {med && <div className="s">{timeOf(med.at, lang)}</div>}
        </div>
      </div>
    </section>
  );
}

export function Insight({ entries, lang, onSpeak }: { entries: Entry[]; lang: Lang; onSpeak?: () => void }) {
  const effects = mealEffects(entries).slice(0, 5);
  const top = Math.max(250, ...effects.map((e) => e.avg));
  return (
    <section className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3>🔍 {UI.insightTitle[lang]}</h3>
        {onSpeak && effects.length > 0 && <button className="speak" onClick={onSpeak} aria-label="Speak">🔊</button>}
      </div>
      {effects.length === 0 ? <p className="muted">{UI.insightEmpty[lang]}</p> : (
        <ul className="bars">
          {effects.map((e) => {
            const level: Level = e.avg > 180 ? 'high' : e.avg > 160 ? 'watch' : 'good';
            return (
              <li key={e.key}>
                <div className="t"><span>{e.foods.map((f) => FOOD[f]?.emoji).join('')} {foodList(e.foods, lang)}</span><b className={`tx-${level}`}>{e.avg}</b></div>
                <div className="bar"><i className={`lv-${level}`} style={{ width: `${Math.min(100, (e.avg / top) * 100)}%` }} /></div>
                <small>{fill(UI.times[lang], { n: e.n })}</small>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function Week({ entries, lang }: { entries: Entry[]; lang: Lang }) {
  const w = week(entries);
  if (!w.readings) return null;
  const W = 320, H = 110, now = Date.now(), from = now - 7 * 864e5;
  const x = (t: number) => ((t - from) / (now - from)) * W;
  const y = (v: number) => H - (Math.min(v, 350) / 350) * H;
  return (
    <section className="card week">
      <h3>📈 {UI.week[lang]}</h3>
      {w.sugars.length > 1 && (
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={UI.sugar[lang]}>
          <rect x="0" y={y(180)} width={W} height={y(70) - y(180)} fill="#2F8F5B" opacity="0.09" />
          <line x1="0" x2={W} y1={y(180)} y2={y(180)} stroke="#2F8F5B" strokeDasharray="4 4" opacity="0.5" />
          <polyline points={w.sugars.map((s) => `${x(s.at).toFixed(1)},${y(s.value).toFixed(1)}`).join(' ')} fill="none" stroke="#123A5A" strokeWidth="2.5" strokeLinejoin="round" />
          {w.sugars.map((s) => <circle key={s.at} cx={x(s.at)} cy={y(s.value)} r="3.5" fill={s.value > 180 || s.value < 70 ? '#C2541E' : '#123A5A'} />)}
        </svg>
      )}
      <div className="avgs">
        <div><small>{UI.avgFasting[lang]}</small><b>{w.fasting ?? '—'}</b></div>
        <div><small>{UI.avgAfter[lang]}</small><b>{w.afterMeal ?? '—'}</b></div>
        <div><small>{UI.avgBp[lang]}</small><b>{w.bp ? `${w.bp.sys}/${w.bp.dia}` : '—'}</b></div>
      </div>
    </section>
  );
}

export function EntryList({ entries, lang, onRemove, limit = 30 }: { entries: Entry[]; lang: Lang; onRemove?: (id: string) => void; limit?: number }) {
  const shown = [...entries].reverse().slice(0, limit);
  if (!shown.length) return null;
  let lastDay = '';
  return (
    <section className="card">
      <h3>📒 {UI.history[lang]}</h3>
      <ul className="list">
        {shown.map((e) => {
          const day = dayOf(e.at, lang);
          const header = day !== lastDay ? (lastDay = day) : null;
          const d = describe(e, lang);
          return (
            <li key={e.id}>
              {header && <div className="day">{header}</div>}
              <div className="it">
                <span className="em" aria-hidden>{d.icon}</span>
                <div className="m"><b>{d.main}</b><small>{timeOf(e.at, lang)}{d.sub ? ` · ${d.sub}` : ''}</small></div>
                {e.data.kind !== 'meal' && e.data.kind !== 'med' && <Badge level={e.level} lang={lang} />}
                {onRemove && <button className="x" onClick={() => onRemove(e.id)} aria-label="Remove">✕</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
