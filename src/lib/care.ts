// What kind of care the readings call for, and nearby places that give it. Nadi does not diagnose: the level comes
// from the same published lines as judge.ts. Places come from OpenStreetMap (Overpass API, no key); nothing about
// the person is sent, only the location, and only when they ask to see places.

import { week } from './insight';
import type { Entry, Lang } from './types';

export type CareLevel = 'emergency' | 'soon' | 'discuss' | 'routine';

type Three = Record<Lang, string>;
const t3 = (en: string, gu: string, hi: string): Three => ({ en, gu, hi });

export const CARE: Record<CareLevel, { title: Three; body: Three; find: Three }> = {
  emergency: {
    title: t3('Get medical help now', 'હમણાં જ તબીબી મદદ લો', 'अभी डॉक्टरी मदद लीजिए'),
    body: t3('Call 108, or ask someone to take you to a hospital. Do not drive yourself.',
      '108 પર ફોન કરો, અથવા કોઈને કહો કે તમને હોસ્પિટલ લઈ જાય. જાતે ગાડી ન ચલાવો.',
      '108 पर फ़ोन कीजिए, या किसी से अस्पताल ले जाने को कहिए. ख़ुद गाड़ी मत चलाइए.'),
    find: t3('Nearest hospitals', 'નજીકની હોસ્પિટલ', 'पास के अस्पताल'),
  },
  soon: {
    title: t3('See a doctor this week', 'આ અઠવાડિયે ડૉક્ટરને બતાવો', 'इसी हफ़्ते डॉक्टर को दिखाइए'),
    body: t3('Your readings are above range. Take your diary with you.',
      'તમારાં રીડિંગ હદથી ઉપર છે. તમારી ડાયરી સાથે લઈ જજો.',
      'आपकी रीडिंग सीमा से ऊपर हैं. अपनी डायरी साथ ले जाइए.'),
    find: t3('Doctors near me', 'નજીકના ડૉક્ટર', 'पास के डॉक्टर'),
  },
  discuss: {
    title: t3('Check-up within a month', 'એક મહિનામાં ચેક-અપ કરાવો', 'एक महीने के भीतर जाँच कराइए'),
    body: t3('A little above range. Mention it to your doctor and keep checking.',
      'થોડું વધારે છે. ડૉક્ટરને જણાવજો અને તપાસતા રહો.',
      'थोड़ा ज़्यादा है. डॉक्टर को बताइए और जाँचते रहिए.'),
    find: t3('Doctors near me', 'નજીકના ડૉક્ટર', 'पास के डॉक्टर'),
  },
  routine: {
    title: t3('Keep your regular check-up', 'નિયમિત ચેક-અપ ચાલુ રાખો', 'नियमित जाँच जारी रखिए'),
    body: t3('See your doctor every 3 to 6 months, even when readings are good.',
      'રીડિંગ સારાં હોય તો પણ દર 3 થી 6 મહિને ડૉક્ટરને બતાવો.',
      'रीडिंग अच्छी हों तब भी हर 3 से 6 महीने में डॉक्टर को दिखाइए.'),
    find: t3('Doctors near me', 'નજીકના ડૉક્ટર', 'पास के डॉक्टर'),
  },
};

export const CARE_UI = {
  finding: t3('Finding places near you…', 'નજીકની જગ્યા શોધાય છે…', 'पास की जगहें ढूँढी जा रही हैं…'),
  directions: t3('Directions', 'રસ્તો', 'रास्ता'),
  maps: t3('Open in Google Maps', 'Google Maps માં ખોલો', 'Google Maps में खोलिए'),
  none: t3('Could not list places here. Open Google Maps instead.', 'અહીં યાદી ન મળી. Google Maps ખોલો.', 'यहाँ सूची नहीं मिली. Google Maps खोलिए.'),
  note: t3('Places from OpenStreetMap. Check they are open before you go. Your location is used only for this search.',
    'જગ્યાઓ OpenStreetMap પરથી. જતાં પહેલાં ખુલ્લું છે કે નહીં તે ખાતરી કરો. તમારું લોકેશન ફક્ત આ શોધ માટે વપરાય છે.',
    'जगहें OpenStreetMap से. जाने से पहले पक्का कीजिए कि खुला है. आपकी लोकेशन सिर्फ़ इस खोज के लिए इस्तेमाल होती है.'),
  hospital: t3('Hospital', 'હોસ્પિટલ', 'अस्पताल'),
  clinic: t3('Clinic / doctor', 'ક્લિનિક / ડૉક્ટર', 'क्लिनिक / डॉक्टर'),
  km: t3('km away', 'કિમી દૂર', 'किमी दूर'),
  careTitle: t3('Care', 'સારવાર', 'इलाज'),
};

