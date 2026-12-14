import { useEffect, useMemo, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Card, SectionTitle } from '../../components/ui';
import { db, useSettings } from '../../lib/db';
import { addDays, diffDays, formatShort, MONTHS_SHORT, parseKey, startOfWeek, todayKey, WEEKDAYS_SHORT } from '../../lib/date';
import { doneCount } from '../../lib/stats';

const CELL = 18;
const GAP = 4;

function color(done: number, total: number, threshold: number): string {
  if (done <= 0) return 'var(--color-surface2)';
  if (done >= Math.min(threshold, total)) return done >= total ? '#ff5a1f' : '#e2551f';
  const r = done / Math.max(1, threshold);
  if (r < 0.34) return 'rgba(255,90,31,.22)';
  if (r < 0.67) return 'rgba(255,90,31,.4)';
  return 'rgba(255,90,31,.6)';
}

export function Heatmap({ openDay }: { openDay: (d: string) => void }) {
  const s = useSettings();
  const days = useLiveQuery(() => db.days.toArray(), []) ?? [];
  const map = useMemo(() => new Map(days.map((d) => [d.date, d])), [days]);
  const today = todayKey();
  const first = startOfWeek(s.startDate);
  const weeks = Math.ceil((diffDays(s.finishDate, first) + 1) / 7);
  const scroller = useRef<HTMLDivElement>(null);

  // прокрутить к текущей неделе
  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const w = Math.floor(diffDays(today, first) / 7);
    el.scrollLeft = Math.max(0, w * (CELL + GAP) - el.clientWidth / 2);
  }, [today, first]);

  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)));
  let counted = 0;
  let tracked = 0;
  for (const [k, d] of map) {
    if (k < s.startDate || k > s.finishDate) continue;
    const n = doneCount(d, s.habits);
    if (n > 0) tracked++;
    if (n >= Math.min(s.threshold, s.habits.length)) counted++;
  }

  return (
    <Card>
      <SectionTitle right={<span className="text-sm text-muted">засчитано {counted}</span>}>Карта дней</SectionTitle>
      <div className="flex gap-1.5">
        <div className="flex shrink-0 flex-col pt-5" style={{ gap: GAP }} aria-hidden>
          {WEEKDAYS_SHORT.map((w, i) => (
            <span key={w} className="text-[10px] leading-none text-muted" style={{ height: CELL, lineHeight: `${CELL}px`, visibility: i % 2 ? 'hidden' : 'visible' }}>
              {w}
            </span>
          ))}
        </div>
        <div ref={scroller} className="no-scrollbar overflow-x-auto pb-1">
          <div className="flex" style={{ gap: GAP }}>
            {cols.map((col, w) => {
              const m = parseKey(col[0]).getMonth();
              const prevM = w > 0 ? parseKey(cols[w - 1][0]).getMonth() : -1;
              return (
                <div key={w} className="flex flex-col" style={{ gap: GAP }}>
                  <span className="h-4 whitespace-nowrap text-[10px] leading-4 text-muted" style={{ width: CELL }}>
                    {m !== prevM ? MONTHS_SHORT[m] : ''}
                  </span>
                  {col.map((k) => {
                    const inRange = k >= s.startDate && k <= s.finishDate;
                    if (!inRange) return <span key={k} style={{ width: CELL, height: CELL }} />;
                    const future = k > today;
                    const n = doneCount(map.get(k), s.habits);
                    return (
                      <button
                        key={k}
                        disabled={future}
                        onClick={() => openDay(k)}
                        aria-label={`${formatShort(k)}: ${n} из ${s.habits.length}`}
                        title={`${formatShort(k)}: ${n}/${s.habits.length}`}
                        className={`rounded-[4px] transition active:scale-90 ${k === today ? 'ring-2 ring-white' : ''} ${k === s.finishDate ? 'ring-2 ring-brand-light' : ''}`}
                        style={{
                          width: CELL,
                          height: CELL,
                          background: future ? 'transparent' : color(n, s.habits.length, s.threshold),
                          border: future ? '1px solid var(--color-line)' : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>Нажми на день, чтобы открыть его</span>
        <span className="inline-flex items-center gap-1">
          меньше
          {[0, 1, 3, 5, s.threshold].map((n) => (
            <span key={n} className="inline-block h-3 w-3 rounded-[3px]" style={{ background: color(n, s.habits.length, s.threshold) }} />
          ))}
          больше
        </span>
      </div>
      {tracked === 0 && <p className="mt-2 text-sm text-muted">Пока пусто — отметь привычки на вкладке «Сегодня», и клетки загорятся.</p>}
    </Card>
  );
}
