// When to talk, impossible to miss: amber "wait" while Nadi speaks or the mic is warming up, then a solid green
// "Speak now" with moving bars and a glowing screen edge, shown only once the microphone is really recording.

import { Hourglass, Mic, Volume2 } from 'lucide-react';
import type { Lang } from '../lib/types';
import { W } from '../lib/words';

export type MicState = 'idle' | 'speaking' | 'starting' | 'listening';

export function MicStatus({ state, heard, hint, lang, onTap }: { state: MicState; heard?: string; hint?: string; lang: Lang; onTap: () => void }) {
  const title = state === 'listening' ? W.speakNow[lang] : state === 'starting' ? W.micWait[lang] : state === 'speaking' ? W.nadiSpeaking[lang] : W.tapToAnswer[lang];
  const sub = state === 'listening' ? (heard || hint) : state === 'idle' ? hint : W.thenSpeak[lang];
  const Icon = state === 'speaking' ? Volume2 : state === 'starting' ? Hourglass : Mic;
  return (
    <>
      <button type="button" className={`micstatus m-${state}`} onClick={onTap} aria-live="assertive">
        <span className="ic"><Icon size={26} strokeWidth={2} /></span>
        <span className="grow"><b>{title}</b>{sub && <small>{sub}</small>}</span>
        {state === 'listening' && <span className="bars" aria-hidden><i /><i /><i /><i /><i /></span>}
      </button>
      {state === 'listening' && <div className="micglow" aria-hidden />}
    </>
  );
}
