// The first minute with Nadi, by voice: one question per screen, asked out loud, answered out loud (or by tapping).
// "Gujarati" picks the language, the name is spoken, "sugar / BP / both", the family member's name and number, and
// "start" begins the first check. The same screens, without the welcome, are the settings.

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronRight, Droplet, HeartPulse, Mic, Square, Users, Utensils, Volume2 } from 'lucide-react';
import { Aura } from '../components/ui';
import { diary, familyCode, randomId } from '../app/store';
import { canListen, listen, speak, stopSpeaking, type Listening } from '../app/speech';
import { command } from '../lib/checks';
import { LANG_NAME, UI, fill } from '../lib/i18n';
import { tokens } from '../lib/parse';
import { sampleWeek } from '../lib/sample';
import { fixed, template } from '../lib/speech';
import { toLatin } from '../lib/translit';
import type { Home, Lang } from '../lib/types';
import { GREET_SAY, W } from '../lib/words';
import { MicStatus, type MicState } from '../components/MicStatus';

type Step = 'welcome' | 'lang' | 'name' | 'track' | 'family' | 'ready';
const FEATURES = [
  { Icon: Droplet, tone: 'sugar', title: W.featCheck, sub: W.featCheckSub },
  { Icon: Utensils, tone: 'meal', title: W.featFood, sub: W.featFoodSub },
  { Icon: Users, tone: 'bp', title: W.featFamily, sub: W.featFamilySub },
];
const LANGS: { l: Lang; sub: string; mono: string }[] = [
  { l: 'gu', sub: 'Gujarati', mono: 'ગુ' }, { l: 'hi', sub: 'Hindi', mono: 'हि' }, { l: 'en', sub: 'English', mono: 'En' },
];

