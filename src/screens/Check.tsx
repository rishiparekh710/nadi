// A guided check, by voice: each step is shown (in 3D for the finger-prick) and read aloud; "next", "repeat" or
// "back" in Gujarati, Hindi or English moves through it, or a tap. The last step listens for the number on the
// meter; then the result, what it means, and what to do next.

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUp, Armchair, BicepsFlexed, CirclePlay, HeartPulse, RotateCcw, Volume2, X } from 'lucide-react';
import { AdviceCard, Aura, Gauge, LevelPill, Scene } from '../components/ui';
import { diary } from '../app/store';
import { canListen, listen, speak, stopSpeaking, type Listening } from '../app/speech';
import { takeTurn } from '../app/talk';
import { advise, type AdviceAction } from '../lib/advice';
import { command, GUIDE_UI, STEPS, type CheckKind } from '../lib/checks';
import { fill, UI } from '../lib/i18n';
import { tokens } from '../lib/parse';
import { fixed } from '../lib/speech';
import { SAY } from '../lib/i18n';
import type { Turn } from '../lib/understand';
import type { Home } from '../lib/types';
import { W } from '../lib/words';
import { FollowUp } from '../components/FollowUp';
import { MicStatus } from '../components/MicStatus';
import { CareCard } from '../components/Care';
import { careFor } from '../lib/care';

const STEP_ICON = { rest: Armchair, cuff: BicepsFlexed, arm: HeartPulse, start: CirclePlay };

