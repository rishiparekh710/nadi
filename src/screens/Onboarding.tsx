// The first minute with Nadi: one question per screen, each spoken aloud, answers by voice or touch. Welcome,
// language, name, what to keep an eye on, who to tell, and then the first check (or a sample week to explore).
// The same screens, without the welcome, are the settings.

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Droplet, HeartPulse, Mic } from 'lucide-react';
import { Aura, Scene } from '../components/ui';
import { diary, familyCode, randomId } from '../app/store';
import { canListen, listen, speak } from '../app/speech';
import { LANG_NAME, UI, fill } from '../lib/i18n';
import { sampleWeek } from '../lib/sample';
import { fixed, template } from '../lib/speech';
import type { Home, Lang } from '../lib/types';
import { GREET_SAY, W } from '../lib/words';

type Step = 'welcome' | 'lang' | 'name' | 'track' | 'family' | 'ready';
const LANGS: { l: Lang; sub: string }[] = [{ l: 'gu', sub: 'Gujarati' }, { l: 'hi', sub: 'Hindi' }, { l: 'en', sub: 'English' }];

function VoiceField({ value, onChange, placeholder, lang, tel }: { value: string; onChange: (v: string) => void; placeholder: string; lang: Lang; tel?: boolean }) {
  const [on, setOn] = useState(false);
  const hear = async () => {
    if (on) return;
    setOn(true);
    try {
      const said = (await listen(lang, () => {}).done)[0] ?? '';
      if (said) onChange(tel ? said.replace(/[^\d+]/g, '') : said.replace(/[.।]$/, ''));
    } catch { /* typed instead */ }
    setOn(false);
  };
  return (
    <div className="field">
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} inputMode={tel ? 'tel' : undefined} aria-label={placeholder} />
      {canListen() && <button type="button" className={`iconbtn ${on ? 'on' : ''}`} onClick={hear} aria-label="Speak"><Mic size={20} /></button>}
    </div>
  );
}

