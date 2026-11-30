// The centre mic: say anything (a reading, a meal, "took my medicine", "how was my week?", "what raises my
// sugar?"). It listens straight away, shows what it heard, answers out loud, and ends with what to do next.

import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Mic, Undo2, Volume2, X } from 'lucide-react';
import { AdviceCard, EntryRow } from '../components/ui';
import { diary } from '../app/store';
import { canListen, listen, recordForServer, speak, stopSpeaking, type Listening } from '../app/speech';
import { takeTurn } from '../app/talk';
import { advise, type AdviceAction } from '../lib/advice';
import { UI } from '../lib/i18n';
import type { Pending, Turn } from '../lib/understand';
import type { Home } from '../lib/types';
import { W } from '../lib/words';
import { MicStatus, type MicState } from '../components/MicStatus';
import { SAY } from '../lib/i18n';
import { fixed } from '../lib/speech';

let greeted = false;

export function VoiceSheet({ home, sarvam, hint, onClose, onAction }: {
  home: Home; sarvam: boolean; hint?: string; onClose: () => void; onAction: (a: AdviceAction) => void;
}) {
  const lang = home.lang;
  const [phase, setPhase] = useState<MicState>('idle');
  const [partial, setPartial] = useState('');
  const [turn, setTurn] = useState<Turn | null>(null);
  const [problem, setProblem] = useState('');
  const [typed, setTyped] = useState('');
  const pending = useRef<Pending | undefined>(undefined);
  const rec = useRef<Listening | null>(null);
  const alive = useRef(true);

  // Nadi speaks first (a short question), then listens; after each answer it listens again, like a conversation
  useEffect(() => {
    alive.current = true;
    (async () => {
      setPhase('speaking');
      const opener = hint ? fixed(W.sayMeal[lang]) : greeted ? fixed(SAY.yes_tell[lang]) : fixed(SAY.greet_ask[lang]);
      greeted = true;
      await speak(opener, lang);
      if (alive.current) start();
    })();
    return () => { alive.current = false; rec.current?.stop(); stopSpeaking(); };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  async function handle(guesses: string[]) {
    rec.current?.stop();
    setPhase('speaking');
    setPartial('');
    const t = await takeTurn(guesses, home, pending.current, setTurn);
    if (!alive.current) return;
    pending.current = t.pending;
    setPhase('idle');
    if (t.heard.intent === 'check_sugar' || t.heard.intent === 'check_bp') {
      onClose();
      onAction(t.heard.intent);
      return;
    }
    if (canListen()) start();  // keep the conversation going; silence ends it
  }

  async function start() {
    stopSpeaking();
    setProblem('');
    if (rec.current && (phase === 'listening' || phase === 'starting')) { rec.current.stop(); return; }
    if (!canListen()) {
      if (!sarvam) { setProblem(UI.noMic[lang]); return; }
      try { setPhase('listening'); const g = await recordForServer(lang); if (g.length) await handle(g); else setPhase('idle'); }
      catch { setPhase('idle'); setProblem(UI.noMic[lang]); }
      return;
    }
    setPhase('starting');
    const l = listen(lang, setPartial, () => alive.current && setPhase('listening'));
    rec.current = l;
    try {
      const g = await l.done;
      if (!alive.current) return;
      if (g.length) await handle(g); else setPhase('idle');
    } catch (err) {
      setPhase('idle');
      setProblem(err === 'blocked' ? UI.micBlocked[lang] : UI.noMic[lang]);
    }
  }

  const saved = turn ? diary.get().entries.filter((e) => turn.entries.some((t) => t.id === e.id)) : [];
  const next = turn && turn.heard.intent !== 'unknown' ? advise(diary.get().entries, lang).slice(0, 2) : [];

  return (
    <div className="scrim" role="dialog" aria-modal="true" aria-label={W.speak[lang]}>
      <div className="voice">
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button className="iconbtn" onClick={onClose} aria-label={W.done[lang]}><X size={20} /></button>
        </div>

        {!turn && (
          <>
            <button className={`orb ${phase === 'starting' ? '' : phase}`} onClick={start} aria-label={W.tapToTalk[lang]}><Mic size={40} strokeWidth={1.5} /></button>
            <MicStatus state={phase} heard={partial} lang={lang} onTap={start} />
            {problem && <p className="hint">{problem}</p>}
            <div className="hint">{hint ?? W.trySaying[lang]}</div>
            <div className="tries">{UI.examples[lang].map((ex) => <button key={ex} className="chip" onClick={() => handle([ex])}>{ex}</button>)}</div>
          </>
        )}

        {turn && (
          <div className="glass card enter" aria-live="polite">
            {turn.text && <p className="eyebrow">“{turn.text}”</p>}
            {saved.length > 0 && <div className="entries" style={{ marginBottom: 10 }}>{saved.map((e) => <EntryRow key={e.id} e={e} lang={lang} />)}</div>}
            <p className="reply">{turn.reply.text}</p>
            <div className="row" style={{ marginTop: 8 }}>
              <button className="chip" onClick={() => speak(turn.reply.speech, lang)}><Volume2 size={16} /></button>
              {saved.length > 0 && <button className="chip" onClick={() => { saved.forEach((e) => diary.remove(e.id)); setTurn(null); }}><Undo2 size={16} /> {W.undo[lang]}</button>}
              <span className="grow" />
              <button className="chip" onClick={() => { setTurn(null); start(); }}><Mic size={16} /> {W.speak[lang]}</button>
            </div>
          </div>
        )}

        {turn && phase !== 'idle' && <MicStatus state={phase} heard={partial} lang={lang} onTap={start} />}

        {next.length > 0 && (
          <>
            <div className="section-h"><h3>{W.next[lang]}</h3></div>
            <div className="stack">{next.map((a, k) => <AdviceCard key={a.kind} a={a} lang={lang} i={k} onAction={(x) => { onClose(); onAction(x); }} />)}</div>
          </>
        )}

        <form className="typer" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { handle([typed.trim()]); setTyped(''); } }}>
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={W.typeInstead[lang]} aria-label={W.typeInstead[lang]} />
          <button aria-label={UI.send[lang]}><ArrowUp size={20} /></button>
        </form>
      </div>
    </div>
  );
}
