// The parser's exam: every line of eval/sentences.tsv through hear(), scored exactly (every number, every food).
// `npm run eval` prints the score for spoken lines (real people, real recogniser) and written ones separately,
// and lists every miss. Only the spoken score is a real accuracy number.
import { readFileSync, writeFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { hear } from '../src/lib/parse';
import type { EntryData, Lang } from '../src/lib/types';

const show = (d: EntryData): string => {
  switch (d.kind) {
    case 'sugar': return `sugar:${d.value}:${d.when}`;
    case 'bp': return `bp:${d.sys}/${d.dia}${d.pulse ? `/${d.pulse}` : ''}`;
    case 'meal': return `meal:${d.items.map((f) => (f.qty !== 1 ? `${f.id}*${f.qty}` : f.id)).join(',')}`;
    case 'med': return 'med';
    case 'symptom': return `symptom:${d.symptom}`;
  }
};

test('exam', () => {
  const lines = readFileSync('eval/sentences.tsv', 'utf8').split(/\r?\n/).filter((l) => l.trim() && !l.startsWith('#'));
  const score: Record<string, { right: number; all: number }> = {};
  const misses: string[] = [];
  for (const line of lines) {
    const [lang, text, expected, source = 'written'] = line.split('\t');
    const h = hear(text, lang as Lang, new Date(2026, 10, 28, 8, 0));
    const got = h.items.length ? h.items.map(show).join(' | ') : h.ask ? `ask:${h.ask}` : `intent:${h.intent}`;
    const kind = source.startsWith('spoken') ? 'spoken' : 'written';
    score[kind] ??= { right: 0, all: 0 };
    score[kind].all++;
    if (got === expected.trim()) score[kind].right++;
    else misses.push(`- [${lang}] "${text}": wanted \`${expected}\`, got \`${got}\``);
  }
  const pct = (s?: { right: number; all: number }) => (s ? `${s.right}/${s.all} (${((100 * s.right) / s.all).toFixed(0)}%)` : 'none yet');
  const report = `# Parser exam\n\nSpoken by real people: ${pct(score.spoken)}\nWritten by us: ${pct(score.written)}\n\n## Misses\n\n${misses.join('\n') || 'none'}\n`;
  writeFileSync('eval/report.md', report);
  console.log(report);
  expect(score.written?.right).toBe(score.written?.all);
});
