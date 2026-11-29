import { useEffect, useState } from 'react';
import { GuideSheet } from './components/GuideSheet';
import { useDiary } from './app/store';
import { alarms, useAlarm } from './app/talk';
import { stopSpeaking } from './app/speech';
import type { CheckKind } from './lib/checks';
import { Check } from './screens/Check';
import { Family } from './screens/Family';
import { Home } from './screens/Home';
import { Setup } from './screens/Setup';

type View = { name: 'home' } | { name: 'check'; kind: CheckKind } | { name: 'settings' };

export function App() {
  const s = useDiary();
  const alarm = useAlarm();
  const [view, setView] = useState<View>({ name: 'home' });
  const [sarvam, setSarvam] = useState(false);
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then((c) => setSarvam(!!c.stt?.sarvam)).catch(() => {}); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view]);

  const family = location.pathname.match(/^\/f\/([A-Za-z0-9]{6,12})\/?$/);
  if (family) return <Family code={family[1].toUpperCase()} />;
  if (!s.home) return <Setup />;
  const home = s.home;
  const goHome = () => { stopSpeaking(); setView({ name: 'home' }); };

  return (
    <>
      {view.name === 'home' && <Home home={home} sarvam={sarvam} onCheck={(kind) => setView({ name: 'check', kind })} onSettings={() => setView({ name: 'settings' })} />}
      {view.name === 'check' && <Check key={view.kind} kind={view.kind} home={home} onDone={goHome} />}
      {view.name === 'settings' && <Setup existing={home} onDone={goHome} />}
      {alarm && <GuideSheet guide={alarm.guide} lang={home.lang} home={home} what={alarm.what} familySees={!!home.familyName}
        onClose={() => { stopSpeaking(); alarms.set(null); }} />}
    </>
  );
}
