// Every piece of speech Nadi can say, per language: what scripts/render-voices.ts records, once. The pieces are made
// by the same functions that build speech at run time (speech.ts), so a recorded clip always matches what the app
// asks for; tests/voice.test.ts checks that real replies and recommendations are fully covered.

import { T as ADVICE } from './advice';
import { CARE } from './care';
import { REMINDERS } from './reminders';
import { GUIDE_UI, STEPS } from './checks';
import { FOODS } from './foods';
import { GUIDES, SAY, SLOT, UI } from './i18n';
import { allNumberWords, andWord, clean, fixed, template, type Speech } from './speech';
import type { Lang } from './types';
import { GREET_SAY, W } from './words';

const LANGS: Lang[] = ['gu', 'hi', 'en'];

/** The text of every clip for one language, deduplicated. */
export function voiceLines(lang: Lang): string[] {
  const out = new Set<string>();
  const add = (parts: Speech) => parts.forEach((p) => { if ('text' in p && p.text) out.add(p.text); });
  const tpl = (s: string) => add(template(s, {}));

  for (const k of Object.keys(SAY) as (keyof typeof SAY)[]) tpl(SAY[k][lang]);
  for (const g of Object.values(GUIDES)) { add(fixed(g[lang].title)); g[lang].steps.forEach(tpl); }
  for (const steps of Object.values(STEPS)) for (const s of steps) { add(fixed(s.title[lang])); add(fixed(s.body[lang])); }
  for (const [title, body] of Object.values(ADVICE)) { tpl(title[lang]); tpl(body[lang]); }
  for (const s of Object.values(SLOT)) add(fixed(s[lang]));
  add(fixed(W.introNew[lang])); add(fixed(W.introBack[lang]));
  add(fixed(W.askFood[lang])); add(fixed(W.askMed[lang]));
  for (const w of [W.featCheck, W.featCheckSub, W.featFood, W.featFoodSub, W.featFamily, W.featFamilySub]) add(fixed(w[lang]));
  add(fixed(W.obWelcome[lang])); add(fixed(W.obWelcomeBody[lang]));
  for (const r of Object.values(REMINDERS)) add(fixed(r.say[lang]));
  for (const c of Object.values(CARE)) { add(fixed(c.title[lang])); add(fixed(c.body[lang])); }
  for (const w of [W.obLang, W.obTrack, W.obFamily, W.obReadyBody, W.sayMeal, W.morning, W.afternoon, W.evening]) add(fixed(w[lang]));
  tpl(W.obReady[lang]);
  add(fixed(GREET_SAY[lang]));
  add(fixed(UI.insightEmpty[lang]));
  add(fixed(UI.sugar[lang])); add(fixed(UI.bp[lang]));
  add([{ text: lang === 'en' ? 'by' : lang === 'gu' ? 'બાય' : 'बाय' }]);
  add(fixed(GUIDE_UI.speakNow[lang]));
  for (const f of FOODS) out.add(clean(f[lang].split(' / ')[0]));
  out.add(andWord(lang));
  for (const n of allNumberWords(lang)) out.add(n);
  return [...out].filter(Boolean);
}

export const allVoiceLines = () => LANGS.map((lang) => ({ lang, lines: voiceLines(lang) }));
