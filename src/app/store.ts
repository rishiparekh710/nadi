// The diary on the phone. Everything is saved here first (so it works with no signal) and sent to the server
// when there is one; the server is what the family sees.

import { useSyncExternalStore } from 'react';
import type { Entry, Home } from '../lib/types';

const KEY = 'tabiyat.v1';
const ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** A random id; crypto.getRandomValues works on plain http too (randomUUID doesn't). */
export function randomId(prefix: string, n = 20, letters = ALPHABET): string {
  const bytes = crypto.getRandomValues(new Uint8Array(n));
  return prefix + Array.from(bytes, (b) => letters[b % letters.length]).join('');
}
export const familyCode = () => randomId('', 6, CODE_LETTERS);

interface Saved {
  home?: Home;
  entries: Entry[];
  /** entry ids not yet on the server */
  outbox: string[];
  /** entry ids removed here, not yet removed there */
  removed: string[];
  homeSynced: boolean;
  sample: boolean;
}

const empty: Saved = { entries: [], outbox: [], removed: [], homeSynced: false, sample: false };

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty, ...JSON.parse(raw) } : empty;
  } catch {
    return empty;
  }
}

let state: Saved = load();
let online = true;
const listeners = new Set<() => void>();

function set(next: Partial<Saved>) {
  state = { ...state, ...next };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private window: keep it in memory */ }
  listeners.forEach((l) => l());
  queueSync();
}

export const diary = {
  get: () => state,
  subscribe(l: () => void) { listeners.add(l); return () => listeners.delete(l); },
  isOnline: () => online,

  setHome(home: Home) { set({ home, homeSynced: false }); },
  add(entries: Entry[]) {
    set({ entries: [...state.entries, ...entries].sort((a, b) => a.at - b.at), outbox: [...state.outbox, ...entries.map((e) => e.id)] });
  },
  /** The entry said last (not the one with the latest time). */
  removeLast(): Entry | undefined {
    const id = [...state.outbox].pop() ?? state.entries[state.entries.length - 1]?.id;
    const e = state.entries.find((x) => x.id === id);
    if (e) this.remove(e.id);
    return e;
  },
  remove(id: string) {
    const wasSent = !state.outbox.includes(id);
    set({
      entries: state.entries.filter((e) => e.id !== id),
      outbox: state.outbox.filter((x) => x !== id),
      removed: wasSent ? [...state.removed, id] : state.removed,
    });
  },
  loadSample(entries: Entry[]) {
    set({ entries: [...state.entries, ...entries].sort((a, b) => a.at - b.at), outbox: [...state.outbox, ...entries.map((e) => e.id)], sample: true });
  },
  clearSample() {
    const sample = state.entries.filter((e) => e.id.startsWith('sample'));
    set({
      entries: state.entries.filter((e) => !e.id.startsWith('sample')),
      outbox: state.outbox.filter((id) => !id.startsWith('sample')),
      removed: [...state.removed, ...sample.filter((e) => !state.outbox.includes(e.id)).map((e) => e.id)],
      sample: false,
    });
  },
  reset() { set(empty); },
};

export function useDiary(): Saved {
  return useSyncExternalStore(diary.subscribe, diary.get);
}

// ---------- sending to the server ----------

let timer: ReturnType<typeof setTimeout> | undefined;
let running = false;
function queueSync(delay = 300) {
  clearTimeout(timer);
  timer = setTimeout(sync, delay);
}

async function sync() {
  if (running) return queueSync(1000);
  const s = state;
  if (!s.home) return;
  running = true;
  try {
    const base = `/api/homes/${s.home.id}`;
    if (!s.homeSynced) {
      let home = s.home;
      let r = await fetch(base, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(home) });
      if (r.status === 409) {  // someone else has this family code: pick another
        home = { ...home, code: familyCode() };
        r = await fetch(base, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(home) });
      }
      if (!r.ok) throw new Error(`home ${r.status}`);
      state = { ...state, home: state.home?.id === home.id ? { ...state.home, code: home.code } : state.home };
      set({ homeSynced: true });
    }
    const outbox = state.outbox.slice(0, 200);
    if (outbox.length) {
      const entries = state.entries.filter((e) => outbox.includes(e.id));
      const r = await fetch(`${base}/entries`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ entries }) });
      if (!r.ok) throw new Error(`entries ${r.status}`);
      set({ outbox: state.outbox.filter((id) => !outbox.includes(id)) });
    }
    for (const id of state.removed) {
      const r = await fetch(`${base}/entries/${id}`, { method: 'DELETE' });
      if (!r.ok) throw new Error(`remove ${r.status}`);
      set({ removed: state.removed.filter((x) => x !== id) });
    }
    if (!online) { online = true; listeners.forEach((l) => l()); }
  } catch {
    if (online) { online = false; listeners.forEach((l) => l()); }
    queueSync(10_000);
  } finally {
    running = false;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => queueSync(0));
  queueSync(0);
}
