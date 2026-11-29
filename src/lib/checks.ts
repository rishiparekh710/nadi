// The two guided checks, step by step, in three languages: a finger-prick sugar check on a home glucometer, and a
// BP check on a home machine. Each step is read aloud; people move on by saying "next" in their own language.
// The last step listens for the number on the meter.
//
// Steps follow the usual home-testing advice (wash and dry hands, side of the fingertip, a fresh strip; for BP: sit
// 5 minutes, back supported, cuff on the bare upper arm at heart level, no talking).

import { soft } from './translit';
import type { Lang } from './types';

type Three = Record<Lang, string>;
const t3 = (en: string, gu: string, hi: string): Three => ({ en, gu, hi });

export type CheckKind = 'sugar' | 'bp';

export interface Step {
  /** a 3D scene (public/vendor/guide3d.js) or a line icon */
  scene?: 'hello' | 'warm' | 'wipe' | 'lancet' | 'squeeze' | 'fill';
  icon?: 'rest' | 'cuff' | 'arm' | 'start';
  title: Three;
  body: Three;
  /** seconds, with a ring that counts down */
  timer?: number;
  /** the last step: listen for the reading */
  listen?: boolean;
}

export const STEPS: Record<CheckKind, Step[]> = {
  sugar: [
    { scene: 'hello', title: t3('Let\'s check your sugar', 'ચાલો સુગર તપાસીએ', 'चलिए शुगर जाँचते हैं'),
      body: t3('Keep your meter, a new strip and the lancet nearby. We\'ll go one step at a time. Say "next" or tap.',
        'મીટર, નવી પટ્ટી અને લેન્સેટ પાસે રાખો. એક એક પગલું સાથે કરીએ. "આગળ" બોલો કે બટન દબાવો.',
        'मीटर, नई पट्टी और लैंसेट पास रखिए. एक-एक कदम साथ चलते हैं. "आगे" बोलिए या बटन दबाइए.') },
    { scene: 'warm', timer: 20, title: t3('Wash your hands', 'હાથ ધોઈ લો', 'हाथ धो लीजिए'),
      body: t3('Wash with warm water and soap, then dry well. Warm hands give an easier drop.',
        'ગરમ પાણી અને સાબુથી હાથ ધોઈ, સારી રીતે લૂછી લો. ગરમ હાથમાંથી ટીપું સહેલાઈથી નીકળે છે.',
        'गुनगुने पानी और साबुन से हाथ धोकर अच्छी तरह पोंछ लीजिए. गरम हाथ से बूँद आसानी से निकलती है.') },
    { scene: 'wipe', title: t3('Put a strip in the meter', 'પટ્ટી મીટરમાં મૂકો', 'पट्टी मीटर में लगाइए'),
      body: t3('Slide a new strip into the meter. Clean the side of your fingertip and let it dry.',
        'નવી પટ્ટી મીટરમાં નાખો. આંગળીની બાજુ સાફ કરો અને સુકાવા દો.',
        'नई पट्टी मीटर में लगाइए. उंगली का किनारा साफ़ करके सूखने दीजिए.') },
    { scene: 'lancet', title: t3('A quick click', 'હળવી ચૂંટી', 'हल्की सी चुभन'),
      body: t3('Press the lancet on the side of your fingertip until it clicks.',
        'લેન્સેટ આંગળીની બાજુ પર દબાવો, ક્લિક થાય ત્યાં સુધી.',
        'लैंसेट को उंगली के किनारे पर क्लिक होने तक दबाइए.') },
    { scene: 'squeeze', title: t3('Let a drop form', 'ટીપું આવવા દો', 'बूँद आने दीजिए'),
      body: t3('Keep your hand down and gently press from your palm towards the fingertip.',
        'હાથ નીચે રાખો અને હથેળીથી આંગળીના ટેરવા તરફ હળવેથી દબાવો.',
        'हाथ नीचे रखिए और हथेली से उंगली की नोक की तरफ़ हल्के से दबाइए.') },
    { scene: 'fill', title: t3('Touch the drop to the strip', 'ટીપું પટ્ટીને અડાડો', 'बूँद पट्टी से लगाइए'),
      body: t3('Touch the drop to the end of the strip. The meter counts down for a few seconds.',
        'ટીપું પટ્ટીના છેડે અડાડો. મીટર થોડી સેકન્ડ ગણશે.',
        'बूँद को पट्टी के सिरे से लगाइए. मीटर कुछ सेकंड गिनेगा.') },
    { scene: 'hello', listen: true, title: t3('Now say the number', 'હવે નંબર બોલો', 'अब नंबर बोलिए'),
      body: t3('Say the number on your meter, like "one forty".', 'મીટર પર જે નંબર દેખાય તે બોલો, જેમ કે "એકસો ચાલીસ".', 'मीटर पर जो नंबर दिखे, बोलिए, जैसे "एक सौ चालीस".') },
  ],
  bp: [
    { icon: 'rest', timer: 300, title: t3('Sit and rest', 'આરામથી બેસો', 'आराम से बैठिए'),
      body: t3('Sit with your back supported and feet flat on the floor. Rest quietly for 5 minutes.',
        'ખુરશી પર પીઠ ટેકવીને બેસો, પગ જમીન પર. 5 મિનિટ શાંતિથી બેસો.',
        'कुर्सी पर पीठ टिकाकर बैठिए, पैर ज़मीन पर. 5 मिनट शांति से बैठिए.') },
    { icon: 'cuff', title: t3('Put the cuff on', 'પટ્ટો બાંધો', 'पट्टा बाँधिए'),
      body: t3('Wrap the cuff on your bare left arm, two fingers above the elbow.',
        'ખુલ્લા ડાબા હાથ પર, કોણીથી બે આંગળી ઉપર પટ્ટો બાંધો.',
        'खुली बाईं बाँह पर, कोहनी से दो उंगली ऊपर पट्टा बाँधिए.') },
    { icon: 'arm', title: t3('Arm on the table', 'હાથ ટેબલ પર', 'हाथ मेज़ पर'),
      body: t3('Rest your arm on a table at heart level. Don\'t talk while it measures.',
        'હાથ ટેબલ પર, હૃદયની ઊંચાઈએ રાખો. માપતી વખતે બોલશો નહીં.',
        'हाथ मेज़ पर, दिल की ऊँचाई पर रखिए. नापते समय बोलिए मत.') },
    { icon: 'start', title: t3('Press start', 'બટન દબાવો', 'बटन दबाइए'),
      body: t3('Press the start button and wait until it finishes.', 'મશીનનું બટન દબાવો અને પૂરું થાય ત્યાં સુધી રાહ જુઓ.', 'मशीन का बटन दबाइए और पूरा होने तक रुकिए.') },
    { scene: 'hello', listen: true, title: t3('Now say the numbers', 'હવે નંબર બોલો', 'अब नंबर बोलिए'),
      body: t3('Say both numbers on the screen, like "130 by 80".', 'સ્ક્રીન પરના બંને નંબર બોલો, જેમ કે "130 બાય 80".', 'स्क्रीन के दोनों नंबर बोलिए, जैसे "130 बाय 80".') },
  ],
};