export function Onboarding({ existing, onDone }: { existing?: Home; onDone: (first?: 'check' | 'sample') => void }) {
  const order: Step[] = existing ? ['lang', 'name', 'track', 'family'] : ['welcome', 'lang', 'name', 'track', 'family', 'ready'];
  const [i, setI] = useState(0);
  const [lang, setLang] = useState<Lang>(existing?.lang ?? 'gu');
  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [tracks, setTracks] = useState<('sugar' | 'bp')[]>(existing?.tracks ?? ['sugar', 'bp']);
  const [familyName, setFamilyName] = useState(existing?.familyName ?? '');
  const [familyPhone, setFamilyPhone] = useState(existing?.familyPhone ?? '');
  const step = order[i];
  const [touched, setTouched] = useState(!!existing);

  // each question is read aloud once the person has touched the screen (browsers need that first tap)
  useEffect(() => {
    if (!touched) return;
    const line = step === 'lang' ? fixed(W.obLang[lang]) : step === 'name' ? fixed(GREET_SAY[lang]) : step === 'track' ? fixed(W.obTrack[lang])
      : step === 'family' ? fixed(W.obFamily[lang]) : step === 'ready' ? [...template(W.obReady[lang], {}), ...fixed(W.obReadyBody[lang])] : [];
    if (line.length) speak(line, lang);
  }, [step, lang, touched]);  // eslint-disable-line react-hooks/exhaustive-deps

  const shortName = () => name.trim() || (lang === 'gu' ? 'બાપુજી' : lang === 'hi' ? 'पापा' : 'Papa');
  const digits = (s: string) => { const d = s.replace(/\D/g, ''); return d.length === 10 ? `91${d}` : d || undefined; };
  const save = () => {
    const home: Home = {
      id: existing?.id ?? randomId('home_', 24), code: existing?.code ?? familyCode(), lang, name: shortName(),
      phone: digits(phone), familyName: familyName.trim() || undefined, familyPhone: digits(familyPhone), tracks,
    };
    diary.setHome(home);
    return home;
  };
  const next = () => { setTouched(true); if (i < order.length - 1) setI(i + 1); else { save(); onDone(); } };
  const back = () => (i > 0 ? setI(i - 1) : existing && onDone());
  const toggle = (t: 'sugar' | 'bp') => setTracks((xs) => (xs.includes(t) ? (xs.length > 1 ? xs.filter((x) => x !== t) : xs) : [...xs, t]));

  return (
    <>
      <Aura />
      <main className="ob">
        {step !== 'welcome' && (
          <div className="row">
            <button className="iconbtn" onClick={back} aria-label={W.back[lang]}><ArrowLeft size={20} /></button>
            <div className="progress grow">{order.filter((s) => s !== 'welcome').map((s, k) => <i key={s} className={k <= order.indexOf(step) - (existing ? 0 : 1) ? 'on' : ''} />)}</div>
          </div>
        )}

        <div className="body" key={step}>
          {step === 'welcome' && (
            <div className="enter">
              <Scene name="hello" lang={lang} className="art hero-art" />
              <div className="eyebrow">Nadi · નાડી · नाड़ी</div>
              <h1>{W.obWelcome.gu}</h1>
              <p className="lede">{W.obWelcomeBody.gu}</p>
              <p className="fine">{W.obWelcome.hi} · {W.obWelcome.en}</p>
            </div>
          )}
          {step === 'lang' && (
            <div className="enter">
              <div className="eyebrow">01</div>
              <h1>{W.obLang[lang]}</h1>
              <div className="choices">
                {LANGS.map(({ l, sub }) => (
                  <button key={l} className={`choice ${lang === l ? 'on' : ''}`} onClick={() => { setLang(l); setTouched(true); }}>
                    <span><b>{LANG_NAME[l]}</b><small>{sub}</small></span><span className="tick">{lang === l && <Check size={15} />}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {step === 'name' && (
            <div className="enter">
              <div className="eyebrow">02</div>
              <h1>{W.obName[lang]}</h1>
              <p className="lede">{W.obNameHint[lang]}</p>
              <VoiceField value={name} onChange={setName} placeholder={UI.yourNameHint[lang]} lang={lang} />
            </div>
          )}
          {step === 'track' && (
            <div className="enter">
              <div className="eyebrow">03</div>
              <h1>{W.obTrack[lang]}</h1>
              <div className="choices">
                <button className={`choice ${tracks.includes('sugar') ? 'on' : ''}`} onClick={() => toggle('sugar')}>
                  <Droplet size={24} strokeWidth={1.5} /><span><b>{W.sugarLong[lang]}</b><small>{W.sugarSub[lang]}</small></span>
                  <span className="tick">{tracks.includes('sugar') && <Check size={15} />}</span>
                </button>
                <button className={`choice ${tracks.includes('bp') ? 'on' : ''}`} onClick={() => toggle('bp')}>
                  <HeartPulse size={24} strokeWidth={1.5} /><span><b>{W.bpLong[lang]}</b><small>{W.bpSub[lang]}</small></span>
                  <span className="tick">{tracks.includes('bp') && <Check size={15} />}</span>
                </button>
              </div>
            </div>
          )}
          {step === 'family' && (
            <div className="enter">
              <div className="eyebrow">04</div>
              <h1>{W.obFamily[lang]}</h1>
              <VoiceField value={familyName} onChange={setFamilyName} placeholder={W.obFamilyName[lang]} lang={lang} />
              <VoiceField value={familyPhone} onChange={setFamilyPhone} placeholder={W.obFamilyPhone[lang]} lang={lang} tel />
              <VoiceField value={phone} onChange={setPhone} placeholder={W.obMyPhone[lang]} lang={lang} tel />
            </div>
          )}
          {step === 'ready' && (
            <div className="enter">
              <Scene name="hello" lang={lang} className="art hero-art" />
              <h1>{fill(W.obReady[lang], { name: shortName() })}</h1>
              <p className="lede">{W.obReadyBody[lang]}</p>
            </div>
          )}
        </div>

        <div className="foot">
          {step === 'ready' ? (
            <>
              <button className="btn primary" onClick={() => { save(); onDone('check'); }}>{W.firstCheck[lang]} <ArrowRight size={18} /></button>
              <button className="btn ghost" onClick={() => { const h = save(); diary.loadSample(sampleWeek(Date.now(), 7, h.id.slice(-10))); onDone('sample'); }}>{W.sampleWeek[lang]}</button>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={next}>
                {step === 'welcome' ? W.begin.gu : existing && i === order.length - 1 ? UI.start[lang] : W.continue[lang]} <ArrowRight size={18} />
              </button>
              {step === 'family' && !existing && <button className="btn quiet" onClick={next}>{W.skip[lang]}</button>}
            </>
          )}
          <p className="foot-note">{UI.disclaimer[lang]} · {W.voiceCredit[lang]}</p>
        </div>
      </main>
    </>
  );
}
