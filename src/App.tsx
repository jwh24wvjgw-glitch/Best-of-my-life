import { useEffect, useRef, useState } from 'react';
import { BottomNav, type Tab } from './components/BottomNav';
import { TodayTab } from './tabs/Today';
import { ProgressTab } from './tabs/Progress';
import { WorkoutTab } from './tabs/Workout';
import { FoodTab } from './tabs/Food';
import { MoreTab } from './tabs/More';
import { useSettings } from './lib/db';
import { todayKey } from './lib/date';
import { startReminderLoop } from './lib/reminders';

export default function App() {
  const [tab, setTabState] = useState<Tab>(() => (sessionStorage.getItem('nz-tab') as Tab) || 'today');
  const [day, setDay] = useState(todayKey());
  const [workoutActive, setWorkoutActive] = useState(false);
  const settings = useSettings();
  const remRef = useRef(settings.reminders);
  remRef.current = settings.reminders;

  const setTab = (t: Tab) => {
    setTabState(t);
    sessionStorage.setItem('nz-tab', t);
    window.scrollTo({ top: 0 });
  };

  useEffect(() => startReminderLoop(() => remRef.current), []);

  // Если приложение было открыто вчера и вернулись сегодня — перескочить на новый день
  useEffect(() => {
    let last = todayKey();
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      const now = todayKey();
      if (now !== last) {
        setDay((d) => (d === last ? now : d));
        last = now;
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  return (
    <div className="min-h-full">
      <main className="pt-safe px-safe mx-auto max-w-lg" style={{ paddingBottom: workoutActive ? 24 : 'calc(env(safe-area-inset-bottom) + 96px)' }}>
        {tab === 'today' && <TodayTab day={day} setDay={setDay} />}
        {tab === 'progress' && (
          <ProgressTab
            openDay={(d) => {
              setDay(d);
              setTab('today');
            }}
          />
        )}
        {tab === 'workout' && <WorkoutTab onActiveChange={setWorkoutActive} />}
        {tab === 'food' && <FoodTab />}
        {tab === 'more' && <MoreTab />}
      </main>
      {!workoutActive && <BottomNav tab={tab} onChange={setTab} />}
    </div>
  );
}
