// "What did you eat?" and "Did you take your medicine?" after a check, asked aloud and answered by voice or tap.

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Check, Pill, Utensils } from 'lucide-react';
import { canListen, listen, speak, stopSpeaking, type Listening } from '../app/speech';
import { diary, randomId } from '../app/store';
import { mealFrom, mealTime, questionsFor, yesNo, type Meal } from '../lib/followup';
import { foodList } from '../lib/reply';
import { fixed } from '../lib/speech';
import type { Entry, Lang } from '../lib/types';
import { W } from '../lib/words';
import { MicStatus, type MicState } from './MicStatus';

type Q = 'food' | 'med';

/** @param auto start asking by voice (after the result has been spoken) */
export function FollowUp({ reading, lang, auto }: { reading: Entry; lang: Lang; auto: boolean }) {
  const [asks] = useState(() => questionsFor(diary.get().entries, reading));
  const [queue, setQueue] = useState<Q[]>(() => [...(asks.food ? ['food' as Q] : []), ...(asks.med ? ['med' as Q] : [])]);
  const [saved, setSaved] = useState<string[]>([]);
  const [state, setState] = useState<MicState>('idle');
  const [heard, setHeard] = useState('');
  const [typed, setTyped] = useState('');
  const [again, setAgain] = useState(0);
  const gen = useRef(0);
  const rec = useRef<Listening | null>(null);
  const q = queue[0];

  const done = (note?: string) => {
    gen.current++;
    rec.current?.stop();
    stopSpeaking();
    setState('idle');
    setHeard('');
    if (note) setSaved((x) => [...x, note]);
    setQueue((x) => x.slice(1));
  };
  const saveMeal = (meal: Meal, said: string) => {
    diary.add([{ id: randomId('e_', 22), at: mealTime(reading), heard: said, level: 'good', data: meal }]);
    done(foodList(meal.items, lang));
  };
  const saveMed = (taken: boolean, said: string) => {
    if (taken) diary.add([{ id: randomId('e_', 22), at: Date.now(), heard: said, level: 'good', data: { kind: 'med' } }]);
    done(taken ? W.medYes[lang] : W.medNo[lang]);
  };
  /** True when the answer was understood. */
  const answer = (guesses: string[]): boolean => {
    if (q === 'food') {
      const meal = mealFrom(guesses, lang, mealTime(reading));
      if (meal) { saveMeal(meal, guesses[0]); return true; }
      if (yesNo(guesses) === false) { done(); return true; }
      return false;
    }
    const taken = yesNo(guesses);
    if (taken === null) return false;
    saveMed(taken, guesses[0]);
    return true;
  };

  useEffect(() => {
    if (!auto || !q) return;
    const my = ++gen.current;
    const alive = () => gen.current === my;
    (async () => {
      setState('speaking');
      await speak(fixed((q === 'food' ? W.askFood : W.askMed)[lang]), lang);
      if (!alive()) return;
      for (let tries = 0; tries < 2 && alive() && canListen(); tries++) {
        setState('starting');
        const l = listen(lang, setHeard, () => alive() && setState('listening'));
        rec.current = l;
        let said: string[] = [];
        try { said = await l.done; } catch { break; }
        if (!alive()) return;
        if (said.length && answer(said)) return;
      }
      if (alive()) setState('idle');
    })();
    return () => { gen.current++; rec.current?.stop(); stopSpeaking(); };
  }, [auto, q, again]);  // eslint-disable-line react-hooks/exhaustive-deps

  if (!q && !saved.length) return null;
  return (
    <section className="glass card follow enter enter-3" aria-live="polite">
      {saved.map((s) => <div key={s} className="follow-saved"><Check size={16} /> {s}</div>)}
      {q && (
        <>
          <div className="row">
            <span className={`follow-ic ${q}`}>{q === 'food' ? <Utensils size={20} /> : <Pill size={20} />}</span>
            <h3 className="grow" style={{ margin: 0 }}>{(q === 'food' ? W.askFood : W.askMed)[lang]}</h3>
          </div>
          {canListen() && <MicStatus state={state} heard={heard} hint={(q === 'food' ? W.sayMealHint : W.askMedHint)[lang]} lang={lang} onTap={() => setAgain((x) => x + 1)} />}
          {q === 'food' ? (
            <form className="typer" style={{ marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (typed.trim() && answer([typed.trim()])) setTyped(''); }}>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={W.sayMealHint[lang]} aria-label={W.askFood[lang]} />
              <button aria-label="Save"><ArrowUp size={20} /></button>
            </form>
          ) : (
            <div className="care-actions">
              <button className="care-btn" onClick={() => saveMed(true, '')}><Check size={17} /> {W.medYes[lang]}</button>
              <button className="care-btn" onClick={() => saveMed(false, '')}>{W.medNo[lang]}</button>
            </div>
          )}
          <button className="btn quiet" onClick={() => done()}>{W.skip[lang]}</button>
        </>
      )}
    </section>
  );
}
