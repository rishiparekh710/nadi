// Nadi's building blocks: the aura, line icons, the reading gauge, entry rows, recommendation cards, the meal
// ranking, the week chart and the 3D scene host. No emoji anywhere: thin line icons only.

import { useEffect, useRef, useState } from 'react';
import {
  ChevronRight, Coffee, Volume2, Droplet, Footprints, HeartPulse, Pill, Salad, ShieldCheck, Stethoscope, Sunrise, Timer,
  TriangleAlert, Utensils, Wheat, X, type LucideIcon,
} from 'lucide-react';
import type { Advice, AdviceAction } from '../lib/advice';
import { speak } from '../app/speech';
import { SCENE_LABELS } from '../lib/checks';
import { carbsOf } from '../lib/foods';
import { LEVEL, SLOT, SYMPTOM_NAME, UI, WHEN, fill } from '../lib/i18n';
import { mealEffects } from '../lib/insight';
import { foodList } from '../lib/reply';
import type { Entry, Lang, Level } from '../lib/types';
import { W } from '../lib/words';

export const locale = (lang: Lang) => (lang === 'en' ? 'en-IN' : `${lang}-IN`);
export const timeOf = (at: number, lang: Lang) => new Date(at).toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit' });
export const dayOf = (at: number, lang: Lang) => new Date(at).toLocaleDateString(locale(lang), { weekday: 'long', day: 'numeric', month: 'long' });
export const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const greeting = (lang: Lang, h = new Date().getHours()) => (h < 12 ? W.morning : h < 17 ? W.afternoon : W.evening)[lang];

/** The slow-moving colour field behind every screen; warmer red during an alert. */
export function Aura({ alert = false }: { alert?: boolean }) {
  const h = new Date().getHours();
  const kind = alert ? 'alert' : h < 5 || h >= 20 ? 'night' : h < 9 ? 'dawn' : h < 17 ? 'day' : 'dusk';
  return <div className={`aura ${kind}`} aria-hidden><i /><i /><i /></div>;
}

export const KIND_ICON: Record<Entry['data']['kind'], LucideIcon> = { sugar: Droplet, bp: HeartPulse, meal: Utensils, med: Pill, symptom: TriangleAlert };

/** One line describing an entry: "Sugar 140", "BP 130/80", "2 Thepla and Tea". */
export function describe(e: Entry, lang: Lang): { main: string; sub?: string } {
  const d = e.data;
  switch (d.kind) {
    case 'sugar': return { main: `${UI.sugar[lang]} ${d.value}`, sub: WHEN[d.when][lang] || undefined };
    case 'bp': return { main: `${UI.bp[lang]} ${d.sys}/${d.dia}`, sub: d.pulse ? `${UI.pulse[lang]} ${d.pulse}` : undefined };
    case 'meal': return { main: foodList(d.items, lang), sub: `${SLOT[d.slot][lang]} · ~${carbsOf(d.items)} g` };
    case 'med': return { main: `${UI.medicine[lang]}: ${UI.medTaken[lang]}`, sub: d.name };
    case 'symptom': return { main: SYMPTOM_NAME[d.symptom][lang] };
  }
}

export function LevelPill({ level, lang }: { level: Level; lang: Lang }) {
  return <span className={`pill p-${level}`}><span className={`dot d-${level === 'low' ? 'bad' : level}`} />{LEVEL[level][lang]}</span>;
}

export function EntryRow({ e, lang, onRemove }: { e: Entry; lang: Lang; onRemove?: () => void }) {
  const d = describe(e, lang);
  const Icon = KIND_ICON[e.data.kind];
  return (
    <div className="entry">
      <span className={`ic k-${e.data.kind}`}><Icon size={19} strokeWidth={1.7} /></span>
      <div className="m"><b>{d.main}</b><small>{timeOf(e.at, lang)}{d.sub ? ` · ${d.sub}` : ''}</small></div>
      {(e.data.kind === 'sugar' || e.data.kind === 'bp' || e.data.kind === 'symptom') && <LevelPill level={e.level} lang={lang} />}
      {onRemove && <button className="x" onClick={onRemove} aria-label="Remove"><X size={16} /></button>}
    </div>
  );
}

