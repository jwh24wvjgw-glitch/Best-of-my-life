import { CalendarCheck, Dumbbell, LineChart, Menu, UtensilsCrossed } from 'lucide-react';
import { vibrate } from '../lib/feedback';

export type Tab = 'today' | 'progress' | 'workout' | 'food' | 'more';

const TABS: { id: Tab; label: string; Icon: typeof Menu }[] = [
  { id: 'today', label: 'Сегодня', Icon: CalendarCheck },
  { id: 'progress', label: 'Прогресс', Icon: LineChart },
  { id: 'workout', label: 'Тренировка', Icon: Dumbbell },
  { id: 'food', label: 'Питание', Icon: UtensilsCrossed },
  { id: 'more', label: 'Ещё', Icon: Menu },
];

export function BottomNav({ tab, onChange }: { tab: Tab; onChange: (t: Tab) => void }) {
  return (
    <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/90 backdrop-blur-lg" aria-label="Разделы">
      <ul className="mx-auto flex max-w-lg" style={{ paddingLeft: 'env(safe-area-inset-left)', paddingRight: 'env(safe-area-inset-right)' }}>
        {TABS.map(({ id, label, Icon }) => {
          const active = tab === id;
          return (
            <li key={id} className="flex-1">
              <button
                className={`flex min-h-16 w-full flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${active ? 'text-accent' : 'text-muted'}`}
                aria-current={active ? 'page' : undefined}
                onClick={() => {
                  if (!active) vibrate(8);
                  onChange(id);
                }}
              >
                <span className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${active ? 'bg-accent/15' : ''}`}>
                  <Icon size={22} strokeWidth={active ? 2.4 : 2} />
                </span>
                <span className="max-w-full truncate px-0.5">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