export function Check({ kind, home, onDone, onAction }: { kind: CheckKind; home: Home; onDone: () => void; onAction: (a: AdviceAction) => void }) {
  const lang = home.lang;
  const steps = STEPS[kind];
  const [si, setSi] = useState(0);
  const [started, setStarted] = useState(false);
  const [voice, setVoice] = useState(canListen());
  const [talking, setTalking] = useState(false);
  const [hearing, setHearing] = useState(false);
  const [ready, setReady] = useState(false);
  const [heard, setHeard] = useState('');
  const [again, setAgain] = useState(0);
  const [turn, setTurn] = useState<Turn | null>(null);
  const [spoken, setSpoken] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const gen = useRef(0);
  const rec = useRef<Listening | null>(null);
  const step = steps[si];
  const last = si === steps.length - 1;

  const go = (d: number) => { setHeard(''); setSi((i) => Math.max(0, Math.min(steps.length - 1, i + d))); };

  async function reading(guesses: string[]): Promise<boolean> {
    const t = await takeTurn(guesses, home, { ask: kind === 'sugar' ? 'sugar_value' : 'bp_value' }, (x) => { if (x.entries.some((e) => e.data.kind === kind)) setTurn(x); });
    if (!t.entries.some((e) => e.data.kind === kind)) return false;
    // the check ends with what to do next, spoken (not over an emergency guide, which has its own steps)
    if (!t.reply.guide) {
      const first = advise(diary.get().entries, lang).find((a) => a.kind !== 'check_fasting' && a.kind !== 'check_after');
      if (first) await speak([...fixed(SAY.next_is[lang]), ...first.speech], lang);
    }
    setSpoken(true);
    return true;
  }

  async function hearNumber(alive: () => boolean) {
    for (let tries = 0; tries < 3 && alive(); tries++) {
      setHearing(true);
      setReady(false);
      const l = listen(lang, setHeard, () => alive() && setReady(true));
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
      await speak([...fixed(step.title[lang]), ...fixed(step.body[lang])], lang);
      setTalking(false);
      if (!alive() || !voice) return;
      if (step.listen) { await hearNumber(alive); return; }
      for (let quiet = 0; quiet < 8 && alive(); quiet++) {
        setHearing(true);
        setReady(false);
        const l = listen(lang, setHeard, () => alive() && setReady(true));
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
  }, [si, started, voice, again]);  // eslint-disable-line react-hooks/exhaustive-deps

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

  // ---------- the result, and what to do next ----------
  if (turn && result) {
    const d = result.data;
    const next = advise(diary.get().entries, lang).filter((a) => a.kind !== 'check_fasting' && !(a.kind === 'check_after' && kind === 'sugar')).slice(0, 3);
    const bad = result.level === 'urgent' || result.level === 'low';
    return (
      <>
        <Aura alert={bad} />
        <main className="page full">
          <div className="guide-top enter">
            <span className="eyebrow" style={{ margin: 0 }}>{kind === 'sugar' ? UI.sugar[lang] : UI.bp[lang]}</span>
            <button className="iconbtn" onClick={onDone} aria-label={GUIDE_UI.home[lang]}><X size={20} /></button>
          </div>
          <section className="glass card enter enter-2" style={{ textAlign: 'center' }}>
            {d.kind === 'sugar'
              ? <Gauge lang={lang} value={d.value} level={result.level} big />
              : <>
                <div className="stepicon" style={{ height: 'auto', margin: '6px 0 10px' }}><span className="disc" style={{ width: 84, height: 84 }}><HeartPulse size={36} strokeWidth={1.4} /></span></div>
                <div className={`bignum ${result.level !== 'good' ? `c-${result.level}` : ''}`}>{d.kind === 'bp' ? `${d.sys}/${d.dia}` : ''}</div>
                <div className="faint" style={{ fontSize: 13, fontWeight: 600, letterSpacing: '.06em', margin: '6px 0 8px' }}>mmHg{d.kind === 'bp' && d.pulse ? ` · ${UI.pulse[lang]} ${d.pulse}` : ''}</div>
                <LevelPill level={result.level} lang={lang} />
              </>}
            <p className={`verdict ${result.level}`} style={{ textAlign: 'left' }}>{turn.reply.text}</p>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="iconbtn" onClick={() => speak(turn.reply.speech, lang)} aria-label="Speak"><Volume2 size={19} /></button>
              <button className="btn ghost grow" style={{ minHeight: 48 }} onClick={() => { setTurn(null); setSpoken(false); setSi(0); setStarted(false); }}><RotateCcw size={17} /> {GUIDE_UI.again[lang]}</button>
            </div>
          </section>
          {!bad && <FollowUp reading={result} lang={lang} auto={spoken} />}
          <CareCard level={careFor(diary.get().entries)} lang={lang} />
          {next.length > 0 && <div className="section-h enter enter-3"><h3>{W.next[lang]}</h3></div>}
          <div className="stack">{next.map((a, k) => <AdviceCard key={a.kind} a={a} lang={lang} i={k + 3} onAction={onAction} />)}</div>
          <button className="btn primary enter enter-5" style={{ marginTop: 'auto' }} onClick={onDone}>{W.done[lang]}</button>
        </main>
      </>
    );
  }

  const Icon = step.icon ? STEP_ICON[step.icon] : null;
  return (
    <>
      <Aura />
      <main className="page full">
        <div className="guide-top">
          <button className="iconbtn" onClick={onDone} aria-label={GUIDE_UI.home[lang]}><X size={20} /></button>
          <div className="steps">{steps.map((_, i) => <i key={i} className={i < si ? 'done' : i === si ? 'cur' : ''} />)}</div>
          {canListen()
            ? <button className={`listen-chip ${voice && hearing ? 'on' : ''}`} onClick={() => setVoice((v) => !v)}><span className="dot" />{voice ? GUIDE_UI.voiceOn[lang] : GUIDE_UI.voiceOff[lang]}</button>
            : <span />}
        </div>
        <section className="glass guide" key={si}>
          {step.scene ? <Scene name={step.scene} lang={lang} /> : Icon && <div className="stepicon"><span className="disc"><Icon size={64} strokeWidth={1.1} /></span></div>}
          <p className="eyebrow">{fill(GUIDE_UI.step[lang], { n: si + 1, of: steps.length })}<span className={`talk ${talking ? 'on' : ''}`} aria-hidden><i /><i /><i /><i /></span></p>
          <h2 className="enter">{step.title[lang]}</h2>
          <p className="body enter enter-2">{step.body[lang]}</p>

          {left !== null && (
            <div className="timer">
              <svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" className="track" /><circle cx="60" cy="60" r="52" className="arc" style={{ strokeDashoffset: 326.7 * (1 - left / (step.timer ?? 1)) }} /></svg>
              <b>{left > 0 ? mm(left) : GUIDE_UI.done[lang]}</b>
              {left > 0 && <button className="chip" onClick={() => setLeft(0)}>{GUIDE_UI.skip[lang]}</button>}
            </div>
          )}

          {started && (voice || last) && canListen() && (
            <MicStatus lang={lang} heard={heard} hint={last ? undefined : GUIDE_UI.sayNext[lang]}
              state={talking ? 'speaking' : hearing ? (ready ? 'listening' : 'starting') : 'idle'}
              onTap={last ? tapToSpeak : () => setAgain((x) => x + 1)} />
          )}

          {last && started ? (
            <>
              <form className="typer" style={{ marginTop: 10 }} onSubmit={async (e) => { e.preventDefault(); if (typed.trim()) { const ok = await reading([typed.trim()]); if (ok) setTyped(''); } }}>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" placeholder={kind === 'sugar' ? '140' : '130 / 80'} aria-label={GUIDE_UI.orType[lang]} />
                <button aria-label={UI.send[lang]}><ArrowUp size={20} /></button>
              </form>
            </>
          ) : (
            <div className="row" style={{ marginTop: 16 }}>
              {started && <button className="iconbtn lg" onClick={() => go(-1)} aria-label="Back"><ArrowLeft size={20} /></button>}
              {started && <button className="iconbtn lg" onClick={() => setAgain((x) => x + 1)} aria-label="Repeat"><RotateCcw size={19} /></button>}
              <button className="btn primary grow" onClick={() => (started ? go(1) : setStarted(true))}>
                {started ? GUIDE_UI.next[lang] : GUIDE_UI.start[lang]} <ArrowRight size={18} />
              </button>
            </div>
          )}
        </section>
      </main>
    </>
  );
}
