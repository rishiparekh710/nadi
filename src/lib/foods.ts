// Everyday Indian food, as people say it. `load` is a rough guide to how fast a normal helping raises blood
// sugar (low / medium / high), from its usual glycemic load; the app's real advice comes from the person's own
// readings after each meal (insight.ts), because two people's sugar can answer the same thali very differently.
//
// Names: English, Gujarati script, Devanagari, then other spellings people (and speech recognisers) use, in
// Latin letters. Multi-word names are separated by commas.

export type Load = 'low' | 'medium' | 'high';

export interface Food {
  id: string;
  emoji: string;
  load: Load;
  en: string;
  gu: string;
  hi: string;
  also: string;
}

export const FOODS: Food[] = [
  // breads
  { id: 'roti', emoji: '🫓', load: 'medium', en: 'Roti', gu: 'રોટલી', hi: 'रोटी', also: 'rotli, roti, chapati, chapatti, phulka, fulka, rotlie' },
  { id: 'thepla', emoji: '🫓', load: 'medium', en: 'Thepla', gu: 'થેપલા', hi: 'थेपला', also: 'thepla, theplu, thepla' },
  { id: 'bhakhri', emoji: '🫓', load: 'medium', en: 'Bhakhri', gu: 'ભાખરી', hi: 'भाखरी', also: 'bhakhri, bhakri' },
  { id: 'rotlo', emoji: '🫓', load: 'medium', en: 'Bajra rotla', gu: 'રોટલો', hi: 'बाजरे की रोटी', also: 'rotlo, rotla, bajra rotla, bajri no rotlo, bajra roti' },
  { id: 'paratha', emoji: '🫓', load: 'medium', en: 'Paratha', gu: 'પરોઠા', hi: 'पराठा', also: 'paratha, parotha, parantha' },
  { id: 'aloo_paratha', emoji: '🫓', load: 'high', en: 'Aloo paratha', gu: 'આલુ પરોઠા', hi: 'आलू पराठा', also: 'aloo paratha, alu paratha, bataka paratha' },
  { id: 'puri', emoji: '🫓', load: 'high', en: 'Puri', gu: 'પૂરી', hi: 'पूरी', also: 'puri, poori' },
  { id: 'naan', emoji: '🫓', load: 'high', en: 'Naan', gu: 'નાન', hi: 'नान', also: 'naan, nan, kulcha' },
  { id: 'bread', emoji: '🍞', load: 'high', en: 'Bread', gu: 'બ્રેડ', hi: 'ब्रेड', also: 'bread, toast, double roti' },
  { id: 'pav', emoji: '🍞', load: 'high', en: 'Pav', gu: 'પાંઉ', hi: 'पाव', also: 'pav, paav, pau, bun' },
  { id: 'khakhra', emoji: '🫓', load: 'medium', en: 'Khakhra', gu: 'ખાખરા', hi: 'खाखरा', also: 'khakhra, khakhro' },
  // rice
  { id: 'rice', emoji: '🍚', load: 'high', en: 'Rice', gu: 'ભાત', hi: 'चावल', also: 'bhat, chaval, chawal, rice, bhaat' },
  { id: 'khichdi', emoji: '🍲', load: 'medium', en: 'Khichdi', gu: 'ખીચડી', hi: 'खिचड़ी', also: 'khichdi, khichadi, khichri' },
  { id: 'biryani', emoji: '🍛', load: 'high', en: 'Biryani / pulao', gu: 'બિરયાની', hi: 'बिरयानी', also: 'biryani, biriyani, pulao, pulav, jeera rice, fried rice' },
  { id: 'curd_rice', emoji: '🍚', load: 'medium', en: 'Curd rice', gu: 'દહીં ભાત', hi: 'दही चावल', also: 'curd rice, dahi bhat, dahi chawal' },
  // dal, curries, vegetables
  { id: 'dal', emoji: '🥣', load: 'low', en: 'Dal', gu: 'દાળ', hi: 'दाल', also: 'dal, daal' },
  { id: 'kadhi', emoji: '🥣', load: 'low', en: 'Kadhi', gu: 'કઢી', hi: 'कढ़ी', also: 'kadhi, kadi' },
  { id: 'sabzi', emoji: '🥬', load: 'low', en: 'Sabzi', gu: 'શાક', hi: 'सब्ज़ी', also: 'shak, shaak, sabji, sabzi, subji, bhaji' },
  { id: 'potato', emoji: '🥔', load: 'high', en: 'Potato sabzi', gu: 'બટાકાનું શાક', hi: 'आलू की सब्ज़ी', also: 'bataka, batata, aloo, alu, potato, bataka nu shak, aloo sabzi' },
  { id: 'undhiyu', emoji: '🥘', load: 'medium', en: 'Undhiyu', gu: 'ઊંધિયું', hi: 'उंधियू', also: 'undhiyu, undhiya, undhiyun' },
  { id: 'rajma', emoji: '🫘', load: 'low', en: 'Rajma', gu: 'રાજમા', hi: 'राजमा', also: 'rajma, rajmah' },
  { id: 'chole', emoji: '🫘', load: 'low', en: 'Chole', gu: 'છોલે', hi: 'छोले', also: 'chole, chhole, chana masala, chana' },
  { id: 'sambar', emoji: '🥣', load: 'low', en: 'Sambar', gu: 'સાંભાર', hi: 'सांभर', also: 'sambar, sambhar, sambhaar' },
  { id: 'paneer', emoji: '🧀', load: 'low', en: 'Paneer', gu: 'પનીર', hi: 'पनीर', also: 'paneer, panir' },
  { id: 'sprouts', emoji: '🌱', load: 'low', en: 'Sprouts', gu: 'ફણગાવેલા મગ', hi: 'अंकुरित मूंग', also: 'sprouts, fangavela mag, mag, moong, ankurit' },
  { id: 'salad', emoji: '🥗', load: 'low', en: 'Salad', gu: 'સલાડ', hi: 'सलाद', also: 'salad, kachumber, kachumbar' },
  { id: 'egg', emoji: '🥚', load: 'low', en: 'Eggs', gu: 'ઈંડા', hi: 'अंडा', also: 'egg, eggs, anda, inda, omelette, omlet, bhurji' },
  { id: 'chicken', emoji: '🍗', load: 'low', en: 'Chicken', gu: 'ચિકન', hi: 'चिकन', also: 'chicken, murgh' },
  { id: 'fish', emoji: '🐟', load: 'low', en: 'Fish', gu: 'માછલી', hi: 'मछली', also: 'fish, machhi, machhli, machli' },
  { id: 'mutton', emoji: '🍖', load: 'low', en: 'Mutton', gu: 'મટન', hi: 'मटन', also: 'mutton, gosht' },
  // breakfast and snacks
  { id: 'poha', emoji: '🍛', load: 'medium', en: 'Poha', gu: 'પૌંઆ', hi: 'पोहा', also: 'poha, pohe, pauva, pauna, pauaa, batata poha' },
  { id: 'upma', emoji: '🍛', load: 'medium', en: 'Upma', gu: 'ઉપમા', hi: 'उपमा', also: 'upma, uppuma' },
  { id: 'dhokla', emoji: '🟨', load: 'medium', en: 'Dhokla / khaman', gu: 'ઢોકળા', hi: 'ढोकला', also: 'dhokla, dhokala, khaman, khaman dhokla' },
  { id: 'handvo', emoji: '🟫', load: 'medium', en: 'Handvo', gu: 'હાંડવો', hi: 'हांडवो', also: 'handvo, handwa' },
  { id: 'khandvi', emoji: '🟨', load: 'medium', en: 'Khandvi', gu: 'ખાંડવી', hi: 'खांडवी', also: 'khandvi, khandavi' },
  { id: 'chilla', emoji: '🥞', load: 'low', en: 'Chilla / pudla', gu: 'પુડલા', hi: 'चीला', also: 'chilla, cheela, pudla, pudlo' },
  { id: 'idli', emoji: '⚪', load: 'medium', en: 'Idli', gu: 'ઈડલી', hi: 'इडली', also: 'idli, idly' },
  { id: 'dosa', emoji: '🥞', load: 'medium', en: 'Dosa', gu: 'ઢોંસા', hi: 'डोसा', also: 'dosa, dhosa, dhonsa, uttapam' },
  { id: 'oats', emoji: '🥣', load: 'medium', en: 'Oats / daliya', gu: 'ઓટ્સ', hi: 'दलिया', also: 'oats, daliya, dalia' },
  { id: 'sandwich', emoji: '🥪', load: 'medium', en: 'Sandwich', gu: 'સેન્ડવીચ', hi: 'सैंडविच', also: 'sandwich, sandvich, sendvich' },
  { id: 'fafda', emoji: '🥨', load: 'high', en: 'Fafda', gu: 'ફાફડા', hi: 'फाफड़ा', also: 'fafda, fafada' },
  { id: 'jalebi', emoji: '🥨', load: 'high', en: 'Jalebi', gu: 'જલેબી', hi: 'जलेबी', also: 'jalebi, jalabi' },
  { id: 'gathiya', emoji: '🥨', load: 'high', en: 'Gathiya', gu: 'ગાંઠિયા', hi: 'गाठिया', also: 'gathiya, ganthiya, gathia' },
  { id: 'namkeen', emoji: '🥜', load: 'high', en: 'Namkeen / farsan', gu: 'ચેવડો', hi: 'नमकीन', also: 'namkeen, farsan, chevdo, chivda, sev, mixture, bhujia, sev mamra' },
  { id: 'samosa', emoji: '🥟', load: 'high', en: 'Samosa', gu: 'સમોસા', hi: 'समोसा', also: 'samosa, samosu' },
  { id: 'kachori', emoji: '🥟', load: 'high', en: 'Kachori', gu: 'કચોરી', hi: 'कचौरी', also: 'kachori, kachauri' },
  { id: 'bhajiya', emoji: '🧆', load: 'high', en: 'Bhajiya / pakoda', gu: 'ભજીયા', hi: 'पकौड़ा', also: 'bhajiya, bhajia, bhajiyan, pakoda, pakora, pakode, gota' },
  { id: 'vada_pav', emoji: '🍔', load: 'high', en: 'Vada pav', gu: 'વડાપાંઉ', hi: 'वड़ा पाव', also: 'vada pav, wada pav, vadapav' },
  { id: 'pav_bhaji', emoji: '🍛', load: 'high', en: 'Pav bhaji', gu: 'પાંઉભાજી', hi: 'पाव भाजी', also: 'pav bhaji, paubhaji, pavbhaji' },
  { id: 'pani_puri', emoji: '🥙', load: 'high', en: 'Pani puri', gu: 'પાણીપુરી', hi: 'गोलगप्पे', also: 'pani puri, panipuri, golgappa, golgappe, puchka' },
  { id: 'dabeli', emoji: '🍔', load: 'high', en: 'Dabeli', gu: 'દાબેલી', hi: 'दाबेली', also: 'dabeli' },
  { id: 'sabudana', emoji: '⚪', load: 'high', en: 'Sabudana khichdi', gu: 'સાબુદાણા', hi: 'साबूदाना', also: 'sabudana, sabudana khichdi, sago' },
  { id: 'noodles', emoji: '🍜', load: 'high', en: 'Noodles', gu: 'નૂડલ્સ', hi: 'नूडल्स', also: 'noodles, maggi, chowmein' },
  { id: 'pizza', emoji: '🍕', load: 'high', en: 'Pizza / burger', gu: 'પિઝા', hi: 'पिज़्ज़ा', also: 'pizza, burger' },
  { id: 'biscuit', emoji: '🍪', load: 'high', en: 'Biscuits', gu: 'બિસ્કિટ', hi: 'बिस्किट', also: 'biscuit, biscuits, biskit, cookies, parle' },
  { id: 'makhana', emoji: '⚪', load: 'low', en: 'Makhana', gu: 'મખાના', hi: 'मखाना', also: 'makhana, makhane' },
  { id: 'nuts', emoji: '🥜', load: 'low', en: 'Nuts', gu: 'સૂકો મેવો', hi: 'मेवे', also: 'nuts, kaju, badam, akhrot, dry fruit, peanuts, sing, mungfali' },
  // drinks
  { id: 'tea', emoji: '☕', load: 'high', en: 'Tea', gu: 'ચા', hi: 'चाय', also: 'cha, chaa, chai, chay, tea' },
  { id: 'tea_plain', emoji: '☕', load: 'low', en: 'Tea, no sugar', gu: 'ખાંડ વગરની ચા', hi: 'बिना चीनी की चाय', also: '' },
  { id: 'coffee', emoji: '☕', load: 'high', en: 'Coffee', gu: 'કોફી', hi: 'कॉफ़ी', also: 'coffee, kofi, cofee' },
  { id: 'coffee_plain', emoji: '☕', load: 'low', en: 'Coffee, no sugar', gu: 'ખાંડ વગરની કોફી', hi: 'बिना चीनी की कॉफ़ी', also: '' },
  { id: 'milk', emoji: '🥛', load: 'low', en: 'Milk', gu: 'દૂધ', hi: 'दूध', also: 'dudh, doodh, milk' },
  { id: 'chaas', emoji: '🥛', load: 'low', en: 'Buttermilk', gu: 'છાશ', hi: 'छाछ', also: 'chhash, chhas, chas, chaas, chhachh, buttermilk, mattha' },
  { id: 'lassi', emoji: '🥛', load: 'high', en: 'Sweet lassi', gu: 'લસ્સી', hi: 'लस्सी', also: 'lassi, lassie' },
  { id: 'curd', emoji: '🥣', load: 'low', en: 'Curd', gu: 'દહીં', hi: 'दही', also: 'dahi, dahin, curd, yogurt' },
  { id: 'juice', emoji: '🧃', load: 'high', en: 'Juice', gu: 'જ્યુસ', hi: 'जूस', also: 'juice, jus, fruit juice' },
  { id: 'cold_drink', emoji: '🥤', load: 'high', en: 'Cold drink', gu: 'ઠંડું', hi: 'कोल्ड ड्रिंक', also: 'cold drink, coke, pepsi, thums up, sprite, limca, frooti, maaza, soft drink' },
  { id: 'sharbat', emoji: '🍋', load: 'high', en: 'Sharbat / nimbu pani', gu: 'શરબત', hi: 'शरबत', also: 'sharbat, sherbet, nimbu pani, limbu pani, lemonade' },
  { id: 'coconut', emoji: '🥥', load: 'low', en: 'Coconut water', gu: 'નાળિયેર પાણી', hi: 'नारियल पानी', also: 'coconut water, nariyal pani, naliyer pani, nariyel pani' },
  // fruit
  { id: 'banana', emoji: '🍌', load: 'medium', en: 'Banana', gu: 'કેળું', hi: 'केला', also: 'kela, kelu, kelun, kelan, banana' },
  { id: 'mango', emoji: '🥭', load: 'high', en: 'Mango', gu: 'કેરી', hi: 'आम', also: 'keri, aam, mango' },
  { id: 'aamras', emoji: '🥭', load: 'high', en: 'Aamras', gu: 'કેરીનો રસ', hi: 'आमरस', also: 'aamras, amras, keri no ras, ras' },
  { id: 'apple', emoji: '🍎', load: 'low', en: 'Apple', gu: 'સફરજન', hi: 'सेब', also: 'safarjan, seb, apple' },
  { id: 'papaya', emoji: '🍈', load: 'medium', en: 'Papaya', gu: 'પપૈયું', hi: 'पपीता', also: 'papaya, papita, papaiyu, papaiya' },
  { id: 'chikoo', emoji: '🟤', load: 'high', en: 'Chikoo', gu: 'ચીકુ', hi: 'चीकू', also: 'chikoo, chiku, sapota' },
  { id: 'grapes', emoji: '🍇', load: 'medium', en: 'Grapes', gu: 'દ્રાક્ષ', hi: 'अंगूर', also: 'draksh, angoor, angur, grapes' },
  { id: 'orange', emoji: '🍊', load: 'low', en: 'Orange', gu: 'સંતરા', hi: 'संतरा', also: 'santra, santru, narangi, orange, mosambi' },
  { id: 'guava', emoji: '🍐', load: 'low', en: 'Guava', gu: 'જામફળ', hi: 'अमरूद', also: 'jamfal, jamphal, amrud, amrood, peru, guava' },
  { id: 'watermelon', emoji: '🍉', load: 'medium', en: 'Watermelon', gu: 'તરબૂચ', hi: 'तरबूज़', also: 'tarbuch, tarbuj, tarbooz, watermelon' },
  { id: 'dates', emoji: '🟤', load: 'high', en: 'Dates', gu: 'ખજૂર', hi: 'खजूर', also: 'khajur, khajoor, dates' },
  // sweets
  { id: 'mithai', emoji: '🍬', load: 'high', en: 'Mithai', gu: 'મીઠાઈ', hi: 'मिठाई', also: 'mithai, sweet, sweets, penda, peda, barfi, kaju katli, mohanthal' },
  { id: 'laddoo', emoji: '🟠', load: 'high', en: 'Laddoo', gu: 'લાડુ', hi: 'लड्डू', also: 'ladu, laddu, laddoo, ladoo' },
  { id: 'gulab_jamun', emoji: '🟤', load: 'high', en: 'Gulab jamun', gu: 'ગુલાબજાંબુ', hi: 'गुलाब जामुन', also: 'gulab jamun, gulab jambu, gulabjamun' },
  { id: 'shrikhand', emoji: '🍨', load: 'high', en: 'Shrikhand', gu: 'શ્રીખંડ', hi: 'श्रीखंड', also: 'shrikhand, srikhand' },
  { id: 'halwa', emoji: '🟧', load: 'high', en: 'Halwa / sheero', gu: 'શીરો', hi: 'हलवा', also: 'halwa, halva, shiro, sheero, sheera, lapsi' },
  { id: 'kheer', emoji: '🍮', load: 'high', en: 'Kheer / doodhpak', gu: 'ખીર', hi: 'खीर', also: 'kheer, khir, doodhpak, dudhpak, basundi' },
  { id: 'ice_cream', emoji: '🍨', load: 'high', en: 'Ice cream', gu: 'આઈસ્ક્રીમ', hi: 'आइसक्रीम', also: 'ice cream, icecream, kulfi' },
  { id: 'chocolate', emoji: '🍫', load: 'high', en: 'Chocolate', gu: 'ચોકલેટ', hi: 'चॉकलेट', also: 'chocolate, choclate, chocolet' },
  { id: 'sugar', emoji: '🍬', load: 'high', en: 'Sugar / jaggery', gu: 'ખાંડ', hi: 'चीनी', also: 'khand, cheeni, chini, gud, gol, jaggery, sakar' },
];

