// The main screen: one big button. Tap, say what you'd tell your family ("sugar 140", "two theplas and
// tea"), hear it back. Below: today, what raises your sugar, the week, the diary, and the family link.

import { useEffect, useRef, useState } from 'react';
import { Badge, describe, EntryList, Insight, Today, Week } from '../components/bits';
import { GuideSheet } from '../components/GuideSheet';
import { diary, randomId, useDiary } from '../app/store';
import { canListen, listen, recordForServer, speak, stopSpeaking, type Listening } from '../app/speech';
import { fill, UI } from '../lib/i18n';
import { insightLine } from '../lib/reply';
import { understand, type Pending, type Turn } from '../lib/understand';
import type { Guide, Home } from '../lib/types';
import { Setup } from './Setup';

type Phase = 'idle' | 'listening' | 'speaking';

export function Diary({ home }: { home: Home }) {
  const s = useDiary();
  const lang = home.lang;
  const [phase, setPhase] = useState<Phase>('idle');
  const [partial, setPartial] = useState('');
  const [turn, setTurn] = useState<Turn | null>(null);
  const [sheet, setSheet] = useState<{ guide: Guide; what: string } | null>(null);
  const [problem, setProblem] = useState('');
  const [typing, setTyping] = useState(!canListen());
  const [typed, setTyped] = useState('');
  const [settings, setSettings] = useState(false);
  const [sarvam, setSarvam] = useState(false);
  const pending = useRef<Pending | undefined>(undefined);
  const listening = useRef<Listening | null>(null);

  useEffect(() => {
    fetch('/api/config').then((r) => r.json()).then((c) => setSarvam(!!c.stt?.sarvam)).catch(() => {});
  }, []);

  async function handle(guesses: string[]) {
    const history = diary.get().entries;
    const t = understand(guesses, lang, history, { pending: pending.current, familyName: home.familyName, makeId: () => randomId('e_', 22) });
    pending.current = t.pending;
    if (t.undo) diary.removeLast();
    if (t.entries.length) diary.add(t.entries);
    setTurn(t);
    setPartial('');
    if (t.reply.guide) {
      const what = t.entries.filter((e) => e.guide).map((e) => describe(e, lang).main).join(', ');
      setSheet({ guide: t.reply.guide, what });
    }
    setPhase('speaking');
    await speak(t.reply.text, lang);
    setPhase('idle');
    if (t.pending && canListen()) start();  // the answer, hands-free
  }

  async function start() {
    stopSpeaking();
    setProblem('');
    if (phase === 'listening') { listening.current?.stop(); return; }
    if (!canListen()) {
      if (!sarvam) { setTyping(true); setProblem(UI.noMic[lang]); return; }
      try {
        setPhase('listening');
        const guesses = await recordForServer(lang);
        if (guesses.length) await handle(guesses); else setPhase('idle');
      } catch { setPhase('idle'); setProblem(UI.noMic[lang]); }
      return;
    }
    setPhase('listening');
    setPartial('');
    const l = listen(lang, setPartial);
    listening.current = l;
    try {
      const guesses = await l.done;
      if (guesses.length) await handle(guesses);
      else setPhase('idle');
    } catch (err) {
      setPhase('idle');
      setProblem(err === 'blocked' ? UI.micBlocked[lang] : UI.noMic[lang]);
      if (err !== 'blocked') setTyping(true);
    }
  }

  if (settings) return <Setup existing={home} onDone={() => setSettings(false)} />;

  const familyUrl = `${location.origin}/f/${home.code}`;
  const share = `https://wa.me/${home.familyPhone ?? ''}?text=${encodeURIComponent(fill(UI.familyMsg[lang], { url: familyUrl }))}`;
  const unsent = s.outbox.length > 0 && !diary.isOnline();
  const turnIds = new Set(turn?.entries.map((e) => e.id));
  const turnStill = s.entries.filter((e) => turnIds.has(e.id));

  return (
    <main className="mx-auto flex max-w-md flex-col gap-5 px-4 pt-5 pb-10">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <img src="/icon.svg" alt="" className="h-10 w-10" />
          <div>
            <div className="text-xl font-extrabold text-brand">{UI.app[lang]}</div>
            <div className="text-muted">{fill(UI.hello[lang], { name: home.name })}</div>
          </div>
        </div>
        <button onClick={() => setSettings(true)} className="rounded-full bg-white px-3 py-2 ring-1 ring-stone-200" aria-label={UI.settings[lang]}>⚙️</button>
      </header>

      {s.sample && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-100 px-3 py-2 text-sm text-amber-900">
          <span>{UI.sampleOn[lang]}</span>
          <button onClick={() => diary.clearSample()} className="shrink-0 font-bold underline">{UI.clearSample[lang]}</button>
        </div>
      )}

      {/* the button */}
      <section className="flex flex-col items-center gap-3 pt-2">
        <button onClick={start} aria-label={UI.tap[lang]}
          className={`relative grid h-40 w-40 place-items-center rounded-full text-white shadow-xl transition active:scale-95 ${phase === 'listening' ? 'pulse-ring bg-urgent text-urgent' : 'bg-brand'}`}>
          <span className="relative z-10 grid h-40 w-40 place-items-center rounded-full text-6xl text-white" style={{ background: 'inherit' }}>
            {phase === 'listening' ? '●' : phase === 'speaking' ? '🔊' : '🎙️'}
          </span>
        </button>
        <div className="min-h-8 text-center text-2xl font-bold" aria-live="polite">
          {phase === 'listening' ? (partial || UI.listening[lang]) : phase === 'speaking' ? '' : UI.tap[lang]}
        </div>
        {problem && <div className="rounded-xl bg-amber-100 px-3 py-2 text-center text-amber-900">{problem}</div>}
      </section>

      {/* what was heard and said */}
      {turn && (
        <section className="rounded-2xl bg-white p-4 shadow-md ring-2 ring-brand/30" aria-live="polite">
          {turn.text && <div className="mb-2 text-muted">🗣️ “{turn.text}”</div>}
          {turnStill.map((e) => {
            const d = describe(e, lang);
            return (
              <div key={e.id} className="mb-2 flex items-center gap-3">
                <span className="text-3xl">{d.icon}</span>
                <div className="flex-1"><div className="text-xl font-bold">{d.main}</div>{d.sub && <div className="text-sm text-muted">{d.sub}</div>}</div>
                {e.data.kind !== 'meal' && e.data.kind !== 'med' && <Badge level={e.level} lang={lang} />}
              </div>
            );
          })}
          <p className="text-lg">{turn.reply.text}</p>
          <div className="mt-3 flex gap-2">
            <button onClick={() => speak(turn.reply.text, lang)} className="rounded-full bg-brand/10 px-4 py-2 font-semibold text-brand">🔊</button>
            {turnStill.length > 0 && (
              <button onClick={() => { turnStill.forEach((e) => diary.remove(e.id)); setTurn(null); }}
                className="rounded-full bg-stone-100 px-4 py-2 font-semibold text-muted">↩ {UI.undo[lang]}</button>
            )}
          </div>
        </section>
      )}

      {/* try it without a microphone */}
      <section>
        <div className="mb-2 text-sm font-semibold text-muted">{UI.tryThese[lang]}</div>
        <div className="flex flex-wrap gap-2">
          {UI.examples[lang].map((ex) => (
            <button key={ex} onClick={() => handle([ex])} className="rounded-full bg-white px-4 py-2 ring-1 ring-stone-300">“{ex}”</button>
          ))}
        </div>
        {typing ? (
          <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (typed.trim()) { handle([typed.trim()]); setTyped(''); } }}>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={UI.typeHere[lang]}
              className="min-w-0 flex-1 rounded-xl border-2 border-stone-300 bg-white px-3 py-2 text-lg focus:border-brand focus:outline-none" />
            <button className="rounded-xl bg-brand px-4 font-bold text-white">{UI.send[lang]}</button>
          </form>
        ) : (
          <button onClick={() => setTyping(true)} className="mt-3 text-sm text-muted underline">⌨️ {UI.typeInstead[lang]}</button>
        )}
      </section>

      {unsent && <div className="rounded-xl bg-stone-200 px-3 py-2 text-sm">📶 {UI.offline[lang]}</div>}

      <Today entries={s.entries} lang={lang} />
      <Insight entries={s.entries} lang={lang} onSpeak={() => speak(insightLine(s.entries, lang) ?? '', lang)} />
      <Week entries={s.entries} lang={lang} />

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-stone-200">
        <h2 className="mb-2 text-lg font-bold">👨‍👩‍👦 {UI.family[lang]}{home.familyName ? `: ${home.familyName}` : ''}</h2>
        <a href={share} target="_blank" rel="noreferrer" className="block rounded-xl bg-[#25D366] py-3 text-center text-lg font-bold text-white">💬 {UI.shareFamily[lang]}</a>
        <a href={`/f/${home.code}`} target="_blank" rel="noreferrer" className="mt-2 block break-all text-center text-sm text-brand underline">{familyUrl}</a>
      </section>

      <EntryList entries={s.entries} lang={lang} onRemove={(id) => diary.remove(id)} />

      <footer className="space-y-1 text-center text-sm text-muted">
        <p>{UI.disclaimer[lang]}</p>
        {!sarvam && <p>{UI.sttServer[lang]}: {UI.keyNotSet[lang]}</p>}
      </footer>

      {sheet && (
        <GuideSheet guide={sheet.guide} lang={lang} home={home} what={sheet.what} familySees={!!home.familyName}
          onClose={() => { stopSpeaking(); setSheet(null); }} />
      )}
    </main>
  );
}
