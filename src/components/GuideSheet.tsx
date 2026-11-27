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
  const call = guide === 'chest' || guide === 'stroke';
  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby="guide-title" className="fixed inset-0 z-50 overflow-y-auto bg-urgent text-white">
      <div className="mx-auto flex min-h-full max-w-md flex-col gap-4 px-4 py-6">
        <h1 id="guide-title" className="text-3xl font-extrabold">⚠️ {g.title}</h1>
        <div className="rounded-xl bg-white/15 px-3 py-2 text-lg font-semibold">{what}</div>
        <ol className="space-y-3">
          {g.steps.map((s, i) => (
            <li key={i} className="flex gap-3 rounded-2xl bg-white p-4 text-xl font-semibold text-ink">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-urgent text-white">{i + 1}</span>
              <span>{fill(s, { time })}</span>
            </li>
          ))}
        </ol>
        {familySees && home.familyName && (
          <div className="rounded-xl bg-white/15 px-3 py-2 text-lg">✓ {fill(UI.familyTold[lang], { name: home.familyName })}</div>
        )}
        <div className="mt-auto grid gap-3 pt-2">
          <a href="tel:108" className={`rounded-2xl py-4 text-center text-2xl font-extrabold ${call ? 'flash bg-white text-urgent ring-4 ring-white' : 'bg-white text-urgent'}`}>📞 {UI.call108[lang]}</a>
          {home.familyPhone && (
            <div className="grid grid-cols-2 gap-3">
              <a href={`tel:+${home.familyPhone}`} className="rounded-2xl bg-white/20 py-3 text-center text-lg font-bold">📞 {fill(UI.callFamily[lang], { name: home.familyName ?? '' })}</a>
              <a href={wa} target="_blank" rel="noreferrer" className="rounded-2xl bg-white/20 py-3 text-center text-lg font-bold">💬 {fill(UI.whatsappFamily[lang], { name: home.familyName ?? '' })}</a>
            </div>
          )}
          <button onClick={onClose} className="rounded-2xl border-2 border-white/60 py-3 text-lg font-bold">{UI.imOk[lang]}</button>
        </div>
      </div>
    </div>
  );
}