export const FOOD: Record<string, Food> = Object.fromEntries(FOODS.map((f) => [f.id, f]));

/** Drinks that have a "no sugar" twin: "khand vagar ni chaa" is tea_plain. */
export const PLAIN_TWIN: Record<string, string> = { tea: 'tea_plain', coffee: 'coffee_plain' };

export const foodName = (id: string, lang: 'gu' | 'hi' | 'en') => FOOD[id]?.[lang] ?? id;

/**
 * Carbohydrate in one usual helping, in grams, approximate (from standard Indian food composition values, e.g.
 * IFCT 2017, for a typical home portion: 1 roti, 1 bowl of rice or dal, 1 cup of tea with 2 teaspoons of sugar).
 * Used to show how heavy a day's plate was, never as a prescription.
 */
export const CARBS: Record<string, number> = {
  roti: 15, thepla: 18, bhakhri: 25, rotlo: 35, paratha: 25, aloo_paratha: 40, puri: 10, naan: 45, bread: 13, pav: 25,
  khakhra: 10, rice: 42, khichdi: 40, biryani: 65, curd_rice: 40, dal: 18, kadhi: 10, sabzi: 10, potato: 25,
  undhiyu: 25, rajma: 25, chole: 30, sambar: 15, paneer: 4, sprouts: 20, salad: 5, egg: 1, chicken: 0, fish: 0,
  mutton: 0, poha: 45, upma: 40, dhokla: 30, handvo: 30, khandvi: 15, chilla: 20, idli: 15, dosa: 35, oats: 30,
  sandwich: 30, fafda: 25, jalebi: 35, gathiya: 25, namkeen: 15, samosa: 25, kachori: 25, bhajiya: 20, vada_pav: 45,
  pav_bhaji: 70, pani_puri: 30, dabeli: 40, sabudana: 60, noodles: 55, pizza: 60, biscuit: 7, makhana: 20, nuts: 6,
  tea: 12, tea_plain: 2, coffee: 12, coffee_plain: 2, milk: 12, chaas: 5, lassi: 35, curd: 6, juice: 28,
  cold_drink: 33, sharbat: 30, coconut: 9, banana: 25, mango: 30, aamras: 40, apple: 20, papaya: 15, chikoo: 20,
  grapes: 25, orange: 15, guava: 12, watermelon: 12, dates: 18, mithai: 20, laddoo: 25, gulab_jamun: 25,
  shrikhand: 45, halwa: 40, kheer: 35, ice_cream: 20, chocolate: 15, sugar: 5,
};

/** Approximate carbs in a list of foods, in grams. */
export const carbsOf = (items: { id: string; qty: number }[]) =>
  Math.round(items.reduce((s, f) => s + (CARBS[f.id] ?? 15) * f.qty, 0));

/** Lighter choices for each part of the day, for suggestions when the diary has no history yet. */
export const LIGHT: Record<'breakfast' | 'lunch' | 'snack' | 'dinner', string[][]> = {
  breakfast: [['chilla', 'curd'], ['sprouts', 'tea_plain'], ['upma', 'tea_plain']],
  lunch: [['roti', 'dal', 'sabzi', 'salad'], ['rotlo', 'sabzi', 'chaas']],
  snack: [['makhana', 'tea_plain'], ['guava'], ['nuts', 'coffee_plain']],
  dinner: [['rotlo', 'sabzi', 'chaas'], ['khichdi', 'kadhi', 'salad'], ['chilla', 'curd']],
};
