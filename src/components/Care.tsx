// The care card ("see a doctor this week") and the sheet that lists nearby hospitals or doctors.

import { useEffect, useState, useSyncExternalStore } from 'react';
import { ChevronRight, Hospital, MapPin, Navigation, Phone, ShieldCheck, Stethoscope, Volume2, X } from 'lucide-react';
import { speak } from '../app/speech';
import { CARE, CARE_UI, findPlaces, mapsRoute, mapsSearch, type CareLevel, type Place } from '../lib/care';
import { UI } from '../lib/i18n';
import { fixed } from '../lib/speech';
import type { Lang } from '../lib/types';

// ---------- the sheet can be opened from anywhere ----------
let open: CareLevel | null = null;
const subs = new Set<() => void>();
export const careSheet = {
  get: () => open,
  set(level: CareLevel | null) { open = level; subs.forEach((s) => s()); },
  subscribe(s: () => void) { subs.add(s); return () => subs.delete(s); },
};
export const useCareSheet = () => useSyncExternalStore(careSheet.subscribe, careSheet.get);

const ICON = { emergency: Hospital, soon: Stethoscope, discuss: Stethoscope, routine: ShieldCheck };

export function CareCard({ level, lang }: { level: CareLevel; lang: Lang }) {
  const c = CARE[level];
  const Icon = ICON[level];
  return (
    <section className={`glass care care-${level} enter enter-3`}>
      <div className="row">
        <span className="ic"><Icon size={20} strokeWidth={1.8} /></span>
        <div className="grow"><h4>{c.title[lang]}</h4><p>{c.body[lang]}</p></div>
        <button className="chev" onClick={() => speak([...fixed(c.title[lang]), ...fixed(c.body[lang])], lang)} aria-label="Speak"><Volume2 size={16} /></button>
      </div>
      <div className="care-actions">
        {level === 'emergency' && <a href="tel:108" className="care-btn solid"><Phone size={17} /> {UI.call108[lang]}</a>}
        <button className="care-btn" onClick={() => careSheet.set(level)}><MapPin size={17} /> {c.find[lang]} <ChevronRight size={16} /></button>
      </div>
    </section>
  );
}

type State = { status: 'loading' } | { status: 'ready'; places: Place[] } | { status: 'none' };

export function CareSheet({ level, lang, onClose }: { level: CareLevel; lang: Lang; onClose: () => void }) {
  const emergency = level === 'emergency';
  const c = CARE[level];
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    const none = () => alive && setState({ status: 'none' });
    if (!navigator.geolocation) { none(); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        findPlaces(pos.coords.latitude, pos.coords.longitude, emergency)
          .then((places) => alive && setState(places.length ? { status: 'ready', places } : { status: 'none' }))
          .catch(none);
      },
      none,
      { timeout: 10_000, maximumAge: 300_000 },
    );
    return () => { alive = false; };
  }, [emergency]);

  return (
    <div className="sheet-care" role="dialog" aria-modal="true" aria-label={c.find[lang]}>
      <div className="in">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2 style={{ margin: 0 }}>{c.find[lang]}</h2>
          <button className="iconbtn" onClick={onClose} aria-label="Close"><X size={20} /></button>
        </div>
        <p className="muted">{c.body[lang]}</p>
        {emergency && <a href="tel:108" className="btn white solid108"><Phone size={19} /> {UI.call108[lang]}</a>}

        {state.status === 'loading' && <div className="glass card faint">{CARE_UI.finding[lang]}</div>}
        {state.status === 'none' && <div className="glass card muted">{CARE_UI.none[lang]}</div>}
        {state.status === 'ready' && state.places.map((p) => (
          <div key={`${p.name}${p.lat}`} className="glass place">
            <div className="grow">
              <b>{p.name}</b>
              <small>{(p.hospital ? CARE_UI.hospital : CARE_UI.clinic)[lang]} · {p.km < 10 ? p.km.toFixed(1) : Math.round(p.km)} {CARE_UI.km[lang]}</small>
            </div>
            <a className="iconbtn go" href={mapsRoute(p)} target="_blank" rel="noreferrer" aria-label={`${CARE_UI.directions[lang]} ${p.name}`}><Navigation size={18} /></a>
          </div>
        ))}
        <a className="btn primary" href={mapsSearch(emergency)} target="_blank" rel="noreferrer"><MapPin size={18} /> {CARE_UI.maps[lang]}</a>
        <p className="fine">{CARE_UI.note[lang]}</p>
      </div>
    </div>
  );
}
