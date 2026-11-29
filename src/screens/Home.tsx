// Home: the drop says hello; two big guided checks (sugar, BP); and "say anything" for meals, medicine, readings
// and questions. Below: today, what raises your sugar, the week, the family link and the diary.

import { useRef, useState } from 'react';
import { EntryLine, EntryList, Insight, Scene, Sky, Today, Week } from '../components/bits';
import { diary, useDiary } from '../app/store';
import { canListen, listen, recordForServer, speak, stopSpeaking, type Listening } from '../app/speech';
import { takeTurn } from '../app/talk';
import { GUIDE_UI, type CheckKind } from '../lib/checks';
import { fill, UI } from '../lib/i18n';
import { insightLine } from '../lib/reply';
import type { Pending, Turn } from '../lib/understand';
import type { Home as HomeT } from '../lib/types';

export function Home({ home, sarvam, onCheck, onSettings }: {
  home: HomeT; sarvam: boolean; onCheck: (k: CheckKind) => void; onSettings: () => void;
}) {
  const s = useDiary();
  const lang = home.lang;
  const [phase, setPhase] = useState<'idle' | 'listening' | 'speaking'>('idle');
  const [partial, setPartial] = useState('');
  const [turn, setTurn] = useState<Turn | null>(null);
  const [problem, setProblem] = useState('');
  const [typing, setTyping] = useState(!canListen());
  const [typed, setTyped] = useState('');
  const pending = useRef<Pending | undefined>(undefined);
  const listening = useRef<Listening | null>(null);

  async function handle(guesses: string[]) {
    setPhase('speaking');
    setPartial('');
    const t = await takeTurn(guesses, home, pending.current, setTurn);
    pending.current = t.pending;
    setPhase('idle');
    if (t.pending && canListen()) start();  // the answer to its question, hands-free
  }

  async function start() {
    stopSpeaking();
    setProblem('');
    if (phase === 'listening') { listening.current?.stop(); return; }
    if (!canListen()) {
      if (!sarvam) { setTyping(true); setProblem(UI.noMic[lang]); return; }
      try { setPhase('listening'); const g = await recordForServer(lang); if (g.length) await handle(g); else setPhase('idle'); }
      catch { setPhase('idle'); setProblem(UI.noMic[lang]); }
      return;
    }
    setPhase('listening');
    const l = listen(lang, setPartial);
    listening.current = l;
    try {
      const g = await l.done;
      if (g.length) await handle(g); else setPhase('idle');
    } catch (err) {
      setPhase('idle');
      setProblem(err === 'blocked' ? UI.micBlocked[lang] : UI.noMic[lang]);
      if (err !== 'blocked') setTyping(true);
    }
  }

  const familyUrl = `${location.origin}/f/${home.code}`;
  const share = `https://wa.me/${home.familyPhone ?? ''}?text=${encodeURIComponent(fill(UI.familyMsg[lang], { url: familyUrl }))}`;
  const unsent = s.outbox.length > 0 && !diary.isOnline();
  const turnIds = new Set(turn?.entries.map((e) => e.id));
  const turnStill = s.entries.filter((e) => turnIds.has(e.id));

  return (
    <>
      <Sky />
      <main className="app">
        <header className="top">
          <div className="brand"><img src="/icon.svg" alt="" /><div><b>{UI.app[lang]}</b><span>{fill(UI.hello[lang], { name: home.name })}</span></div></div>
          <button className="icon" onClick={onSettings} aria-label={UI.settings[lang]}>⚙️</button>
        </header>

        {s.sample && <div className="notice"><span>{UI.sampleOn[lang]}</span><button className="link" onClick={() => diary.clearSample()}>{UI.clearSample[lang]}</button></div>}

        <section className="sheet hero">
          <Scene name="hello" lang={lang} />
          <div className="checks">
            <button className="check" onClick={() => onCheck('sugar')}><i>🩸</i><b>{GUIDE_UI.checkSugar[lang]}</b><small>{GUIDE_UI.guided[lang]}</small></button>
            <button className="check bp" onClick={() => onCheck('bp')}><i>❤️</i><b>{GUIDE_UI.checkBp[lang]}</b><small>{GUIDE_UI.guided[lang]}</small></button>
          </div>
          <button className={`say ${phase === 'listening' ? 'on' : ''}`} onClick={start} style={{ marginTop: 12 }}>
            <span className="mic" aria-hidden>{phase === 'speaking' ? '🔊' : '🎙️'}</span>
            <span><b>{phase === 'listening' ? (partial || UI.listening[lang]) : GUIDE_UI.sayAnything[lang]}</b><small>{GUIDE_UI.sayAnythingSub[lang]}</small></span>
          </button>
          {problem && <p className="verdict watch">{problem}</p>}
          <div className="examples">
            {UI.examples[lang].map((ex) => <button key={ex} onClick={() => handle([ex])}>“{ex}”</button>)}
          </div>
          {typing ? (
            <form className="typer" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { handle([typed.trim()]); setTyped(''); } }}>
              <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={UI.typeHere[lang]} aria-label={UI.typeInstead[lang]} />
              <button>{UI.send[lang]}</button>
            </form>
          ) : <button className="link" style={{ marginTop: 10 }} onClick={() => setTyping(true)}>⌨️ {UI.typeInstead[lang]}</button>}
        </section>

        {turn && (
          <section className="card turn" aria-live="polite">
            {turn.text && <div className="heard">🗣️ “{turn.text}”</div>}
            {turnStill.map((e) => <EntryLine key={e.id} e={e} lang={lang} />)}
            <p style={{ fontSize: 19 }}>{turn.reply.text}</p>
            <div className="row">
              <button className="speak" onClick={() => speak(turn.reply.text, lang)}>🔊</button>
              {turnStill.length > 0 && <button className="speak" onClick={() => { turnStill.forEach((e) => diary.remove(e.id)); setTurn(null); }}>↩ {UI.undo[lang]}</button>}
            </div>
          </section>
        )}

        {unsent && <div className="notice">📶 {UI.offline[lang]}</div>}
        <Today entries={s.entries} lang={lang} />
        <Insight entries={s.entries} lang={lang} onSpeak={() => speak(insightLine(s.entries, lang) ?? UI.insightEmpty[lang], lang)} />
        <Week entries={s.entries} lang={lang} />

        <section className="card">
          <h3>👨‍👩‍👦 {UI.family[lang]}{home.familyName ? `: ${home.familyName}` : ''}</h3>
          <a className="btn wa" href={share} target="_blank" rel="noreferrer">💬 {UI.shareFamily[lang]}</a>
          <p className="fine" style={{ textAlign: 'center', wordBreak: 'break-all' }}><a href={`/f/${home.code}`} target="_blank" rel="noreferrer">{familyUrl}</a></p>
        </section>

        <EntryList entries={s.entries} lang={lang} onRemove={(id) => diary.remove(id)} />
        <footer className="foot">
          <p>{UI.disclaimer[lang]}</p>
          {!sarvam && <p>{UI.sttServer[lang]}: {UI.keyNotSet[lang]}</p>}
        </footer>
      </main>
    </>
  );
}
