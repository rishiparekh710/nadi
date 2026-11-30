// Food: the day's plate, logged by voice. Each meal shows roughly how heavy it is on sugar and, once measured, the
// sugar that followed it; below, the next meal to have and this person's own meals ranked by what they did.

import { Coffee, Mic, Moon, Sun, Sunrise } from 'lucide-react';
import { AdviceCard, Aura, Ranked, startOfDay, timeOf } from '../components/ui';
import { useDiary } from '../app/store';
import { advise, type AdviceAction } from '../lib/advice';
import { CARBS, FOOD, carbsOf, foodName } from '../lib/foods';
import { SLOT } from '../lib/i18n';
import { pairs } from '../lib/insight';
import type { Entry, Home, MealSlot } from '../lib/types';
import { W } from '../lib/words';
import { Medicines } from '../components/Medicines';

const SLOT_ICON = { breakfast: Sunrise, lunch: Sun, snack: Coffee, dinner: Moon };
const ORDER: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];

export function Food({ home, onSay, onAction }: { home: Home; onSay: () => void; onAction: (a: AdviceAction) => void }) {
  const s = useDiary();
  const lang = home.lang;
  const meals = s.entries.filter((e): e is Entry & { data: Extract<Entry['data'], { kind: 'meal' }> } => e.data.kind === 'meal' && e.at >= startOfDay());
  const after = new Map(pairs(s.entries).map((p) => [p.meal.id, p.sugar]));
  const items = meals.flatMap((m) => m.data.items);
  const total = carbsOf(items);
  const byLoad = { low: 0, medium: 0, high: 0 };
  for (const f of items) byLoad[FOOD[f.id]?.load ?? 'medium'] += (CARBS[f.id] ?? 15) * f.qty;
  const tips = advise(s.entries, lang).filter((a) => a.kind === 'meal' || a.kind === 'swap' || a.kind === 'check_after');
  const date = new Date().toLocaleDateString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <>
      <Aura />
      <main className="page">
        <header className="top enter"><div><div className="eyebrow">{date}</div><h1>{W.foodTitle[lang]}</h1></div></header>

        <section className="glass card enter enter-2">
          <div className="plate">
            <div className="big">{total}</div>
            <div className="muted">{W.carbsToday[lang]}</div>
          </div>
          <div className="loadbar" aria-hidden>
            {total > 0 && (['low', 'medium', 'high'] as const).map((k) => byLoad[k] > 0 && <i key={k} className={`d-${k}`} style={{ width: `${(byLoad[k] / total) * 100}%` }} />)}
          </div>
          <div className="legend">
            <span><i className="dot d-low" />{W.low[lang]}</span><span><i className="dot d-medium" />{W.medium[lang]}</span><span><i className="dot d-high" />{W.high[lang]}</span>
          </div>
          <button className="btn primary" style={{ marginTop: 16 }} onClick={onSay}><Mic size={19} /> {W.sayMeal[lang]}</button>
          <p className="fine" style={{ textAlign: 'center', marginTop: 8 }}>{W.sayMealHint[lang]}</p>
        </section>

        {ORDER.map((slot) => {
          const here = meals.filter((m) => m.data.slot === slot);
          if (!here.length) return null;
          const Icon = SLOT_ICON[slot];
          return here.map((m) => {
            const sugar = after.get(m.id);
            return (
              <section key={m.id} className="glass meal enter enter-3">
                <div className="mh"><Icon size={18} strokeWidth={1.6} className="ic" /><b>{SLOT[slot][lang]}</b><small>{timeOf(m.at, lang)} · ~{carbsOf(m.data.items)} g</small></div>
                <div className="foods">
                  {m.data.items.map((f) => (
                    <span key={f.id} className="food"><i className={`dot d-${FOOD[f.id]?.load ?? 'medium'}`} />{f.qty !== 1 ? `${f.qty} ` : ''}{foodName(f.id, lang)}<em>~{Math.round((CARBS[f.id] ?? 15) * f.qty)}g</em></span>
                  ))}
                </div>
                {sugar?.data.kind === 'sugar'
                  ? <div className="after">{W.sugarAfter[lang]}: <b className={`c-${sugar.level}`}>{sugar.data.value}</b> <span className="faint">· {timeOf(sugar.at, lang)}</span></div>
                  : <div className="after faint">{W.notMeasured[lang]}</div>}
              </section>
            );
          });
        })}

        {tips.length > 0 && <div className="section-h"><h3>{W.forYou[lang]}</h3></div>}
        <div className="stack">{tips.map((a, k) => <AdviceCard key={a.kind} a={a} lang={lang} i={k + 3} onAction={onAction} />)}</div>

        <Medicines lang={lang} />

        <div className="section-h"><h3>{W.ranked[lang]}</h3></div>
        <section className="glass card"><Ranked entries={s.entries} lang={lang} /></section>
      </main>
    </>
  );
}
