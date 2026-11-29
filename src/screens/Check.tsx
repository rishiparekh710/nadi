// A guided check, by voice: each step is shown in 3D and read aloud; "next", "repeat" or "back" in Gujarati, Hindi
// or English moves through it (or tap). The last step listens for the number on the meter, judges it, says it back,
// saves it, and alerts the family if it's dangerous.

import { useEffect, useRef, useState } from 'react';
import { Badge, EntryLine, Scene, Sky } from '../components/bits';
import { canListen, listen, speak, stopSpeaking, type Listening } from '../app/speech';
import { takeTurn } from '../app/talk';
import { command, GUIDE_UI, STEPS, type CheckKind } from '../lib/checks';
import { fill, UI } from '../lib/i18n';
import { tokens } from '../lib/parse';
import type { Turn } from '../lib/understand';
import type { Home } from '../lib/types';

export function Check({ kind, home, onDone }: { kind: CheckKind; home: Home; onDone: () => void }) {
  const lang = home.lang;
  const steps = STEPS[kind];
  const [si, setSi] = useState(0);
  const [started, setStarted] = useState(false);
  const [voice, setVoice] = useState(canListen());
  const [talking, setTalking] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [heard, setHeard] = useState('');
  const [again, setAgain] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const gen = useRef(0);
  const rec = useRef<Listening | null>(null);
  const step = steps[si];
  const last = si === steps.length - 1;

  const go = (d: number) => { setHeard(''); setSi((i) => Math.max(0, Math.min(steps.length - 1, i + d))); };

  /** The reading: understand it, save it, say it back. Returns true once something was saved. */
  async function reading(guesses: string[]): Promise<boolean> {
    const t = await takeTurn(guesses, home, { ask: kind === 'sugar' ? 'sugar_value' : 'bp_value' });
    if (t.entries.some((e) => e.data.kind === kind)) { setTurn(t); return true; }
    return false;
  }

  async function hearNumber(alive: () => boolean) {
    for (let tries = 0; tries < 3 && alive(); tries++) {
      setHearing(true);
      const l = listen(lang, setHeard);
      rec.current = l;
      let said: string[] = [];
      try { said = await l.done; } catch { setHearing(false); setVoice(false); return; }
      setHearing(false);
      if (!alive()) return;
      if (said.length && (await reading(said))) return;
    }
  }

  // each step, once started: say it, then listen for "next" (or, on the last step, for the number)
  useEffect(() => {
    if (!started || turn) return;
    const my = ++gen.current;
    const alive = () => gen.current === my;
    (async () => {
      setTalking(true);
      await speak(`${step.title[lang]}. ${step.body[lang]}`, lang);
      setTalking(false);
      if (!alive() || !voice) return;
      if (step.listen) { await hearNumber(alive); return; }
      for (let quiet = 0; quiet < 8 && alive(); quiet++) {
        setHearing(true);
        const l = listen(lang, setHeard);
        rec.current = l;
        let said: string[] = [];
        try { said = await l.done; } catch { setHearing(false); setVoice(false); return; }
        setHearing(false);
        if (!alive()) return;
        const c = said.map((s) => command(tokens(s))).find(Boolean);
        if (c === 'next') return go(1);
        if (c === 'back') return go(-1);
        if (c === 'repeat') return setAgain((x) => x + 1);
      }
    })();
    return () => { gen.current++; rec.current?.stop(); stopSpeaking(); setTalking(false); setHearing(false); };
  }, [si, started, voice, again, turn]);  // eslint-disable-line react-hooks/exhaustive-deps

  // the countdown ring
  useEffect(() => {
    if (!started || !step.timer) { setLeft(null); return; }
    setLeft(step.timer);
    const id = setInterval(() => setLeft((x) => (x && x > 0 ? x - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [si, started, step.timer]);

  async function tapToSpeak() {
    gen.current++;
    rec.current?.stop();
    stopSpeaking();
    const my = gen.current;
    await hearNumber(() => gen.current === my);
  }

  const mm = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s));
  const result = turn?.entries.find((e) => e.data.kind === kind);

  if (turn && result) {
    const d = result.data;
    return (
      <>
        <Sky alarm={result.level === 'urgent' || result.level === 'low'} />
        <main className="app bottom">
          <section className="sheet guide">
            <p className="eyebrow">{kind === 'sugar' ? UI.sugar[lang] : UI.bp[lang]}</p>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <div className={`big tx-${result.level}`}>{d.kind === 'sugar' ? d.value : d.kind === 'bp' ? `${d.sys}/${d.dia}` : ''}</div>
              <Badge level={result.level} lang={lang} />
            </div>
            {turn.entries.filter((e) => e !== result).map((e) => <EntryLine key={e.id} e={e} lang={lang} />)}
            <p className={`verdict ${result.level}`}>{turn.reply.text}</p>
            <div className="row" style={{ marginTop: 6 }}>
              <button className="icon" onClick={() => speak(turn.reply.text, lang)} aria-label="Speak">🔊</button>
              <button className="btn primary grow" style={{ marginTop: 0 }} onClick={onDone}>{GUIDE_UI.home[lang]}</button>
            </div>
            <button className="btn" onClick={() => { setTurn(null); setSi(0); setStarted(false); }}>{GUIDE_UI.again[lang]}</button>
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <Sky />
      <main className="app">
        <div className="guide-top">
          <button className="icon" onClick={onDone} aria-label={GUIDE_UI.home[lang]}>✕</button>
          <div className="dots">{steps.map((_, i) => <i key={i} className={i < si ? 'done' : i === si ? 'cur' : ''} />)}</div>
          {canListen()
            ? <button className="chip" aria-pressed={voice && hearing} onClick={() => setVoice((v) => !v)}><span className="dot" />{voice ? GUIDE_UI.voiceOn[lang] : GUIDE_UI.voiceOff[lang]}</button>
            : <span />}
        </div>
        <section className="sheet guide">
          {step.scene ? <Scene name={step.scene} lang={lang} /> : <div className="bigemoji" aria-hidden>{step.emoji}</div>}
          <p className="eyebrow">{fill(GUIDE_UI.step[lang], { n: si + 1, of: steps.length })}<span className={`talk ${talking ? 'on' : ''}`} aria-hidden><i /><i /><i /><i /></span></p>
          <h2>{step.title[lang]}</h2>
          <p className="body">{step.body[lang]}</p>

          {left !== null && (
            <div className="timer">
              <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" className="track" /><circle cx="60" cy="60" r="52" className="arc" style={{ strokeDashoffset: 326.7 * (1 - left / (step.timer ?? 1)) }} /></svg>
              <b>{left > 0 ? mm(left) : GUIDE_UI.done[lang]}</b>
              {left > 0 && <button className="link" onClick={() => setLeft(0)}>{GUIDE_UI.skip[lang]}</button>}
            </div>
          )}

          {started && (heard || hearing) && <div className="heardnow" aria-live="polite">{heard || (last ? GUIDE_UI.speakNow[lang] : '…')}</div>}
          {started && !last && voice && <p className="voicehint">🎙️ {GUIDE_UI.sayNext[lang]}</p>}

          {last && started ? (
            <>
              <button className={`say ${hearing ? 'on' : ''}`} onClick={tapToSpeak}>
                <span className="mic" aria-hidden>🎙️</span>
                <span><b>{hearing ? GUIDE_UI.speakNow[lang] : GUIDE_UI.tapToSpeak[lang]}</b><small>{GUIDE_UI.orType[lang]} ↓</small></span>
              </button>
              <form className="typer" onSubmit={async (e) => { e.preventDefault(); if (typed.trim()) { const ok = await reading([typed.trim()]); if (ok) setTyped(''); } }}>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" placeholder={kind === 'sugar' ? '140' : '130 / 80'} aria-label={GUIDE_UI.orType[lang]} />
                <button>{UI.send[lang]}</button>
              </form>
            </>
          ) : (
            <div className="row" style={{ marginTop: 14 }}>
              {started && <button className="icon" onClick={() => go(-1)} aria-label="Back">‹</button>}
              {started && <button className="icon" onClick={() => setAgain((x) => x + 1)} aria-label="Repeat">↻</button>}
              <button className="btn primary grow" style={{ marginTop: 0 }} onClick={() => (started ? go(1) : setStarted(true))}>
                {started ? GUIDE_UI.next[lang] : GUIDE_UI.start[lang]}
              </button>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