/** Entries grouped by day, newest first. */
export function History({ entries, lang, onRemove, limit = 40 }: { entries: Entry[]; lang: Lang; onRemove?: (id: string) => void; limit?: number }) {
  const shown = [...entries].reverse().slice(0, limit);
  let last = '';
  return (
    <div className="entries">
      {shown.map((e) => {
        const day = dayOf(e.at, lang);
        const head = day !== last ? (last = day) : null;
        return (
          <div key={e.id}>
            {head && <div className="day-h">{head}</div>}
            <EntryRow e={e} lang={lang} onRemove={onRemove ? () => onRemove(e.id) : undefined} />
          </div>
        );
      })}
    </div>
  );
}

/** A 270° gauge for a sugar reading: teal arc, a drop, the number, and how it looks. */
export function Gauge({ value, level, lang, big = false }: { value?: number; level?: Level; lang: Lang; big?: boolean }) {
  const R = 100, C = 2 * Math.PI * R, ARC = C * 0.75;
  const lo = 40, hi = 400;
  const f = (v: number) => Math.max(0, Math.min(1, (v - lo) / (hi - lo)));
  const [shown, setShown] = useState(0);
  useEffect(() => { const t = setTimeout(() => setShown(value ?? 0), 60); return () => clearTimeout(t); }, [value]);
  const id = useRef(`g${Math.random().toString(36).slice(2, 8)}`).current;
  const warm = level && level !== 'good';
  return (
    <div className={`gauge ${big ? 'big' : ''}`}>
      <svg viewBox="0 0 240 240" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            {warm ? <><stop offset="0" stopColor="#F2B24A" /><stop offset="1" stopColor={level === 'watch' ? '#D3962A' : '#E0485A'} /></>
              : <><stop offset="0" stopColor="#85C3CB" /><stop offset="1" stopColor="#1B5560" /></>}
          </linearGradient>
        </defs>
        <circle className="trk" cx="120" cy="120" r={R} strokeDasharray={`${ARC} ${C}`} />
        {value !== undefined && <circle className="val" cx="120" cy="120" r={R} stroke={`url(#${id})`} strokeDasharray={`${ARC * f(shown)} ${C}`} />}
      </svg>
      <div className="mid">
        <Droplet className="drop" size={big ? 22 : 18} strokeWidth={1.8} />
        <div className={`num ${value === undefined ? 'faint' : level && level !== 'good' ? `c-${level}` : ''}`}>{value ?? '—'}</div>
        <div className="unit">{W.mgdl[lang]}</div>
      </div>
      {level && <div className="lab"><LevelPill level={level} lang={lang} /></div>}
    </div>
  );
}

/** A small line of the last week's sugar readings. */
export function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const W_ = 140, H = 42, lo = Math.min(...values, 70), hi = Math.max(...values, 200);
  const x = (i: number) => 4 + (i / (values.length - 1)) * (W_ - 8);
  const y = (v: number) => H - 5 - ((v - lo) / (hi - lo)) * (H - 10);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <svg className="spark" viewBox={`0 0 ${W_} ${H}`} aria-hidden>
      <defs><linearGradient id="spk" x1="0" x2="1"><stop offset="0" stopColor="#BEDBE2" /><stop offset="1" stopColor="#1B5560" /></linearGradient></defs>
      <path d={d} fill="none" stroke="url(#spk)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="3.6" fill="#1B5560" />
    </svg>
  );
}

const ADVICE_ICON: Record<Advice['kind'], LucideIcon> = {
  walk: Footprints, check_after: Timer, check_later: Timer, doctor: Stethoscope, check_fasting: Sunrise, med: Pill, meal: Salad,
  swap: Wheat, check_bp: HeartPulse, on_track: ShieldCheck,
};

