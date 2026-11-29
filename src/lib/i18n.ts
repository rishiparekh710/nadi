// Every word the app shows or says, in Gujarati, Hindi and English. Written by us, checked by a native speaker
// of Gujarati and Hindi before launch. Spoken lines are short: they are heard, not read.

import type { Guide, Lang, Level, MealSlot, SugarWhen } from './types';

type Three = Record<Lang, string>;
const t3 = (en: string, gu: string, hi: string): Three => ({ en, gu, hi });

export const UI = {
  app: t3('Nadi', 'નાડી', 'नाड़ी'),
  tagline: t3('Your sugar and BP, in your own voice.', 'તમારી સુગર અને બીપી, તમારા અવાજમાં.', 'आपकी शुगर और बीपी, आपकी आवाज़ में.'),
  hello: t3('Namaste, {name}', 'નમસ્તે, {name}', 'नमस्ते, {name}'),
  tap: t3('Tap and speak', 'દબાવો અને બોલો', 'दबाइए और बोलिए'),
  listening: t3('Listening…', 'બોલો…', 'बोलिए…'),
  thinking: t3('One moment…', 'એક મિનિટ…', 'एक पल…'),
  tryThese: t3('Say it like this', 'આમ બોલો', 'ऐसे बोलिए'),
  examples: {
    en: ['Fasting sugar 120', 'BP 130 by 80', 'Two theplas and tea', 'Took my medicine'],
    gu: ['નરણા કોઠે સુગર 120', 'બીપી 130 બાય 80', 'બે થેપલા અને ચા', 'દવા લીધી'],
    hi: ['खाली पेट शुगर 120', 'बीपी 130 बाय 80', 'दो रोटी और दाल', 'दवाई ले ली'],
  } as Record<Lang, string[]>,
  today: t3('Today', 'આજે', 'आज'),
  sugar: t3('Sugar', 'સુગર', 'शुगर'),
  bp: t3('BP', 'બીપી', 'बीपी'),
  pulse: t3('Pulse', 'પલ્સ', 'पल्स'),
  meals: t3('Meals', 'જમવાનું', 'खाना'),
  medicine: t3('Medicine', 'દવા', 'दवाई'),
  medTaken: t3('Taken', 'લીધી', 'ले ली'),
  medNotYet: t3('Not yet', 'હજી નહીં', 'अभी नहीं'),
  nothingYet: t3('—', '—', '—'),
  history: t3('Diary', 'ડાયરી', 'डायरी'),
  week: t3('Last 7 days', 'છેલ્લા 7 દિવસ', 'पिछले 7 दिन'),
  avgFasting: t3('Fasting avg', 'ખાલી પેટે સરેરાશ', 'खाली पेट औसत'),
  avgAfter: t3('After meals avg', 'જમ્યા પછી સરેરાશ', 'खाने के बाद औसत'),
  avgBp: t3('BP avg', 'બીપી સરેરાશ', 'बीपी औसत'),
  insightTitle: t3('What raises your sugar', 'શું ખાવાથી સુગર વધે છે', 'किस खाने से शुगर बढ़ती है'),
  insightEmpty: t3(
    'Say your meals, then check sugar 2 hours later. In a few days you\'ll see which food raises it.',
    'જમવાનું બોલો અને 2 કલાક પછી સુગર માપો. થોડા દિવસમાં ખબર પડશે કે શું ખાવાથી વધે છે.',
    'खाना बोलिए और 2 घंटे बाद शुगर जाँचिए. कुछ दिनों में पता चलेगा कि किस खाने से बढ़ती है.'),
  insightAfter: t3('after', 'પછી', 'के बाद'),
  times: t3('{n}×', '{n} વાર', '{n} बार'),
  family: t3('Family', 'પરિવાર', 'परिवार'),
  shareFamily: t3('Send the family link on WhatsApp', 'પરિવારને WhatsApp પર લિંક મોકલો', 'परिवार को WhatsApp पर लिंक भेजिए'),
  familyMsg: t3(
    'I am keeping my sugar and BP diary on Nadi. Open this link to see it live and get an alert if a reading is dangerous: {url}',
    'હું મારી સુગર અને બીપીની ડાયરી નાડી પર રાખું છું. આ લિંક ખોલો, ડાયરી લાઇવ દેખાશે અને રીડિંગ જોખમી હશે તો અલર્ટ આવશે: {url}',
    'मेरी शुगर और बीपी की डायरी नाड़ी पर है. यह लिंक खोलिए, डायरी लाइव दिखेगी और रीडिंग ख़तरनाक हो तो अलर्ट आएगा: {url}'),
  alertMsg: t3('Nadi alert for {name}: {what}. Please call now. {url}', 'નાડી અલર્ટ, {name}: {what}. હમણાં ફોન કરો. {url}', 'नाड़ी अलर्ट, {name}: {what}. अभी फ़ोन कीजिए. {url}'),
  call108: t3('Call 108', '108 પર ફોન', '108 पर फ़ोन'),
  callFamily: t3('Call {name}', '{name}ને ફોન', '{name} को फ़ोन'),
  whatsappFamily: t3('WhatsApp {name}', '{name}ને WhatsApp', '{name} को WhatsApp'),
  familyTold: t3('{name} can see this alert now', '{name}ને આ અલર્ટ દેખાય છે', '{name} को यह अलर्ट दिख रहा है'),
  imOk: t3('I\'m OK now', 'હવે સારું છે', 'अब ठीक हूँ'),
  undo: t3('Wrong? Remove', 'ખોટું? કાઢો', 'ग़लत? हटाइए'),
  typeInstead: t3('Type instead', 'લખીને નોંધો', 'लिखकर लिखिए'),
  typeHere: t3('e.g. sugar 140', 'જેમ કે સુગર 140', 'जैसे शुगर 140'),
  send: t3('Save', 'નોંધો', 'लिखिए'),
  noMic: t3(
    'This browser can\'t listen. Open in Chrome, or type below.',
    'આ બ્રાઉઝર સાંભળી શકતું નથી. Chrome માં ખોલો, અથવા નીચે લખો.',
    'यह ब्राउज़र सुन नहीं सकता. Chrome में खोलिए, या नीचे लिखिए.'),
  micBlocked: t3('Allow the microphone to speak', 'બોલવા માટે માઇક ચાલુ કરો', 'बोलने के लिए माइक चालू कीजिए'),
  offline: t3('Saved on this phone. Will send when online.', 'ફોનમાં સાચવ્યું. નેટ આવે ત્યારે મોકલશે.', 'फ़ोन में सेव हुआ. नेट आने पर भेजेगा.'),
  disclaimer: t3(
    'Nadi is a diary, not a doctor. Always follow your doctor\'s advice. In an emergency call 108.',
    'નાડી ડાયરી છે, ડૉક્ટર નથી. હંમેશાં ડૉક્ટરની સલાહ માનો. ઇમરજન્સીમાં 108 પર ફોન કરો.',
    'नाड़ी डायरी है, डॉक्टर नहीं. हमेशा डॉक्टर की सलाह मानिए. इमरजेंसी में 108 पर फ़ोन कीजिए.'),
  // first run
  chooseLang: t3('Choose your language', 'તમારી ભાષા પસંદ કરો', 'अपनी भाषा चुनिए'),
  yourName: t3('Your name', 'તમારું નામ', 'आपका नाम'),
  yourNameHint: t3('e.g. Ramesh', 'જેમ કે રમેશભાઈ', 'जैसे रमेश'),
  whoToTell: t3('Who should we tell if a reading is dangerous?', 'રીડિંગ જોખમી હોય તો કોને જાણ કરીએ?', 'रीडिंग ख़तरनाक हो तो किसे बताएँ?'),
  familyNameHint: t3('Name, e.g. Rohan', 'નામ, જેમ કે રોહન', 'नाम, जैसे रोहन'),
  familyPhoneHint: t3('WhatsApp number', 'WhatsApp નંબર', 'WhatsApp नंबर'),
  start: t3('Start', 'શરૂ કરો', 'शुरू कीजिए'),
  sample: t3('Try with a sample week', 'નમૂનાનું અઠવાડિયું જુઓ', 'नमूने का हफ़्ता देखिए'),
  sampleOn: t3('Sample week loaded: these readings are made up.', 'નમૂનાનો ડેટા: આ રીડિંગ સાચાં નથી.', 'नमूने का डेटा: ये रीडिंग असली नहीं हैं.'),
  clearSample: t3('Remove sample', 'નમૂનો કાઢો', 'नमूना हटाइए'),
  settings: t3('Settings', 'સેટિંગ', 'सेटिंग'),
  language: t3('Language', 'ભાષા', 'भाषा'),
  // family screen
  liveDiary: t3('{name}\'s diary, live', '{name}ની ડાયરી, લાઇવ', '{name} की डायरी, लाइव'),
  allowAlerts: t3('Turn on alert sound', 'અલર્ટનો અવાજ ચાલુ કરો', 'अलर्ट की आवाज़ चालू कीजिए'),
  alertsOn: t3('Alerts are on. Keep this page open.', 'અલર્ટ ચાલુ છે. આ પેજ ખુલ્લું રાખો.', 'अलर्ट चालू हैं. यह पेज खुला रखिए.'),
  callPatient: t3('Call {name}', '{name}ને ફોન કરો', '{name} को फ़ोन कीजिए'),
  noEntries: t3('Nothing in the diary yet.', 'ડાયરીમાં હજી કંઈ નથી.', 'डायरी में अभी कुछ नहीं है.'),
  notFound: t3('This family link doesn\'t work. Ask for a new one.', 'આ લિંક ચાલતી નથી. નવી લિંક માંગો.', 'यह लिंक नहीं चल रहा. नया लिंक माँगिए.'),
  connected: t3('Live', 'લાઇવ', 'लाइव'),
  reconnecting: t3('Reconnecting…', 'ફરી જોડાય છે…', 'फिर से जुड़ रहा है…'),
  sttServer: t3('Better Gujarati/Hindi listening (Sarvam)', 'વધુ સારું ગુજરાતી/હિન્દી સાંભળવું (Sarvam)', 'बेहतर गुजराती/हिंदी सुनना (Sarvam)'),
  keyNotSet: t3('key not set', 'key સેટ નથી', 'key सेट नहीं'),
};

