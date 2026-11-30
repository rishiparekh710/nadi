import { useEffect, useState } from 'react';
import { ChartLine, House, Mic, Users, Utensils } from 'lucide-react';
import { GuideSheet } from './components/GuideSheet';
import { Intro } from './components/Intro';
import { CareSheet, careSheet, useCareSheet } from './components/Care';
import { useDiary } from './app/store';
import { alarms, useAlarm } from './app/talk';
import { stopSpeaking } from './app/speech';
import { doctorSummary, type AdviceAction } from './lib/advice';
import type { CheckKind } from './lib/checks';
import { W } from './lib/words';
import { Check } from './screens/Check';
import { Family } from './screens/Family';
import { FamilyTab } from './screens/FamilyTab';
import { Food } from './screens/Food';
import { Onboarding } from './screens/Onboarding';
import { Today } from './screens/Today';
import { Trends } from './screens/Trends';
import { VoiceSheet } from './screens/VoiceSheet';

type Tab = 'today' | 'food' | 'trends' | 'family';
type View = { name: 'tabs' } | { name: 'check'; kind: CheckKind } | { name: 'settings' };

export function App() {
  const s = useDiary();
  const alarm = useAlarm();
  const care = useCareSheet();
  const [tab, setTab] = useState<Tab>('today');
  const [view, setView] = useState<View>({ name: 'tabs' });
  const [voice, setVoice] = useState<{ hint?: string } | null>(null);
  const [sarvam, setSarvam] = useState(false);
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then((c) => setSarvam(!!c.stt?.sarvam)).catch(() => {}); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view, tab]);
  useEffect(() => { document.documentElement.lang = s.home?.lang ?? 'en'; }, [s.home?.lang]);

  const family = location.pathname.match(/^\/f\/([A-Za-z0-9]{6,12})\/?$/);
  if (family) return <Family code={family[1].toUpperCase()} />;
  if (!s.home) return <><Onboarding onDone={(first) => { if (first === 'check') setView({ name: 'check', kind: 'sugar' }); }} /><Intro lang="en" returning={false} /></>;
  const home = s.home;
  const lang = home.lang;
  const back = () => { stopSpeaking(); setView({ name: 'tabs' }); };
  const act = (a: AdviceAction) => {
    if (a === 'check_sugar') setView({ name: 'check', kind: 'sugar' });
    else if (a === 'check_bp') setView({ name: 'check', kind: 'bp' });
    else if (a === 'speak') setVoice({});
    else if (a === 'share_doctor') window.open(`https://wa.me/?text=${encodeURIComponent(doctorSummary(s.entries, home.name, lang))}`, '_blank');
  };

  if (view.name === 'settings') return <Onboarding existing={home} onDone={back} />;

  const tabs: { id: Tab; icon: typeof House; label: string }[] = [
    { id: 'today', icon: House, label: W.today[lang] }, { id: 'food', icon: Utensils, label: W.food[lang] },
    { id: 'trends', icon: ChartLine, label: W.trends[lang] }, { id: 'family', icon: Users, label: W.family[lang] },
  ];

  return (
    <>
      {view.name === 'check' ? <Check key={view.kind} kind={view.kind} home={home} onDone={back} onAction={(a) => { back(); act(a); }} /> : (
        <>
          {tab === 'today' && <Today home={home} onCheck={(kind) => setView({ name: 'check', kind })} onSettings={() => setView({ name: 'settings' })} onAction={act} onSpeak={() => setVoice({})} />}
          {tab === 'food' && <Food home={home} onSay={() => setVoice({ hint: W.sayMealHint[lang] })} onAction={act} />}
          {tab === 'trends' && <Trends home={home} />}
          {tab === 'family' && <FamilyTab home={home} />}
          <nav className="tabbar glass" aria-label="Nadi">
            {tabs.slice(0, 2).map((t) => <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)} aria-current={tab === t.id}><t.icon size={22} strokeWidth={1.6} />{t.label}</button>)}
            <button className="fab" onClick={() => setVoice({})} aria-label={W.speak[lang]}><Mic size={28} strokeWidth={1.7} /></button>
            {tabs.slice(2).map((t) => <button key={t.id} className={`tab ${tab === t.id ? 'on' : ''}`} onClick={() => setTab(t.id)} aria-current={tab === t.id}><t.icon size={22} strokeWidth={1.6} />{t.label}</button>)}
          </nav>
        </>
      )}
      {voice && <VoiceSheet home={home} sarvam={sarvam} hint={voice.hint} onClose={() => { stopSpeaking(); setVoice(null); }} onAction={act} />}
      {alarm && <GuideSheet guide={alarm.guide} lang={lang} home={home} what={alarm.what} familySees={!!home.familyName}
        onClose={() => { stopSpeaking(); alarms.set(null); }} />}
      <Intro lang={lang} returning />
      {care && <CareSheet level={care} lang={lang} onClose={() => careSheet.set(null)} />}
    </>
  );
}