/** A recommendation: tap the card to act on it (start the check, send to the doctor), or the speaker to hear it. */
export function AdviceCard({ a, lang, onAction, i = 0 }: { a: Advice; lang: Lang; onAction?: (x: AdviceAction) => void; i?: number }) {
  const Icon = a.kind === 'swap' && a.foods?.some((f) => f === 'tea' || f === 'coffee') ? Coffee : ADVICE_ICON[a.kind];
  const act = a.action && onAction ? () => onAction(a.action!) : undefined;
  return (
    <div className={`glass advice k-${a.kind} enter enter-${Math.min(5, i + 2)}`} role={act ? 'button' : undefined} onClick={act} style={act ? { cursor: 'pointer' } : undefined}>
      <span className="ic"><Icon size={19} strokeWidth={1.8} /></span>
      <div className="grow">
        <h4>{a.title}</h4>
        <p>{a.body}</p>
      </div>
      <button className="chev" onClick={(e) => { e.stopPropagation(); if (act) act(); else speak(a.speech, lang); }} aria-label={act ? W.open[lang] : 'Speak'}>
        {act ? <ChevronRight size={18} /> : <Volume2 size={16} />}
      </button>
    </div>
  );
}

/** Meals ranked by the sugar that followed them: this person's own evidence. */
export function Ranked({ entries, lang }: { entries: Entry[]; lang: Lang }) {
  const effects = mealEffects(entries).slice(0, 6);
  if (!effects.length) return <p className="empty">{W.rankedEmpty[lang]}</p>;
  const top = Math.max(250, ...effects.map((e) => e.avg));
  return (
    <ul className="ranked">
      {effects.map((e) => {
        const level: Level = e.avg > 180 ? 'high' : e.avg > 160 ? 'watch' : 'good';
        return (
          <li key={e.key}>
            <div className="t"><span>{foodList(e.foods, lang)}</span><b className={`c-${level}`}>{e.avg}</b></div>
            <div className="bar"><i className={`d-${level}`} style={{ width: `${Math.min(100, (e.avg / top) * 100)}%` }} /></div>
            <small>{fill(W.times[lang], { n: e.n })}</small>
          </li>
        );
      })}
    </ul>
  );
}

/** Seven days of sugar (or BP) as a line, with the target band. */
export function WeekChart({ entries, kind, lang }: { entries: Entry[]; kind: 'sugar' | 'bp'; lang: Lang }) {
  const now = Date.now(), from = startOfDay(now) - 6 * 864e5;
  const pts = entries.filter((e) => e.at >= from && e.data.kind === kind);
  if (pts.length < 2) return <p className="empty">{W.noTrends[lang]}</p>;
  const Wd = 340, H = 180, padL = 26, padB = 20;
  const x = (t: number) => padL + ((t - from) / (now - from)) * (Wd - padL - 6);
  const [lo, hi] = kind === 'sugar' ? [50, 320] : [50, 200];
  const y = (v: number) => (H - padB) - ((Math.min(Math.max(v, lo), hi) - lo) / (hi - lo)) * (H - padB - 8);
  const line = (vals: [number, number][]) => vals.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const band = kind === 'sugar' ? [80, 180] : [60, 130];
  const days = Array.from({ length: 7 }, (_, i) => from + i * 864e5);
  const series: { vals: [number, number][]; color: string }[] = kind === 'sugar'
    ? [{ vals: pts.map((e) => [e.at, e.data.kind === 'sugar' ? e.data.value : 0]), color: 'var(--brand)' }]
    : [{ vals: pts.map((e) => [e.at, e.data.kind === 'bp' ? e.data.sys : 0]), color: 'var(--brand)' },
      { vals: pts.map((e) => [e.at, e.data.kind === 'bp' ? e.data.dia : 0]), color: 'var(--accent)' }];
  return (
    <svg className="chart" viewBox={`0 0 ${Wd} ${H}`} role="img" aria-label={kind}>
      <rect x={padL} y={y(band[1])} width={Wd - padL - 6} height={y(band[0]) - y(band[1])} fill="rgba(61,140,104,.09)" rx="6" />
      {[band[0], band[1]].map((v) => <text key={v} x={0} y={y(v) + 3}>{v}</text>)}
      {days.map((d) => <text key={d} x={x(d + 432e5) - 8} y={H - 4}>{new Date(d).toLocaleDateString(locale(lang), { weekday: 'narrow' })}</text>)}
      {series.map((s, k) => (
        <g key={k}>
          <path d={line(s.vals)} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity=".85" />
          {s.vals.map(([t, v]) => <circle key={t} cx={x(t)} cy={y(v)} r="3.2" fill={v > band[1] + (kind === 'sugar' ? 0 : 10) || v < (kind === 'sugar' ? 70 : 50) ? 'var(--high)' : s.color} />)}
        </g>
      ))}
    </svg>
  );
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


