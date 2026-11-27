// One turn of the conversation, from what was heard to what to save and what to say. Pure: the screen does the
// saving, speaking and listening.

import { placeSugar } from './insight';
import { alertsFamily, judge } from './judge';
import { hear, hearAnswer, type Ask, type Heard } from './parse';
import { reply, type Done, type Reply } from './reply';
import type { Entry, Lang, SugarWhen } from './types';

export interface Pending { ask: Ask; when?: SugarWhen }

export interface Turn {
  heard: Heard;
  /** the words we went with (of the recogniser's guesses) */
  text: string;
  entries: Entry[];
  reply: Reply;
  /** ask again: listen for the answer */
  pending?: Pending;
  undo: boolean;
  alert: boolean;
}

/**
 * @param guesses the recogniser's guesses, best first: the first that makes sense wins
 * @param makeId new entry ids
 */
export function understand(guesses: string[], lang: Lang, history: Entry[], opts: {
  pending?: Pending; now?: number; familyName?: string; makeId: () => string;
}): Turn {
  const now = opts.now ?? Date.now();
  const at = new Date(now);
  let heard: Heard | undefined, text = guesses[0] ?? '';
  for (const g of guesses) {
    const h = opts.pending ? hearAnswer(g, lang, opts.pending.ask, opts.pending.when, at) : hear(g, lang, at);
    if (!heard || (heard.intent === 'unknown' && h.intent !== 'unknown') || (!heard.items.length && h.items.length)) { heard = h; text = g; }
    if (h.items.length) break;
  }
  heard ??= hear('', lang, at);

  const done: Done[] = heard.items.map((d) => {
    const data = placeSugar(d, history, now);
    return { data, ...judge(data) };
  });
  const entries: Entry[] = done.map((d, i) => ({
    id: opts.makeId(), at: now + i, heard: text, level: d.level, ...(d.guide ? { guide: d.guide } : {}), data: d.data,
  }));
  const alert = done.some((d) => alertsFamily(d));
  const r = reply(heard, done, lang, history, { familyName: alert ? opts.familyName : undefined, now });
  return {
    heard, text, entries, reply: r, undo: heard.intent === 'undo', alert,
    pending: heard.ask ? { ask: heard.ask, when: heard.when } : undefined,
  };
}
