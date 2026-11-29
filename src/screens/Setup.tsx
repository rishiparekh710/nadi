// First run: language (big buttons in their own scripts, and it greets you out loud), your name and who gets the
// alerts. Names can be spoken instead of typed. Twenty seconds.

import { useState } from 'react';
import { LANG_NAME, UI } from '../lib/i18n';
import type { Home, Lang } from '../lib/types';
import { diary, familyCode, randomId } from '../app/store';
import { canListen, listen, speak } from '../app/speech';
import { sampleWeek } from '../lib/sample';
import { Scene, Sky } from '../components/bits';

const GREET: Record<Lang, string> = {
  gu: 'નમસ્તે! હું તબિયત. તમારું નામ શું છે?',
  hi: 'नमस्ते! मैं तबीयत. आपका नाम क्या है?',
  en: 'Namaste! I am Tabiyat. What is your name?',
};

function SpokenInput({ value, onChange, placeholder, lang, inputMode }: {
  value: string; onChange: (v: string) => void; placeholder: string; lang: Lang; inputMode?: 'tel';
}) {
  const [on, setOn] = useState(false);
  const hear = async () => {
    if (!canListen() || on) return;
    setOn(true);
    try {
      const said = await listen(lang, () => {}).done;
      const text = said[0] ?? '';
      if (text) onChange(inputMode === 'tel' ? text.replace(/[^\d+]/g, '') : text.replace(/[.।]$/, ''));
    } catch { /* typed instead */ }
    setOn(false);
  };
  return (
    <div className="row" style={{ marginTop: 6 }}>
      <input className="grow" style={{ marginTop: 0 }} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} inputMode={inputMode} />
      {canListen() && <button type="button" className="icon" onClick={hear} aria-label="Speak" style={on ? { background: '#B83A2E', color: '#fff' } : undefined}>🎙️</button>}
    </div>
  );
}

export function Setup({ existing, onDone }: { existing?: Home; onDone?: () => void }) {
  const [lang, setLang] = useState<Lang | null>(existing?.lang ?? null);
  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [familyName, setFamilyName] = useState(existing?.familyName ?? '');
  const [familyPhone, setFamilyPhone] = useState(existing?.familyPhone ?? '');

  const pick = (l: Lang) => { setLang(l); speak(GREET[l], l); };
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
    if (withSample) diary.loadSample(sampleWeek(Date.now(), 7, randomId('', 10)));
    onDone?.();
  };

  const l = lang ?? 'gu';
  return (
    <>
      <Sky />
      <main className="app bottom">
        <div className="sheet hero">
          <Scene name="hello" lang={l} className="art" />
          <h1>{lang ? UI.app[lang] : 'તબિયત · तबीयत · Tabiyat'}</h1>
          <p className="muted">{UI.tagline[l]}</p>
          <p className="eyebrow" style={{ marginTop: 14 }}>{lang ? UI.chooseLang[lang] : 'ભાષા · भाषा · Language'}</p>
          <div className="langs">
            {(['gu', 'hi', 'en'] as Lang[]).map((x) => (
              <button key={x} className={lang === x ? 'on' : ''} onClick={() => pick(x)}>{LANG_NAME[x]}</button>
            ))}
          </div>
        </div>

        {lang && (
          <form className="sheet" onSubmit={(e) => { e.preventDefault(); save(false); }}>
            <label className="f">{UI.yourName[lang]}
              <SpokenInput value={name} onChange={setName} placeholder={UI.yourNameHint[lang]} lang={lang} />
            </label>
            <label className="f">📞
              <SpokenInput value={phone} onChange={setPhone} placeholder="98765 43210" lang={lang} inputMode="tel" />
            </label>
            <label className="f">👨‍👩‍👦 {UI.whoToTell[lang]}
              <SpokenInput value={familyName} onChange={setFamilyName} placeholder={UI.familyNameHint[lang]} lang={lang} />
              <SpokenInput value={familyPhone} onChange={setFamilyPhone} placeholder={`💬 ${UI.familyPhoneHint[lang]}`} lang={lang} inputMode="tel" />
            </label>
            <button className="btn primary" type="submit">{UI.start[lang]}</button>
            {!existing && <button className="btn" type="button" onClick={() => save(true)}>{UI.sample[lang]}</button>}
            <p className="fine" style={{ textAlign: 'center' }}>{UI.disclaimer[lang]}</p>
          </form>
        )}
      </main>
    </>
  );
}
