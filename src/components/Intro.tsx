// "Hi, I'm Nadi": said as the app opens. Where the browser blocks sound until the first touch (most phones), the
// whole screen is the button: one tap and Nadi speaks.

import { useEffect, useState } from 'react';
import { HeartPulse, Volume2 } from 'lucide-react';
import { canAutoplay, speak, stopSpeaking, unlockAudio } from '../app/speech';
import { fixed } from '../lib/speech';
import type { Lang } from '../lib/types';
import { W } from '../lib/words';

const KEY = 'nadi.met';
const met = () => { try { return sessionStorage.getItem(KEY) === '1'; } catch { return false; } };

export function Intro({ lang, returning }: { lang: Lang; returning: boolean }) {
  const [phase, setPhase] = useState<'checking' | 'tap' | 'speaking' | 'done'>(() => (met() ? 'done' : 'checking'));
  const line = (returning ? W.introBack : W.introNew)[lang];

  const close = () => {
    try { sessionStorage.setItem(KEY, '1'); } catch { /* private window */ }
    setPhase('done');
  };
  const talk = async () => {
    setPhase('speaking');
    await speak(fixed(line), lang);
    close();
  };

  useEffect(() => {
    if (phase !== 'checking') return;
    let alive = true;
    canAutoplay().then((ok) => { if (alive) { if (ok) talk(); else setPhase('tap'); } });
    return () => { alive = false; };
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  if (phase === 'done') return null;
  return (
    <div className="intro" role="dialog" aria-modal="true" aria-label={W.introTitle[lang]}
      onClick={() => { if (phase === 'tap') { unlockAudio(); talk(); } }}>
      <div className={`intro-mark ${phase === 'speaking' ? 'talking' : ''}`}><HeartPulse size={56} strokeWidth={1.6} /></div>
      <h1>{W.introTitle[lang]}</h1>
      <p lang={lang}>{line}</p>
      {phase === 'tap' && <button className="btn primary intro-btn"><Volume2 size={20} /> {W.tapHear[lang]}</button>}
      {phase !== 'checking' && (
        <button className="btn quiet" onClick={(e) => { e.stopPropagation(); stopSpeaking(); close(); }}>{W.skipIntro[lang]}</button>
      )}
    </div>
  );
}
