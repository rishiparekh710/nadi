// First run: language (big buttons in their own scripts), your name, and who gets the alerts. Twenty seconds.

import { useState } from 'react';
import { LANG_NAME, UI } from '../lib/i18n';
import type { Home, Lang } from '../lib/types';
import { diary, familyCode, randomId } from '../app/store';
import { sampleWeek } from '../lib/sample';

export function Setup({ existing, onDone }: { existing?: Home; onDone?: () => void }) {
  const [lang, setLang] = useState<Lang | null>(existing?.lang ?? null);
  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [familyName, setFamilyName] = useState(existing?.familyName ?? '');
  const [familyPhone, setFamilyPhone] = useState(existing?.familyPhone ?? '');

  const digits = (s: string) => {
    const d = s.replace(/\D/g, '');
    return d.length === 10 ? `91${d}` : d || undefined;  // an Indian mobile without +91
  };
  const save = (withSample: boolean) => {
    if (!lang) return;
    const home: Home = {
      id: existing?.id ?? randomId('home_', 24), code: existing?.code ?? familyCode(), lang,
      name: name.trim() || (lang === 'gu' ? 'બાપુજી' : lang === 'hi' ? 'पापा' : 'Papa'),
      phone: digits(phone), familyName: familyName.trim() || undefined, familyPhone: digits(familyPhone),
    };
    diary.setHome(home);
    if (withSample) diary.loadSample(sampleWeek());
    onDone?.();
  };

  const field = 'w-full rounded-xl border-2 border-stone-300 bg-white px-4 py-3 text-xl focus:border-brand focus:outline-none';
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-6 px-4 py-8">
      <header className="text-center">
        <img src="/icon.svg" alt="" className="mx-auto h-20 w-20" />
        <h1 className="mt-3 text-4xl font-extrabold text-brand">{lang ? UI.app[lang] : 'તબિયત · तबीयत · Tabiyat'}</h1>
        <p className="mt-1 text-lg text-muted">{UI.tagline[lang ?? 'gu']}</p>
      </header>

      <section>
        <h2 className="mb-2 text-lg font-bold">{lang ? UI.chooseLang[lang] : 'ભાષા · भाषा · Language'}</h2>
        <div className="grid grid-cols-3 gap-3">
          {(['gu', 'hi', 'en'] as Lang[]).map((l) => (
            <button key={l} onClick={() => setLang(l)}
              className={`rounded-2xl py-5 text-xl font-bold ring-2 ${lang === l ? 'bg-brand text-white ring-brand' : 'bg-white ring-stone-300'}`}>
              {LANG_NAME[l]}
            </button>
          ))}
        </div>
      </section>

      {lang && (
        <>
          <label className="block">
            <span className="mb-2 block text-lg font-bold">{UI.yourName[lang]}</span>
            <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder={UI.yourNameHint[lang]} autoComplete="name" />
            <input className={`${field} mt-2`} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="📞" inputMode="tel" autoComplete="tel" />
          </label>
          <label className="block">
            <span className="mb-2 block text-lg font-bold">👨‍👩‍👦 {UI.whoToTell[lang]}</span>
            <input className={field} value={familyName} onChange={(e) => setFamilyName(e.target.value)} placeholder={UI.familyNameHint[lang]} />
            <input className={`${field} mt-2`} value={familyPhone} onChange={(e) => setFamilyPhone(e.target.value)} placeholder={`💬 ${UI.familyPhoneHint[lang]}`} inputMode="tel" />
          </label>
          <div className="mt-auto grid gap-3">
            <button onClick={() => save(false)} className="rounded-2xl bg-brand py-4 text-2xl font-extrabold text-white">{UI.start[lang]}</button>
            {!existing && <button onClick={() => save(true)} className="rounded-2xl py-3 text-lg font-semibold text-brand ring-2 ring-brand/40">{UI.sample[lang]}</button>}
          </div>
        </>
      )}
      <p className="text-center text-sm text-muted">{UI.disclaimer[lang ?? 'gu']}</p>
    </main>
  );
}
