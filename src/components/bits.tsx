// Pieces both screens use: today's tiles, what-raises-your-sugar, the week's chart and the diary list.

import { FOOD } from '../lib/foods';
import { fill, LEVEL, SLOT, SYMPTOM_NAME, UI, WHEN } from '../lib/i18n';
import { mealEffects, week } from '../lib/insight';
import { foodList } from '../lib/reply';
import type { Entry, Lang, Level } from '../lib/types';

export const LEVEL_BG: Record<Level, string> = {
  good: 'bg-good', watch: 'bg-watch', high: 'bg-high', urgent: 'bg-urgent', low: 'bg-urgent',
};
export const LEVEL_TEXT: Record<Level, string> = {
  good: 'text-good', watch: 'text-watch', high: 'text-high', urgent: 'text-urgent', low: 'text-urgent',
};

const locale = (lang: Lang) => (lang === 'en' ? 'en-IN' : `${lang}-IN`);
export const timeOf = (at: number, lang: Lang) => new Date(at).toLocaleTimeString(locale(lang), { hour: 'numeric', minute: '2-digit' });
export const dayOf = (at: number, lang: Lang) => new Date(at).toLocaleDateString(locale(lang), { weekday: 'long', day: 'numeric', month: 'short' });
const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

export function Badge({ level, lang }: { level: Level; lang: Lang }) {
  return <span className={`${LEVEL_BG[level]} rounded-full px-2.5 py-0.5 text-sm font-semibold text-white`}>{LEVEL[level][lang]}</span>;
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

export function Today({ entries, lang }: { entries: Entry[]; lang: Lang }) {
  const today = entries.filter((e) => e.at >= startOfDay());
  const last = <K extends Entry['data']['kind']>(k: K) => [...today].reverse().find((e) => e.data.kind === k);
  const sugar = last('sugar'), bp = last('bp');
  const meals = today.filter((e) => e.data.kind === 'meal');
  const med = last('med');
  const tile = 'rounded-2xl bg-white p-3 shadow-sm ring-1 ring-stone-200';
  return (
    <section aria-label={UI.today[lang]}>
      <h2 className="mb-2 text-lg font-bold">{UI.today[lang]}</h2>
      <div className="grid grid-cols-2 gap-3">
        <div className={tile}>
          <div className="text-sm text-muted">🩸 {UI.sugar[lang]}</div>
          {sugar && sugar.data.kind === 'sugar'
            ? <><div className={`text-3xl font-extrabold ${LEVEL_TEXT[sugar.level]}`}>{sugar.data.value}</div>
              <div className="text-sm text-muted">{WHEN[sugar.data.when][lang] || timeOf(sugar.at, lang)}</div></>
            : <div className="text-3xl font-extrabold text-stone-300">{UI.nothingYet[lang]}</div>}
        </div>
        <div className={tile}>
          <div className="text-sm text-muted">❤️ {UI.bp[lang]}</div>
          {bp && bp.data.kind === 'bp'
            ? <><div className={`text-3xl font-extrabold ${LEVEL_TEXT[bp.level]}`}>{bp.data.sys}/{bp.data.dia}</div>
              <div className="text-sm text-muted">{timeOf(bp.at, lang)}</div></>
            : <div className="text-3xl font-extrabold text-stone-300">{UI.nothingYet[lang]}</div>}
        </div>
        <div className={tile}>
          <div className="text-sm text-muted">🍽️ {UI.meals[lang]}</div>
          <div className="text-2xl font-extrabold">{meals.length || UI.nothingYet[lang]}</div>
          <div className="truncate text-lg">{meals.flatMap((m) => (m.data.kind === 'meal' ? m.data.items.map((f) => FOOD[f.id]?.emoji) : [])).slice(0, 6).join('')}</div>
        </div>
        <div className={tile}>
          <div className="text-sm text-muted">💊 {UI.medicine[lang]}</div>
          <div className={`text-2xl font-extrabold ${med ? 'text-good' : 'text-stone-400'}`}>{med ? `✓ ${UI.medTaken[lang]}` : UI.medNotYet[lang]}</div>
          {med && <div className="text-sm text-muted">{timeOf(med.at, lang)}</div>}
        </div>
      </div>
    </section>
  );
}

export function Insight({ entries, lang, onSpeak }: { entries: Entry[]; lang: Lang; onSpeak?: () => void }) {
  const effects = mealEffects(entries).slice(0, 5);
  const top = Math.max(250, ...effects.map((e) => e.avg));
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-lg font-bold">🔍 {UI.insightTitle[lang]}</h2>
        {onSpeak && effects.length > 0 && (
          <button onClick={onSpeak} className="rounded-full bg-brand/10 px-3 py-1 text-brand" aria-label="Speak">🔊</button>
        )}
      </div>
      {effects.length === 0 ? <p className="text-muted">{UI.insightEmpty[lang]}</p> : (
        <ul className="space-y-3">
          {effects.map((e) => {
            const level: Level = e.avg > 180 ? 'high' : e.avg > 160 ? 'watch' : 'good';
            return (
              <li key={e.key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{e.foods.map((f) => FOOD[f]?.emoji).join('')} {foodList(e.foods, lang)}</span>
                  <span className={`shrink-0 text-xl font-extrabold ${LEVEL_TEXT[level]}`}>{e.avg}</span>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-stone-100">
                  <div className={`h-full rounded-full ${LEVEL_BG[level]}`} style={{ width: `${Math.min(100, (e.avg / top) * 100)}%` }} />
                </div>
                <div className="text-sm text-muted">{fill(UI.times[lang], { n: e.n })}</div>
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
  const W = 320, H = 120, now = Date.now(), from = now - 7 * 864e5;
  const x = (t: number) => ((t - from) / (now - from)) * W;
  const y = (v: number) => H - (Math.min(v, 350) / 350) * H;
  const pts = w.sugars.map((s) => `${x(s.at).toFixed(1)},${y(s.value).toFixed(1)}`).join(' ');
  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
      <h2 className="mb-2 text-lg font-bold">📈 {UI.week[lang]}</h2>
      {w.sugars.length > 1 && (
        <svg viewBox={`0 0 ${W} ${H}`} className="mb-3 h-28 w-full" role="img" aria-label={UI.sugar[lang]}>
          <rect x="0" y={y(180)} width={W} height={y(70) - y(180)} fill="#15803d" opacity="0.08" />
          <line x1="0" x2={W} y1={y(180)} y2={y(180)} stroke="#15803d" strokeDasharray="4 4" opacity="0.5" />
          <polyline points={pts} fill="none" stroke="#0f766e" strokeWidth="2.5" strokeLinejoin="round" />
          {w.sugars.map((s) => (
            <circle key={s.at} cx={x(s.at)} cy={y(s.value)} r="3.5" fill={s.value > 180 || s.value < 70 ? '#c2410c' : '#0f766e'} />
          ))}
        </svg>
      )}
      <dl className="grid grid-cols-3 gap-2 text-center">
        <div><dt className="text-xs text-muted">{UI.avgFasting[lang]}</dt><dd className="text-xl font-extrabold">{w.fasting ?? '—'}</dd></div>
        <div><dt className="text-xs text-muted">{UI.avgAfter[lang]}</dt><dd className="text-xl font-extrabold">{w.afterMeal ?? '—'}</dd></div>
        <div><dt className="text-xs text-muted">{UI.avgBp[lang]}</dt><dd className="text-xl font-extrabold">{w.bp ? `${w.bp.sys}/${w.bp.dia}` : '—'}</dd></div>
      </dl>
    </section>
  );
}

export function EntryList({ entries, lang, onRemove, limit = 30 }: { entries: Entry[]; lang: Lang; onRemove?: (id: string) => void; limit?: number }) {
  const shown = [...entries].reverse().slice(0, limit);
  if (!shown.length) return null;
  let lastDay = '';
  return (
    <section>
      <h2 className="mb-2 text-lg font-bold">📒 {UI.history[lang]}</h2>
      <ul className="space-y-2">
        {shown.map((e) => {
          const day = dayOf(e.at, lang);
          const header = day !== lastDay ? (lastDay = day) : null;
          const d = describe(e, lang);
          return (
            <li key={e.id}>
              {header && <div className="mt-3 mb-1 text-sm font-semibold text-muted">{header}</div>}
              <div className="flex items-center gap-3 rounded-xl bg-white p-3 ring-1 ring-stone-200">
                <span className="text-2xl" aria-hidden>{d.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{d.main}</div>
                  <div className="text-sm text-muted">{timeOf(e.at, lang)}{d.sub ? ` · ${d.sub}` : ''}</div>
                </div>
                {e.data.kind !== 'meal' && e.data.kind !== 'med' && <Badge level={e.level} lang={lang} />}
                {onRemove && <button onClick={() => onRemove(e.id)} className="px-1 text-stone-400" aria-label="Remove">✕</button>}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