export const WHEN: Record<SugarWhen, Three> = {
  fasting: t3('Fasting', 'ખાલી પેટે', 'खाली पेट'),
  after_meal: t3('After meal', 'જમ્યા પછી', 'खाने के बाद'),
  random: t3('', '', ''),
};

export const SLOT: Record<MealSlot, Three> = {
  breakfast: t3('Breakfast', 'નાસ્તો', 'नाश्ता'),
  lunch: t3('Lunch', 'બપોરનું જમવાનું', 'दोपहर का खाना'),
  snack: t3('Evening snack', 'સાંજનો નાસ્તો', 'शाम का नाश्ता'),
  dinner: t3('Dinner', 'રાતનું જમવાનું', 'रात का खाना'),
};

export const LEVEL: Record<Level, Three> = {
  good: t3('Good', 'સરસ', 'ठीक'),
  watch: t3('A bit high', 'થોડું વધારે', 'थोड़ा ज़्यादा'),
  high: t3('High', 'વધારે', 'ज़्यादा'),
  urgent: t3('Very high', 'ઘણું વધારે', 'बहुत ज़्यादा'),
  low: t3('Low', 'ઓછું', 'कम'),
};

export const SAY = {
  sugar_good_fasting: t3('Good. Fasting sugar {v}. That\'s in range.', 'સરસ! ખાલી પેટે સુગર {v}. બરાબર છે.', 'बढ़िया! खाली पेट शुगर {v}. ठीक है.'),
  sugar_good: t3('Good. Sugar {v}.', 'સરસ! સુગર {v}.', 'बढ़िया! शुगर {v}.'),
  sugar_watch: t3('Sugar {v}. A little high.', 'સુગર {v}. થોડી વધારે છે.', 'शुगर {v}. थोड़ी ज़्यादा है.'),
  sugar_high: t3('Sugar {v}. That\'s high. Drink water and don\'t miss your medicine.', 'સુગર {v}. વધારે છે. પાણી પીજો અને દવા ભૂલતા નહીં.', 'शुगर {v}. ज़्यादा है. पानी पीजिए और दवा मत भूलिए.'),
  sugar_urgent: t3('Sugar {v}. That\'s very high.', 'સુગર {v}. ઘણી વધારે છે.', 'शुगर {v}. बहुत ज़्यादा है.'),
  sugar_low: t3('Sugar {v}. That\'s low!', 'સુગર {v}. ઓછી છે!', 'शुगर {v}. कम है!'),
  bp_good: t3('BP {s} by {d}. Good.', 'બીપી {s} બાય {d}. સરસ.', 'बीपी {s} बाय {d}. बढ़िया.'),
  bp_watch: t3('BP {s} by {d}. A little high.', 'બીપી {s} બાય {d}. થોડું વધારે છે.', 'बीपी {s} बाय {d}. थोड़ा ज़्यादा है.'),
  bp_low: t3('BP {s} by {d}. That\'s on the low side. Sit for a while and drink water.', 'બીપી {s} બાય {d}. ઓછું છે. થોડી વાર બેસો અને પાણી પીઓ.', 'बीपी {s} बाय {d}. कम है. थोड़ी देर बैठिए और पानी पीजिए.'),
  bp_high: t3('BP {s} by {d}. That\'s high. Rest, and measure again later.', 'બીપી {s} બાય {d}. વધારે છે. આરામ કરો અને પછી ફરી માપો.', 'बीपी {s} बाय {d}. ज़्यादा है. आराम कीजिए और बाद में फिर नापिए.'),
  bp_urgent: t3('BP {s} by {d}. That\'s very high.', 'બીપી {s} બાય {d}. ઘણું વધારે છે.', 'बीपी {s} बाय {d}. बहुत ज़्यादा है.'),
  pulse: t3('Pulse {p}.', 'પલ્સ {p}.', 'पल्स {p}.'),
  meal: t3('Noted: {items}.', 'નોંધી લીધું: {items}.', 'लिख लिया: {items}.'),
  meal_check: t3('Check your sugar two hours after this meal, and I\'ll learn what it does to you.',
    'જમ્યાના બે કલાક પછી સુગર માપજો, એટલે ખબર પડે કે આ જમવાથી તમને શું થાય છે.',
    'खाने के दो घंटे बाद शुगर जाँचिए, तो पता चलेगा कि इस खाने का आप पर क्या असर होता है.'),
  meal_known: t3('Last time after this, your sugar was {v}.', 'ગયા વખતે આ ખાધા પછી સુગર {v} હતી.', 'पिछली बार यह खाने के बाद शुगर {v} थी.'),
  med: t3('Medicine noted. Well done.', 'દવા લીધી, નોંધી લીધું. શાબાશ!', 'दवाई ले ली, लिख लिया. शाबाश!'),
  med_not: t3('Okay, I haven\'t marked it as taken.', 'બરાબર, દવા લીધી એમ નથી લખ્યું.', 'ठीक है, दवाई ली ऐसा नहीं लिखा.'),
  ask_sugar: t3('How much was your sugar?', 'સુગર કેટલી આવી?', 'शुगर कितनी आई?'),
  ask_bp: t3('What was your BP? For example, 130 by 80.', 'બીપી કેટલું આવ્યું? જેમ કે 130 બાય 80.', 'बीपी कितना आया? जैसे 130 बाय 80.'),
  not_understood: t3('Sorry, I didn\'t get that. Try: sugar 140, or two rotis and dal.',
    'માફ કરજો, સમજાયું નહીં. આમ બોલો: સુગર 140, અથવા બે રોટલી અને દાળ.',
    'माफ़ कीजिए, समझ नहीं आया. ऐसे बोलिए: शुगर 140, या दो रोटी और दाल.'),
  undone: t3('Removed the last entry.', 'છેલ્લી નોંધ કાઢી નાખી.', 'आख़िरी एंट्री हटा दी.'),
  nothing_to_undo: t3('There\'s nothing to remove.', 'કાઢવા જેવું કંઈ નથી.', 'हटाने को कुछ नहीं है.'),
  family_told: t3('{name} has been told.', '{name}ને જાણ કરી દીધી છે.', '{name} को ख़बर कर दी है.'),
  okay_check: t3('Okay. Let\'s do it together.', 'બરાબર. ચાલો સાથે કરીએ.', 'ठीक है. चलिए साथ में करते हैं.'),
  no_advice: t3('You\'re all set for now. Check again at your usual time.', 'હમણાં બધું બરાબર છે. રોજના સમયે ફરી તપાસજો.', 'अभी सब ठीक है. रोज़ के समय पर फिर से जाँचिए.'),
  greet_ask: t3('What would you like to do? Check your sugar, your BP, or tell me what you ate.', 'શું કરવું છે? સુગર તપાસવી છે, બીપી તપાસવું છે, કે શું ખાધું તે કહેવું છે?', 'क्या करना है? शुगर जाँचनी है, बीपी जाँचना है, या क्या खाया वह बताना है?'),
  yes_tell: t3('Yes, tell me.', 'હા, બોલો.', 'जी, बोलिए.'),
  next_is: t3('What to do next.', 'હવે શું કરવું.', 'अब क्या करें.'),
  family_told_voice: t3('Your family has been told.', 'તમારા પરિવારને જાણ કરી દીધી છે.', 'आपके परिवार को ख़बर कर दी है.'),
  sum_fasting: t3('In the last 7 days your fasting sugar averaged {v}.', 'છેલ્લા 7 દિવસમાં ખાલી પેટે સુગર સરેરાશ {v}.', 'पिछले 7 दिनों में खाली पेट शुगर औसत {v}.'),
  sum_after: t3('After meals, {v}.', 'જમ્યા પછી સરેરાશ {v}.', 'खाने के बाद औसत {v}.'),
  sum_bp: t3('BP averaged {s} by {d}.', 'બીપી સરેરાશ {s} બાય {d}.', 'बीपी औसत {s} बाय {d}.'),
  sum_high: t3('{n} readings were high.', '{n} વાર રીડિંગ વધારે આવ્યું.', '{n} बार रीडिंग ज़्यादा आई.'),
  sum_none: t3('No readings in the last 7 days yet.', 'છેલ્લા 7 દિવસમાં હજી કોઈ રીડિંગ નથી.', 'पिछले 7 दिनों में अभी कोई रीडिंग नहीं है.'),
  insight_two: t3('After {worst}, your sugar went to {wv} on average. After {best}, only {bv}.',
    '{worst} ખાધા પછી સુગર સરેરાશ {wv} સુધી ગઈ. {best} પછી ફક્ત {bv}.',
    '{worst} खाने के बाद शुगर औसत {wv} तक गई. {best} के बाद सिर्फ़ {bv}.'),
  insight_one: t3('After {worst}, your sugar averaged {wv}.', '{worst} ખાધા પછી સુગર સરેરાશ {wv}.', '{worst} खाने के बाद शुगर औसत {wv}.'),
  help: t3('Just say it the way you\'d tell family: sugar 140, BP 130 by 80, two theplas and tea, or I took my medicine.',
    'ઘરનાને કહો એમ જ બોલો: સુગર 140, બીપી 130 બાય 80, બે થેપલા અને ચા, કે દવા લીધી.',
    'जैसे घरवालों से कहते हैं, वैसे बोलिए: शुगर 140, बीपी 130 बाय 80, दो रोटी और दाल, या दवाई ले ली.'),
  and: t3(' and ', ' અને ', ' और '),
};

