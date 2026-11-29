// The emergency screen: what to do now, in big steps, read out loud; one tap to call 108 or the family.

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
        <h1 id="alarm-title">⚠️ {g.title}</h1>
        <div className="what">{what}</div>
        <ol>{g.steps.map((s, i) => <li key={i}><span>{i + 1}</span><div>{fill(s, { time })}</div></li>)}</ol>
        {familySees && home.familyName && <div className="what" style={{ fontWeight: 600 }}>✓ {fill(UI.familyTold[lang], { name: home.familyName })}</div>}
        <div style={{ marginTop: 'auto' }}>
          <a href="tel:108" className={`btn danger ${urgent ? 'flash' : ''}`} style={urgent ? { color: '#fff', borderColor: '#fff' } : undefined}>📞 {UI.call108[lang]}</a>
          {home.familyPhone && (
            <div className="two" style={{ marginTop: 10 }}>
              <a href={`tel:+${home.familyPhone}`}>📞 {fill(UI.callFamily[lang], { name: home.familyName ?? '' })}</a>
              <a href={wa} target="_blank" rel="noreferrer">💬 {fill(UI.whatsappFamily[lang], { name: home.familyName ?? '' })}</a>
            </div>
          )}
          <button className="ok btn" onClick={onClose}>{UI.imOk[lang]}</button>
        </div>
      </div>
    </div>
  );
}