export const GUIDE_UI = {
  step: t3('Step {n} of {of}', 'પગલું {n} / {of}', 'कदम {n} / {of}'),
  next: t3('Next', 'આગળ', 'आगे'),
  start: t3('Start', 'શરૂ કરો', 'शुरू कीजिए'),
  skip: t3('Skip', 'છોડો', 'छोड़िए'),
  done: t3('Done', 'થઈ ગયું', 'हो गया'),
  voiceOn: t3('Listening', 'સાંભળે છે', 'सुन रहा है'),
  voiceOff: t3('Voice off', 'અવાજ બંધ', 'आवाज़ बंद'),
  sayNext: t3('Say "next", "repeat" or "back"', '"આગળ", "ફરી" કે "પાછળ" બોલો', '"आगे", "फिर से" या "पीछे" बोलिए'),
  speakNow: t3('Speak now…', 'હવે બોલો…', 'अब बोलिए…'),
  tapToSpeak: t3('Tap to say the number', 'નંબર બોલવા દબાવો', 'नंबर बोलने के लिए दबाइए'),
  orType: t3('or type it', 'અથવા લખો', 'या लिखिए'),
  again: t3('Check again', 'ફરી તપાસો', 'फिर से जाँचिए'),
  home: t3('Back to home', 'હોમ પર જાઓ', 'होम पर जाइए'),
  checkSugar: t3('Check sugar', 'સુગર તપાસો', 'शुगर जाँचिए'),
  checkBp: t3('Check BP', 'બીપી તપાસો', 'बीपी जाँचिए'),
  guided: t3('Step by step, by voice', 'અવાજથી, પગલે પગલે', 'आवाज़ से, कदम-कदम'),
  sayAnything: t3('Say anything', 'કંઈ પણ બોલો', 'कुछ भी बोलिए'),
  sayAnythingSub: t3('A meal, your medicine, a reading or a question', 'જમવાનું, દવા, રીડિંગ કે સવાલ', 'खाना, दवाई, रीडिंग या सवाल'),
};