export interface GuideText { title: string; steps: string[] }

export const GUIDES: Record<Guide, Record<Lang, GuideText>> = {
  low_sugar: {
    en: { title: 'Low sugar', steps: ['Eat 3 teaspoons of sugar or glucose now, or drink half a glass of juice.', 'Sit down. Don\'t walk around or drive.', 'Check your sugar again in 15 minutes.', 'If you feel confused or can\'t swallow, call 108.'] },
    gu: { title: 'સુગર ઓછી છે', steps: ['હમણાં જ ત્રણ ચમચી ખાંડ કે ગ્લુકોઝ ખાઓ, અથવા અડધો ગ્લાસ જ્યુસ પીઓ.', 'બેસી જાઓ. ચાલશો નહીં કે ગાડી ચલાવશો નહીં.', '15 મિનિટ પછી ફરી સુગર માપો.', 'ગભરામણ થાય કે ગળી ન શકાય, તો 108 પર ફોન કરો.'] },
    hi: { title: 'शुगर कम है', steps: ['अभी तीन चम्मच चीनी या ग्लूकोज़ खाइए, या आधा गिलास जूस पीजिए.', 'बैठ जाइए. न चलिए, न गाड़ी चलाइए.', '15 मिनट बाद फिर से शुगर जाँचिए.', 'घबराहट हो या निगल न सकें, तो 108 पर फ़ोन कीजिए.'] },
  },
  high_sugar: {
    en: { title: 'Very high sugar', steps: ['Drink a glass of water.', 'Take your medicine the way your doctor said. Don\'t skip it.', 'Check again in 2 hours.', 'If you are vomiting, breathless or very drowsy, call 108 now.'] },
    gu: { title: 'સુગર ઘણી વધારે છે', steps: ['એક ગ્લાસ પાણી પીઓ.', 'ડૉક્ટરે કહ્યા મુજબ દવા લો. દવા છોડશો નહીં.', '2 કલાક પછી ફરી માપો.', 'ઉલટી થાય, શ્વાસ ચડે કે બહુ ઊંઘ આવે, તો તરત 108 પર ફોન કરો.'] },
    hi: { title: 'शुगर बहुत ज़्यादा है', steps: ['एक गिलास पानी पीजिए.', 'डॉक्टर ने जैसे बताया है, वैसे दवा लीजिए. दवा मत छोड़िए.', '2 घंटे बाद फिर से जाँचिए.', 'उल्टी हो, साँस फूले या बहुत नींद आए, तो तुरंत 108 पर फ़ोन कीजिए.'] },
  },
  high_bp: {
    en: { title: 'Very high BP', steps: ['Sit down and rest quietly for 5 minutes.', 'Then measure your BP again.', 'If you have chest pain, a bad headache, blurred vision, weakness or trouble speaking, call 108 now.', 'Call your doctor today.'] },
    gu: { title: 'બીપી ઘણું વધારે છે', steps: ['બેસી જાઓ અને 5 મિનિટ શાંતિથી આરામ કરો.', 'પછી ફરીથી બીપી માપો.', 'છાતીમાં દુખાવો, સખત માથું દુખે, ઝાંખું દેખાય, નબળાઈ લાગે કે બોલવામાં તકલીફ થાય, તો તરત 108 પર ફોન કરો.', 'આજે જ ડૉક્ટરને ફોન કરો.'] },
    hi: { title: 'बीपी बहुत ज़्यादा है', steps: ['बैठ जाइए और 5 मिनट शांति से आराम कीजिए.', 'फिर से बीपी नापिए.', 'सीने में दर्द, तेज़ सिरदर्द, धुंधला दिखे, कमज़ोरी या बोलने में दिक़्क़त हो, तो तुरंत 108 पर फ़ोन कीजिए.', 'आज ही डॉक्टर को फ़ोन कीजिए.'] },
  },
  chest: {
    en: { title: 'Chest pain or breathlessness', steps: ['Stop what you are doing. Sit down. Don\'t walk.', 'Call 108 now.', 'Loosen tight clothes. Stay calm, help is coming.'] },
    gu: { title: 'છાતીમાં દુખાવો કે શ્વાસની તકલીફ', steps: ['જે કરો છો તે બંધ કરો. બેસી જાઓ. ચાલશો નહીં.', 'હમણાં જ 108 પર ફોન કરો.', 'કપડાં ઢીલાં કરો. શાંત રહો, મદદ આવે છે.'] },
    hi: { title: 'सीने में दर्द या साँस की तकलीफ़', steps: ['जो कर रहे हैं, रोक दीजिए. बैठ जाइए. चलिए मत.', 'अभी 108 पर फ़ोन कीजिए.', 'कपड़े ढीले कीजिए. शांत रहिए, मदद आ रही है.'] },
  },
  stroke: {
    en: { title: 'Signs of a stroke', steps: ['Call 108 now. Every minute matters.', 'Remember the time it started: {time}.', 'Don\'t eat or drink anything.', 'If you feel sleepy, lie on your side.'] },
    gu: { title: 'લકવાના લક્ષણ', steps: ['હમણાં જ 108 પર ફોન કરો. એક એક મિનિટ કિંમતી છે.', 'ક્યારે શરૂ થયું તે સમય યાદ રાખો: {time}.', 'કંઈ ખાશો કે પીશો નહીં.', 'ઊંઘ આવે તો પડખે સૂઈ જાઓ.'] },
    hi: { title: 'लकवे के लक्षण', steps: ['अभी 108 पर फ़ोन कीजिए. हर मिनट क़ीमती है.', 'कब शुरू हुआ, वह समय याद रखिए: {time}.', 'कुछ खाइए-पीजिए मत.', 'नींद आए तो करवट लेकर लेटिए.'] },
  },
  dizzy: {
    en: { title: 'Dizzy or sweating', steps: ['Sit down right away.', 'Check your sugar now if you can.', 'If you can\'t check, eat 3 teaspoons of sugar.', 'If it doesn\'t settle in 15 minutes, call 108.'] },
    gu: { title: 'ચક્કર કે પરસેવો', steps: ['તરત બેસી જાઓ.', 'થઈ શકે તો હમણાં સુગર માપો.', 'માપી ન શકો તો ત્રણ ચમચી ખાંડ ખાઓ.', '15 મિનિટમાં સારું ન લાગે તો 108 પર ફોન કરો.'] },
    hi: { title: 'चक्कर या पसीना', steps: ['तुरंत बैठ जाइए.', 'हो सके तो अभी शुगर जाँचिए.', 'जाँच न सकें तो तीन चम्मच चीनी खाइए.', '15 मिनट में ठीक न लगे तो 108 पर फ़ोन कीजिए.'] },
  },
};

export const SYMPTOM_NAME: Record<string, Three> = {
  chest: t3('Chest pain', 'છાતીમાં દુખાવો', 'सीने में दर्द'),
  breath: t3('Breathlessness', 'શ્વાસની તકલીફ', 'साँस की तकलीफ़'),
  stroke: t3('Stroke signs', 'લકવાના લક્ષણ', 'लकवे के लक्षण'),
  dizzy: t3('Dizzy / sweating', 'ચક્કર / પરસેવો', 'चक्कर / पसीना'),
};

export const LANG_NAME: Record<Lang, string> = { gu: 'ગુજરાતી', hi: 'हिन्दी', en: 'English' };
export const SPEECH_LANG: Record<Lang, string> = { gu: 'gu-IN', hi: 'hi-IN', en: 'en-IN' };

/** Fill "{name}"-style gaps. */
export function fill(s: string, vars: Record<string, string | number> = {}): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
