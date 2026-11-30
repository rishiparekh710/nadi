// The person's medicines (names only, kept on this phone) and which were taken today. Nadi records; it never
// suggests a medicine or a dose.

import { useState } from 'react';
import { Check, Mic, Pill, Plus, X } from 'lucide-react';
import { canListen, listen, stopSpeaking } from '../app/speech';
import { diary, randomId, useDiary } from '../app/store';
import type { Lang } from '../lib/types';
import { W } from '../lib/words';
import { startOfDay, timeOf } from './ui';

const KEY = 'nadi.meds';
const load = (): string[] => {
  try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x.filter((n) => typeof n === 'string') : []; } catch { return []; }
};

export function Medicines({ lang }: { lang: Lang }) {
  const s = useDiary();
  const [names, setNames] = useState(load);
  const [typed, setTyped] = useState('');
  const [hearing, setHearing] = useState(false);
  const today = s.entries.filter((e) => e.data.kind === 'med' && e.at >= startOfDay());
  const takenAt = (name: string) => today.find((e) => e.data.kind === 'med' && e.data.name === name);

  const keep = (next: string[]) => { setNames(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* private window */ } };
  const add = (raw: string) => {
    const name = raw.trim().replace(/[.।]+$/, '').slice(0, 40);
    if (name && !names.includes(name)) keep([...names, name]);
    setTyped('');
  };
  const take = (name?: string) => diary.add([{ id: randomId('e_', 22), at: Date.now(), heard: '', level: 'good', data: name ? { kind: 'med', name } : { kind: 'med' } }]);
  const say = async () => {
    if (hearing) return;
    stopSpeaking();
    setHearing(true);
    try { add((await listen(lang, () => {}).done)[0] ?? ''); } catch { /* type instead */ }
    setHearing(false);
  };

  return (
    <>
      <div className="section-h"><h3>{W.myMeds[lang]}</h3></div>
      <section className="glass card tight">
        {names.map((n) => {
          const t = takenAt(n);
          return (
            <div key={n} className="med-row">
              <span className="med-ic"><Pill size={18} /></span>
              <span className="grow"><b>{n}</b><small>{t ? `${W.medYes[lang]} · ${timeOf(t.at, lang)}` : W.medNo[lang]}</small></span>
              <button className={`med-take ${t ? 'on' : ''}`} onClick={() => (t ? diary.remove(t.id) : take(n))} aria-pressed={!!t} aria-label={`${W.medYes[lang]}: ${n}`}><Check size={18} /></button>
              <button className="x" onClick={() => keep(names.filter((x) => x !== n))} aria-label={`Remove ${n}`}><X size={15} /></button>
            </div>
          );
        })}
        {!names.length && (
          <>
            <p className="muted" style={{ marginBottom: 8 }}>{today.length ? `${W.medYes[lang]} · ${timeOf(today[today.length - 1].at, lang)}` : W.medsEmpty[lang]}</p>
            {!today.length && <button className="care-btn" style={{ width: '100%', marginBottom: 10 }} onClick={() => take()}><Check size={17} /> {W.medYes[lang]}</button>}
          </>
        )}
        <form className="typer" onSubmit={(e) => { e.preventDefault(); add(typed); }}>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={hearing ? W.speakNow[lang] : W.medName[lang]} aria-label={W.medName[lang]} />
          {canListen() && <button type="button" onClick={say} aria-label="Speak" style={hearing ? { background: '#0E9F6E' } : undefined}><Mic size={19} /></button>}
          <button aria-label="Add"><Plus size={20} /></button>
        </form>
      </section>
    </>
  );
}
