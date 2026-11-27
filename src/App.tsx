import { useDiary } from './app/store';
import { Diary } from './screens/Diary';
import { Family } from './screens/Family';
import { Setup } from './screens/Setup';

export function App() {
  const s = useDiary();
  const family = location.pathname.match(/^\/f\/([A-Za-z0-9]{6,12})\/?$/);
  if (family) return <Family code={family[1].toUpperCase()} />;
  if (!s.home) return <Setup />;
  return <Diary home={s.home} />;
}