const HOUR = 3600e3, DAY = 24 * HOUR;

/** The kind of care the diary calls for right now. */
export function careFor(entries: Entry[], now = Date.now()): CareLevel {
  const recent = entries.filter((e) => e.at <= now + 60_000 && e.at > now - 7 * DAY);
  const readings = recent.filter((e) => e.data.kind === 'sugar' || e.data.kind === 'bp');
  const lastSugar = [...readings].reverse().find((e) => e.data.kind === 'sugar');
  const lastBp = [...readings].reverse().find((e) => e.data.kind === 'bp');
  const latest = [lastSugar, lastBp].filter((e): e is Entry => !!e);
  // an emergency stays on screen for 6 hours, unless a newer reading of the same kind is out of danger
  const symptomNow = recent.some((e) => e.data.kind === 'symptom' && e.level === 'urgent' && now - e.at < 6 * HOUR);
  if (symptomNow || latest.some((e) => (e.level === 'urgent' || e.level === 'low') && now - e.at < 6 * HOUR)) return 'emergency';
  if (latest.some((e) => e.level === 'high' || e.level === 'urgent' || e.level === 'low') || week(entries, now).high >= 2) return 'soon';
  if (latest.some((e) => e.level === 'watch')) return 'discuss';
  return 'routine';
}

export interface Place { name: string; hospital: boolean; km: number; lat: number; lon: number }

const kmBetween = (aLat: number, aLon: number, bLat: number, bLon: number) => {
  const r = Math.PI / 180;
  const h = Math.sin((bLat - aLat) * r / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin((bLon - aLon) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
};

// specialists who would not be the right door for sugar or BP
const SKIP = /dental|dentist|\beyes?\b|netralaya|optic|ophthal|\bskin\b|cosmetic|\bivf\b|fertility|matern|gyna?e|pa?ediatric|children|\bent\b|ortho|veterinary|animal|physio|hair|piles/i;

interface Feature { properties?: Record<string, unknown>; geometry?: { coordinates?: number[] } }

/** Photon results as places: named, relevant, nearest first; hospitals first in an emergency. */
export function parsePlaces(json: { features?: Feature[] }, lat: number, lon: number, emergency: boolean, max = 6): Place[] {
  const seen = new Set<string>();
  const out: Place[] = [];
  for (const f of json.features ?? []) {
    const name = typeof f.properties?.name === 'string' ? f.properties.name.trim() : '';
    const [pLon, pLat] = f.geometry?.coordinates ?? [];
    if (!name || pLat === undefined || pLon === undefined || SKIP.test(name) || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push({ name, hospital: f.properties?.osm_value === 'hospital', km: kmBetween(lat, lon, pLat, pLon), lat: pLat, lon: pLon });
  }
  out.sort((a, b) => (emergency ? Number(b.hospital) - Number(a.hospital) : 0) || a.km - b.km);
  return out.slice(0, max);
}

/** The search for places around a point, rounded to about 100 m. */
export function placesUrl(lat: number, lon: number, radiusKm: number, emergency: boolean): string {
  const kinds = emergency ? ['hospital'] : ['hospital', 'clinic', 'doctors'];
  const tags = kinds.map((k) => `&osm_tag=amenity:${k}`).join('');
  return `https://photon.komoot.io/reverse?lat=${lat.toFixed(3)}&lon=${lon.toFixed(3)}&radius=${radiusKm}&limit=40${tags}`;
}

/** Nearby places: within 5 km, widening to 25 km if nothing is found. Throws if the service can't be reached. */
export async function findPlaces(lat: number, lon: number, emergency: boolean): Promise<Place[]> {
  for (const radius of [5, 25]) {
    const r = await fetch(placesUrl(lat, lon, radius, emergency), { signal: AbortSignal.timeout(12_000), referrerPolicy: 'origin' });
    if (!r.ok) throw new Error(`places ${r.status}`);
    const places = parsePlaces(await r.json(), lat, lon, emergency);
    if (places.length) return places;
  }
  return [];
}

export const mapsSearch = (emergency: boolean) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(emergency ? 'hospital emergency near me' : 'diabetes and blood pressure doctor near me')}`;
export const mapsRoute = (p: Place) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
