// The emergency screen: what to do now, in big steps, read out loud; one tap to call 108 or the family.

import { Check, MapPin, MessageCircle, Phone } from 'lucide-react';
import { careSheet } from './Care';
import { CARE } from '../lib/care';
import { fill, GUIDES, UI } from '../lib/i18n';
import type { Guide, Home, Lang } from '../lib/types';

export function GuideSheet({ guide, lang, home, what, familySees, onClose }: {
  guide: Guide; lang: Lang; home: Home; what: string; familySees: boolean; onClose: () => void;
}) {
  const g = GUIDES[guide][lang];
  const time = new Date().toLocaleTimeString(lang === 'en' ? 'en-IN' : `${lang}-IN`, { hour: 'numeric', minute: '2-digit' });
  const url = `${location.origin}/f/${home.code}`;
  const wa = home.familyPhone
    ? `https://wa.me/${home.familyPhone}?text=${encodeURIComponent(fill(UI.alertMsg[lang], { name: home.name, what, url }))}`
    : undefined;
  const urgent = guide === 'chest' || guide === 'stroke';
  return (
    <div className="alarm" role="alertdialog" aria-modal="true" aria-labelledby="alarm-title">
      <div className="in">
        <div className="what">{what}</div>
        <h1 id="alarm-title">{g.title}</h1>
        <ol>{g.steps.map((s, i) => <li key={i} className="enter" style={{ animationDelay: `${i * 0.08}s` }}><span>{i + 1}</span><div>{fill(s, { time })}</div></li>)}</ol>
        {familySees && home.familyName && <div className="note"><Check size={17} /> {fill(UI.familyTold[lang], { name: home.familyName })}</div>}
        <div style={{ marginTop: 'auto', display: 'grid', gap: 10 }}>
          <a href="tel:108" className={`btn white ${urgent ? 'flash' : ''}`}><Phone size={19} /> {UI.call108[lang]}</a>
          {home.familyPhone && (
            <div className="two">
              <a href={`tel:+${home.familyPhone}`}><Phone size={17} /> {fill(UI.callFamily[lang], { name: home.familyName ?? '' })}</a>
              <a href={wa} target="_blank" rel="noreferrer"><MessageCircle size={17} /> {fill(UI.whatsappFamily[lang], { name: home.familyName ?? '' })}</a>
            </div>
          )}
          <button className="btn quiet" style={{ color: '#fff', border: '1.5px solid rgba(255,255,255,.6)' }} onClick={() => careSheet.set('emergency')}><MapPin size={18} /> {CARE.emergency.find[lang]}</button>
          <button className="btn quiet" style={{ color: '#fff' }} onClick={onClose}>{UI.imOk[lang]}</button>
        </div>
      </div>
    </div>
  );
}
