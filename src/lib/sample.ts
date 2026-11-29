// A made-up week, so someone trying the app sees what a week of speaking to it gives: the meal that sends this
// person's sugar up (thepla with sweet tea) and the one that doesn't (bajra rotla, sabzi, chaas).
// Every entry is marked as sample ("sample_<tag>_..." ids, unique per diary) and the screen says so.

import { judge } from './judge';
import type { Entry, EntryData, FoodItem } from './types';

const HOUR = 3_600_000;

export function sampleWeek(now = Date.now(), seed = 7, tag = 'x'): Entry[] {
  let s = seed;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const jitter = (n: number, spread: number) => Math.round(n + (rand() - 0.5) * 2 * spread);
  const out: Entry[] = [];
  const day0 = new Date(now);
  day0.setHours(0, 0, 0, 0);
  let n = 0;
  const add = (dayStart: number, hour: number, heard: string, data: EntryData) => {
    const at = dayStart + hour * HOUR + jitter(0, 0.2 * HOUR);
    if (at >= now) return;
    const v = judge(data);
    out.push({ id: `sample_${tag}_${String(n++).padStart(4, '0')}`, at, heard, level: v.level, ...(v.guide ? { guide: v.guide } : {}), data });
  };
  const meal = (slot: 'breakfast' | 'lunch' | 'snack' | 'dinner', items: [string, number][]): EntryData =>
    ({ kind: 'meal', slot, items: items.map(([id, qty]): FoodItem => ({ id, qty })) });

  for (let d = 7; d >= 1; d--) {
    const start = day0.getTime() - d * 24 * HOUR;
    add(start, 7.2, 'સવારે નરણા કોઠે સુગર', { kind: 'sugar', value: jitter(128, 9), when: 'fasting' });
    add(start, 7.4, 'બીપી', { kind: 'bp', sys: jitter(136, 6), dia: jitter(86, 4), pulse: jitter(76, 5) });
    add(start, 7.6, 'દવા લીધી', { kind: 'med' });
    const thepla = d % 2 === 1;
    add(start, 8.5, thepla ? 'બે થેપલા અને ચા' : 'પૌંઆ અને ખાંડ વગરની ચા',
      thepla ? meal('breakfast', [['thepla', 2], ['tea', 1]]) : meal('breakfast', [['poha', 1], ['tea_plain', 1]]));
    add(start, 10.6, 'જમ્યા પછી સુગર', { kind: 'sugar', value: thepla ? jitter(212, 8) : jitter(158, 7), when: 'after_meal' });
    add(start, 13.2, 'ત્રણ રોટલી દાળ ભાત શાક', meal('lunch', [['roti', 3], ['dal', 1], ['rice', 1], ['sabzi', 1]]));
    if (d % 3 !== 0) add(start, 15.3, 'જમ્યા પછી સુગર', { kind: 'sugar', value: jitter(188, 8), when: 'after_meal' });
    const rotlo = d % 2 === 0;
    add(start, 20, rotlo ? 'બાજરીનો રોટલો શાક અને છાશ' : 'ખીચડી કઢી',
      rotlo ? meal('dinner', [['rotlo', 1], ['sabzi', 1], ['chaas', 1]]) : meal('dinner', [['khichdi', 1], ['kadhi', 1]]));
    add(start, 22, 'જમ્યા પછી સુગર', { kind: 'sugar', value: rotlo ? jitter(142, 6) : jitter(168, 6), when: 'after_meal' });
  }
  return out;
}