/** The 3D guide's on-screen labels, in the person's language. */
export const SCENE_LABELS: Record<string, Three> = {
  'rub them together': t3('rub them together', 'હાથ ઘસો', 'हाथ रगड़िए'),
  'warm hands, easier drop': t3('warm hands, easier drop', 'ગરમ હાથ, સહેલું ટીપું', 'गरम हाथ, आसान बूँद'),
  'wipe the side of the fingertip': t3('clean the side of the fingertip', 'આંગળીની બાજુ સાફ કરો', 'उंगली का किनारा साफ़ करें'),
  'then let it dry': t3('then let it dry', 'પછી સુકાવા દો', 'फिर सूखने दें'),
  'press it on the side': t3('press it on the side', 'બાજુ પર દબાવો', 'किनारे पर दबाएँ'),
  'click!': t3('click!', 'ક્લિક!', 'क्लिक!'),
  'hand down': t3('hand down', 'હાથ નીચે', 'हाथ नीचे'),
  'squeeze, palm to tip': t3('press, palm to tip', 'હથેળીથી ટેરવા તરફ', 'हथेली से नोक की ओर'),
  'touch the drop to the circle': t3('touch the drop to the strip', 'ટીપું પટ્ટીને અડાડો', 'बूँद पट्टी से लगाएँ'),
  '1 drop': t3('1 drop', '1 ટીપું', '1 बूँद'),
  '2 drops': t3('enough', 'બસ', 'बस'),
  'full ✓': t3('done ✓', 'થઈ ગયું ✓', 'हो गया ✓'),
};

const words = (xs: string[]) => new Set(xs.map(soft));
const NEXT = words(['aagal', 'agal', 'aagad', 'agad', 'aage', 'age', 'aagu', 'next', 'ha', 'haa', 'han', 'haan', 'ok', 'okay',
  'done', 'ready', 'chalo', 'thai', 'thayu', 'gayu', 'ho', 'gaya', 'hogaya', 'bas', 'continue', 'start', 'shuru', 'karo', 'yes', 'jee', 'ji']);
const REPEAT = words(['fari', 'phari', 'pharithi', 'farithi', 'phir', 'fir', 'again', 'repeat', 'dobara', 'shu', 'kya', 'samjayu', 'samjha', 'what']);
const BACK = words(['pachhal', 'pachal', 'pachhu', 'pachu', 'pichhe', 'piche', 'back', 'previous', 'pehla', 'pahle']);

/** What someone said during a guided check: move on, hear it again, or go back. */
export function command(latinWords: string[]): 'next' | 'repeat' | 'back' | null {
  const w = latinWords.map(soft);
  if (w.some((x) => BACK.has(x))) return 'back';
  if (w.some((x) => REPEAT.has(x))) return 'repeat';
  if (w.some((x) => NEXT.has(x))) return 'next';
  return null;
}
