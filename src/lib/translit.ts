// Gujarati and Devanagari (Hindi) text into rough Latin letters, so one set of keywords and one name match work
// whatever script the speech recogniser hands back: "રમેશભાઈ", "रमेश भाई" and "Ramesh bhai" all become "ramesh bhai".
// Gujarati's Unicode block runs parallel to Devanagari's (same layout, 0x180 higher), so Gujarati is shifted onto
// Devanagari first and one table does both.

const GU_START = 0x0a80, GU_END = 0x0aff, SHIFT = 0x180;

const VOWELS: Record<string, string> = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ii', 'उ': 'u', 'ऊ': 'uu', 'ऋ': 'ri', 'ए': 'e', 'ऐ': 'ai', 'ओ': 'o', 'औ': 'au',
  'ऍ': 'e', 'ऑ': 'o',
};
const MATRAS: Record<string, string> = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ii', 'ु': 'u', 'ू': 'uu', 'ृ': 'ri', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ॅ': 'e', 'ॉ': 'o',
};
const CONSONANTS: Record<string, string> = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j', 'झ': 'jh', 'ञ': 'n',
  'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't', 'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n',
  'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh', 'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'ळ': 'l', 'व': 'v',
  'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
  'क़': 'q', 'ख़': 'kh', 'ग़': 'g', 'ज़': 'z', 'ड़': 'r', 'ढ़': 'rh', 'फ़': 'f', 'य़': 'y',
};
const VIRAMA = '्', NUKTA = '़', ANUSVARA = 'ं', CANDRABINDU = 'ँ', VISARGA = 'ः';
const DIGITS = '०१२३४५६७८९';

/** Gujarati letters moved onto their Devanagari twins (digits too). */
export function gujaratiToDevanagari(s: string): string {
  let out = '';
  for (const ch of s) {
    const c = ch.codePointAt(0)!;
    out += c >= GU_START && c <= GU_END ? String.fromCodePoint(c - SHIFT) : ch;
  }
  return out;
}

const isLetter = (ch: string | undefined) => !!ch && (ch in CONSONANTS || ch in VOWELS);

/** Gujarati, Devanagari and Latin text in Latin letters, lower case. Digits in either script become 0-9. */
export function toLatin(input: string): string {
  const s = gujaratiToDevanagari(input.normalize('NFC'));
  let out = '';
  const chars = [...s];
  for (let i = 0; i < chars.length; i++) {
    let ch = chars[i];
    if (chars[i + 1] === NUKTA && ch + NUKTA in CONSONANTS) { ch += NUKTA; i++; }
    else if (chars[i + 1] === NUKTA) i++;  // a nukta we don't know: read the plain letter
    const digit = DIGITS.indexOf(ch);
    if (digit >= 0) { out += String(digit); continue; }
    if (ch in VOWELS) { out += VOWELS[ch]; continue; }
    if (ch in MATRAS) { out += MATRAS[ch]; continue; }
    if (ch === ANUSVARA || ch === CANDRABINDU) {
      // a nasal sound: "n" inside a word ("paanch"), nothing at its end ("haan" is just "haa")
      out += isLetter(chars[i + 1]) ? 'n' : '';
      continue;
    }
    if (ch === VISARGA) { out += 'h'; continue; }
    if (ch === VIRAMA) continue;
    if (ch in CONSONANTS) {
      out += CONSONANTS[ch];
      const next = chars[i + 1] === NUKTA ? chars[i + 2] : chars[i + 1];
      // the built-in "a" after a consonant, unless a vowel sign or virama follows, or the word ends here
      if (!(next && (next in MATRAS || next === VIRAMA)) && isLetter(next)) out += 'a';
      continue;
    }
    out += ch;
  }
  return out.toLowerCase();
}

/** Long and short vowels made the same ("baaki", "baki"), for comparing spellings. */
export function soft(latin: string): string {
  return latin.replace(/aa+/g, 'a').replace(/ii+|ee+/g, 'i').replace(/uu+|oo+/g, 'u');
}

/** The bones of a word: no "a" at all and no doubled letters, so "ketla" and "ketalaa" both read "ketl". */
export function skeleton(latin: string): string {
  return soft(latin).replace(/sh/g, 's').replace(/w/g, 'v').replace(/z/g, 'j').replace(/ph/g, 'f')
    .replace(/([kgcjtdpb])h/g, '$1').replace(/a/g, '').replace(/(.)\1+/g, '$1');
}

const HONORIFICS = ['bhai', 'bhae', 'ben', 'bahen', 'behen', 'bhabhi', 'kaka', 'kaki', 'masi', 'mama', 'ji', 'sheth', 'bapu', 'dada', 'didi'];

/** A spoken word split into a name and an honorific stuck to it: "rameshbhai" -> ["ramesh", "bhai"]. */
export function splitHonorific(word: string): [string, string | null] {
  const w = soft(word);
  if (HONORIFICS.includes(w)) return ['', w];
  for (const h of HONORIFICS) {
    if (w.length > h.length + 2 && w.endsWith(h)) return [w.slice(0, -h.length), h];
  }
  return [w, null];
}

export const isHonorific = (word: string) => HONORIFICS.includes(soft(word));

/** A key for matching a person's name across scripts and spellings: "Ramesh", "રમેશ", "रमेश" -> "rmes". */
export function nameKey(name: string): string {
  return toLatin(name).split(/[^a-z]+/).filter(Boolean)
    .map((w) => splitHonorific(w)[0]).filter(Boolean).map(skeleton).join(' ');
}

/** How many single-letter edits turn a into b. */
export function editDistance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
  }
  return d[a.length][b.length];
}