/** "my name is Ramesh" / "મારું નામ રમેશભાઈ છે" -> the name. */
function nameFrom(said: string): string {
  return said.trim()
    .replace(/^(my name is|i am|i'm|this is|call me)\s+/i, '')
    .replace(/^(મારું નામ|મારુ નામ|હું)\s*/, '').replace(/\s*(છે|છું)[.!]?$/, '')
    .replace(/^(मेरा नाम|मैं)\s*/, '').replace(/\s*(है|हूँ|हूं)[.!।]?$/, '')
    .replace(/[.!?।]+$/, '').trim();
}

function VoiceField({ value, onChange, placeholder, lang, tel }: { value: string; onChange: (v: string) => void; placeholder: string; lang: Lang; tel?: boolean }) {
  const [on, setOn] = useState(false);
  const hear = async () => {
    if (on) return;
    stopSpeaking();
    setOn(true);
    try {
      const said = (await listen(lang, () => {}).done)[0] ?? '';
      if (said) onChange(tel ? said.replace(/[^\d+]/g, '') : nameFrom(said));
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
  const [lang, setLang] = useState<Lang>(existing?.lang ?? 'en');
  const [name, setName] = useState(existing?.name ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [tracks, setTracks] = useState<('sugar' | 'bp')[]>(existing?.tracks ?? ['sugar', 'bp']);
  const [familyName, setFamilyName] = useState(existing?.familyName ?? '');
  const [familyPhone, setFamilyPhone] = useState(existing?.familyPhone ?? '');
  const [touched, setTouched] = useState(!!existing);
  const [phase, setPhase] = useState<MicState>('idle');
  const [heard, setHeard] = useState('');
  const [loop, setLoop] = useState(0);
  const step = order[i];
  const gen = useRef(0);
  const rec = useRef<Listening | null>(null);
  // the listening loop keeps the answer() of the render it started in, so it reads the name through a ref:
  // otherwise "next" after saying a name sees the old, empty name and never moves on
  const nameNow = useRef(name);
  nameNow.current = name;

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
  const next = () => { stopSpeaking(); setTouched(true); setHeard(''); if (i < order.length - 1) setI((x) => x + 1); else { save(); onDone(); } };
  const back = () => { setHeard(''); if (i > 0) setI(i - 1); else if (existing) onDone(); };
  const finish = (first: 'check' | 'sample') => {
    try { sessionStorage.setItem('nadi.met', '1'); } catch { /* private window */ }
    const h = save();
    if (first === 'sample') diary.loadSample(sampleWeek(Date.now(), 7, h.id.slice(-10)));
    onDone(first);
  };
  const toggle = (t: 'sugar' | 'bp') => setTracks((xs) => (xs.includes(t) ? (xs.length > 1 ? xs.filter((x) => x !== t) : xs) : [...xs, t]));

  // the welcome read aloud, in the language of the button tapped (a second tap stops it)
  const [telling, setTelling] = useState<Lang | null>(null);
  const tell = async (l: Lang) => {
    if (telling === l) { stopSpeaking(); setTelling(null); return; }
    setTelling(l);
    await speak([...fixed(W.obWelcome[l]), ...fixed(W.obWelcomeBody[l])], l);
    setTelling((x) => (x === l ? null : x));
  };

  /** What a spoken answer does on each screen; true when the screen is done. */
  function answer(said: string[]): boolean {
    const text = said[0] ?? '';
    const latin = said.map((x) => toLatin(x)).join(' ');
    const cmd = said.map((x) => command(tokens(x))).find(Boolean);
    if (step === 'lang') {
      const l: Lang | null = /gujar|gujrat|ગુજ/.test(latin + text) ? 'gu' : /hindi|हिन|हिंद|હિન્દ|hindee/.test(latin + text) ? 'hi'
        : /english|angrez|angrej|अंग्रेज|અંગ્રેજ/.test(latin + text) ? 'en' : null;
      if (l) { setLang(l); return true; }
      return cmd === 'next';
    }
    if (step === 'name') {
      if (cmd === 'next' && nameNow.current.trim()) return true;
      if (!cmd) { nameNow.current = nameFrom(text); setName(nameNow.current); }
      return false;
    }
    if (step === 'track') {
      // "બંને" comes out of toLatin as "bnne", "બેઉ" as "beu"
      const both = /\b(both|banne|bnne|bane|beu|dono|donon|donu)\b/.test(latin);
      const sugar = /(sugar|shugar|suger|glucose|diabet|dayabit)/.test(latin);
      const bp = /\b(bp|bipi|bi pi)\b|pressure|presar|preshar/.test(latin);
      if (both || (sugar && bp)) { setTracks(['sugar', 'bp']); return true; }
      if (sugar) { setTracks(['sugar']); return true; }
      if (bp) { setTracks(['bp']); return true; }
      return cmd === 'next';
    }
    if (step === 'family') {
      if (cmd === 'next' || /(skip|chhod|chod|pachhi|baad|hamna nahi|abhi nahi)/.test(latin)) return true;
      const d = text.replace(/[^\d]/g, '');
      if (d.length >= 10) setFamilyPhone(d);
      else if (text.trim()) setFamilyName(nameFrom(text));
      return false;
    }
    if (step === 'ready') {
      if (/(sample|namun|namuun|namoon|example|dekh)/.test(latin)) { finish('sample'); return false; }  // "નમૂનો" is "namuuno"
      if (cmd === 'next' || /(start|shuru|check|tapas|janch|jaanch)/.test(latin)) { finish('check'); return false; }
    }
    return false;
  }

  // each question is read aloud, then Nadi listens for the answer (after the first tap: browsers need it)
  useEffect(() => {
    if (!touched || step === 'welcome') return;
    const my = ++gen.current;
    const alive = () => gen.current === my;
    (async () => {
      setPhase('speaking');
      const q = step === 'lang' ? fixed(W.obLang[lang]) : step === 'name' ? fixed(GREET_SAY[lang]) : step === 'track' ? fixed(W.obTrack[lang])
        : step === 'family' ? fixed(W.obFamily[lang]) : [...template(W.obReady[lang], {}), ...fixed(W.obReadyBody[lang])];
      await speak(q, lang);
      if (!alive() || !canListen()) { setPhase('idle'); return; }
      for (let quiet = 0; quiet < 3 && alive();) {
        setPhase('starting');
        setHeard('');
        const l = listen(step === 'lang' ? 'en' : lang, setHeard, () => alive() && setPhase('listening'));
        rec.current = l;
        let said: string[] = [];
        try { said = await l.done; } catch { break; }
        if (!alive()) return;
        if (!said.length) { quiet++; continue; }
        if (answer(said)) { setPhase('idle'); next(); return; }
      }
      if (alive()) setPhase('idle');
    })();
    return () => { gen.current++; rec.current?.stop(); stopSpeaking(); };
  }, [step, touched, loop]);  // eslint-disable-line react-hooks/exhaustive-deps

  const hint = step === 'lang' ? W.hintLang : step === 'name' ? W.hintName : step === 'track' ? W.hintTrack : step === 'family' ? W.hintFamily : W.hintReady;
  const steps = order.filter((s) => s !== 'welcome');
  // the headline in two lines, split at its comma
  const comma = W.obWelcome[lang].indexOf(',');
  const headline = [W.obWelcome[lang].slice(0, comma + 1), W.obWelcome[lang].slice(comma + 1).trim()];

  return (
    <>
      <Aura />
      <main className={`ob ${step === 'welcome' ? 'ob-welcome' : ''}`}>
        {step !== 'welcome' && (
          <div className="row">
            <button className="iconbtn" onClick={back} aria-label={W.back[lang]}><ArrowLeft size={20} /></button>
            <div className="progress grow">{steps.map((s, k) => <i key={s} className={k <= steps.indexOf(step) ? 'on' : ''} />)}</div>
          </div>
        )}

        <div className="body" key={step}>
          {step === 'welcome' && (
            <div className="welcome enter">
              <header className="w-top">
                <span className="w-logo"><HeartPulse size={28} strokeWidth={2.2} /> Nadi</span>
                <select className="w-lang" value={lang} onChange={(e) => { stopSpeaking(); setTelling(null); setLang(e.target.value as Lang); }} aria-label="Language">
                  {LANGS.map(({ l }) => <option key={l} value={l}>{LANG_NAME[l]}</option>)}
                </select>
              </header>
              <div className="w-hero">
                <h1>{headline[0]}<br /><em>{headline[1]}</em></h1>
                <img src="/hero.jpg" alt={W.heroAlt[lang]} width={436} height={528} />
              </div>
              <p className="lede">{W.obWelcomeBody[lang]}</p>
              <div className="hearrow" role="group" aria-label="Listen">
                {([['en', 'Listen'], ['gu', 'સાંભળો'], ['hi', 'सुनिए']] as const).map(([l, label]) => (
                  <button key={l} className={`hear ${(telling ?? lang) === l ? 'on' : ''}`} lang={l} onClick={() => tell(l)} aria-pressed={telling === l}>
                    {telling === l ? <Square size={15} /> : <Volume2 size={17} />} {label}
                  </button>
                ))}
              </div>
              <div className="features">
                {FEATURES.map(({ Icon, tone, title, sub }) => (
                  <button key={tone} className="glass feature" onClick={() => speak([...fixed(title[lang]), ...fixed(sub[lang])], lang)}>
                    <span className={`ic ${tone}`}><Icon size={24} strokeWidth={1.8} /></span>
                    <span className="grow"><b>{title[lang]}</b><small>{sub[lang]}</small></span>
                    <ChevronRight size={19} className="chevy" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 'lang' && (
            <div className="enter">
              <div className="step">1 / {steps.length}</div>
              <h1>{W.obLang[lang]}</h1>
              <div className="choices">
                {LANGS.map(({ l, sub, mono }) => (
                  <button key={l} className={`choice ${lang === l ? 'on' : ''}`} onClick={() => { setLang(l); setTouched(true); }}>
                    <span className="cic">{mono}</span>
                    <span><b>{LANG_NAME[l]}</b><small>{sub}</small></span><span className="tick">{lang === l && <Check size={15} />}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
          {step === 'name' && (
            <div className="enter">
              <div className="step">2 / {steps.length}</div>
              <h1>{W.obName[lang]}</h1>
              <p className="lede">{W.obNameHint[lang]}</p>
              <VoiceField value={name} onChange={setName} placeholder={UI.yourNameHint[lang]} lang={lang} />
            </div>
          )}
          {step === 'track' && (
            <div className="enter">
              <div className="step">3 / {steps.length}</div>
              <h1>{W.obTrack[lang]}</h1>
              <div className="choices">
                <button className={`choice ${tracks.includes('sugar') ? 'on' : ''}`} onClick={() => toggle('sugar')}>
                  <span className="cic"><Droplet size={21} strokeWidth={1.7} /></span><span><b>{W.sugarLong[lang]}</b><small>{W.sugarSub[lang]}</small></span>
                  <span className="tick">{tracks.includes('sugar') && <Check size={15} />}</span>
                </button>
                <button className={`choice ${tracks.includes('bp') ? 'on' : ''}`} onClick={() => toggle('bp')}>
                  <span className="cic bp"><HeartPulse size={21} strokeWidth={1.7} /></span><span><b>{W.bpLong[lang]}</b><small>{W.bpSub[lang]}</small></span>
                  <span className="tick">{tracks.includes('bp') && <Check size={15} />}</span>
                </button>
              </div>
            </div>
          )}
          {step === 'family' && (
            <div className="enter">
              <div className="step">4 / {steps.length}</div>
              <h1>{W.obFamily[lang]}</h1>
              <VoiceField value={familyName} onChange={setFamilyName} placeholder={W.obFamilyName[lang]} lang={lang} />
              <VoiceField value={familyPhone} onChange={setFamilyPhone} placeholder={W.obFamilyPhone[lang]} lang={lang} tel />
              <VoiceField value={phone} onChange={setPhone} placeholder={W.obMyPhone[lang]} lang={lang} tel />
            </div>
          )}
          {step === 'ready' && (
            <div className="enter">
              <div className="hero-mark"><Check size={44} strokeWidth={1.8} /></div>
              <h1>{fill(W.obReady[lang], { name: shortName() })}</h1>
              <p className="lede">{W.obReadyBody[lang]}</p>
              <div className="features">
                <div className="glass feature"><span className="ic"><Droplet size={19} /></span><span><b>{W.featCheck[lang]}</b><small>{W.featCheckSub[lang]}</small></span></div>
                {familyName && <div className="glass feature"><span className="ic bp"><Users size={19} /></span><span><b>{familyName}</b><small>{W.featFamily[lang]}</small></span></div>}
              </div>
            </div>
          )}
        </div>

        <div className="foot">
          {step !== 'welcome' && canListen() && (
            <MicStatus state={phase} heard={heard} hint={hint[lang]} lang={lang} onTap={() => { setTouched(true); setLoop((x) => x + 1); }} />
          )}
          {step === 'ready' ? (
            <>
              <button className="btn primary" onClick={() => finish('check')}>{W.firstCheck[lang]} <ArrowRight size={18} /></button>
              <button className="btn ghost" onClick={() => finish('sample')}>{W.sampleWeek[lang]}</button>
            </>
          ) : (
            <>
              <button className="btn primary" onClick={next}>
                {step === 'welcome' ? W.begin[lang] : existing && i === order.length - 1 ? UI.start[lang] : W.continue[lang]} <ArrowRight size={18} />
              </button>
              {step === 'welcome' && <p className="fine" style={{ textAlign: 'center' }}><Mic size={15} style={{ verticalAlign: -3 }} /> {W.byVoice[lang]}</p>}
              {step === 'family' && !existing && <button className="btn quiet" onClick={next}>{W.skip[lang]}</button>}
            </>
          )}
          {step === 'welcome' && (
            <div className="w-sign">
              <svg viewBox="0 0 150 40" aria-hidden><path d="M2 24h34l7-12 9 22 10-30 8 20h14" /><path d="M104 16c-4-6-14-4-14 4 0 7 9 12 14 16 5-4 14-9 14-16 0-8-10-10-14-4z" /><path d="M126 24h22" /></svg>
              <span>{W.together[lang]}</span>
            </div>
          )}
          <p className="foot-note">{UI.disclaimer[lang]} · {W.voiceCredit[lang]}</p>
        </div>
      </main>
    </>
  );
}
