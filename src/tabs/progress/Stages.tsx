import { Card, SectionTitle } from '../../components/ui';
import { todayKey } from '../../lib/date';
import { useSettings } from '../../lib/db';

const STAGES = [
  { from: '12', title: 'Режим и техника', period: 'Декабрь – январь', text: 'Встаём вовремя, едим 4–5 раз, учим технику упражнений.' },
  { from: '02', title: 'Рост', period: 'Февраль – март', text: 'Добавляем повторы и вес, ~3000 ккал каждый день.' },
  { from: '04', title: 'Форма', period: 'Апрель – май', text: 'Держим режим, медленнее повторы, больше качества.' },
  { from: 'end', title: 'Фото после', period: '1 июня', text: 'Финальное фото и замеры. Сравни с первым днём.' },
];

export function currentStage(today: string, finish: string): number {
  if (today >= finish) return 3;
  const m = Number(today.slice(5, 7));
  if (m === 2 || m === 3) return 1;
  if (m === 4 || m === 5) return 2;
  return 0;
}

export function Stages() {
  const s = useSettings();
  const cur = currentStage(todayKey(), s.finishDate);
  return (
    <Card>
      <SectionTitle>Этапы</SectionTitle>
      <ol className="relative space-y-3">
        {STAGES.map((st, i) => {
          const active = i === cur;
          const past = i < cur;
          return (
            <li
              key={st.title}
              className={`flex gap-3 rounded-xl border p-3 transition ${active ? 'border-accent bg-accent/10' : 'border-line'} ${past ? 'opacity-60' : ''}`}
              aria-current={active ? 'step' : undefined}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display ${
                  active ? 'bg-accent text-white' : past ? 'bg-ok/20 text-ok' : 'bg-surface2 text-muted'
                }`}
              >
                {past ? '✓' : i + 1}
              </span>
              <div className="min-w-0">
                <p className="font-bold">
                  {st.title} {active && <span className="ml-1 rounded-full bg-accent px-2 py-0.5 text-[11px] align-middle">сейчас</span>}
                </p>
                <p className="text-xs text-muted">{st.period}</p>
                <p className="mt-1 text-sm text-white/80">{st.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
