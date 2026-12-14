import { useState } from 'react';
import { Dumbbell, Trash2 } from 'lucide-react';
import { Confirm, Empty } from '../../components/ui';
import { LineChart } from '../../components/LineChart';
import { db, type WorkoutLog } from '../../lib/db';
import { formatShort } from '../../lib/date';
import { bestSet, exerciseById, sortedWorkouts } from '../../lib/workout';

const TRACK = [
  { id: 'pullups', name: 'Подтягивания', color: '#ff5a1f' },
  { id: 'chinups', name: 'Обратный хват', color: '#ffb347' },
  { id: 'pushups', name: 'Отжимания', color: '#4a7bea' },
];

export function History({ workouts }: { workouts: WorkoutLog[] }) {
  const [del, setDel] = useState<WorkoutLog | null>(null);
  if (!workouts.length) return <Empty icon={<Dumbbell size={32} />} text="После первой тренировки здесь появятся рекорды и график." />;
  const sorted = sortedWorkouts(workouts);
  const series = TRACK.map((t) => ({
    name: t.name,
    color: t.color,
    points: sorted
      .map((w, i) => ({ w, i }))
      .filter(({ w }) => w.sets[t.id]?.length)
      .map(({ w, i }) => ({ x: i + 1, y: Math.max(...w.sets[t.id]) })),
  })).filter((s) => s.points.length);
  const maxY = Math.max(5, ...series.flatMap((s) => s.points.map((p) => p.y)));

  return (
    <>
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        {TRACK.map((t) => (
          <div key={t.id} className="rounded-xl bg-surface2 px-1 py-2">
            <p className="truncate text-[11px] text-muted">{t.name}</p>
            <p className="font-display text-xl" style={{ color: t.color }}>
              {bestSet(workouts, t.id) || '—'}
            </p>
          </div>
        ))}
      </div>
      {series.length > 0 && sorted.length > 1 && (
        <>
          <p className="mb-1 text-xs text-muted">Лучший подход по тренировкам</p>
          <LineChart series={series} xMin={1} xMax={Math.max(2, sorted.length)} yMin={0} yMax={Math.ceil(maxY * 1.15)} unit=" повт." height={160} />
        </>
      )}
      <ul className="mt-3 divide-y divide-line">
        {[...sorted].reverse().map((w) => (
          <li key={w.id} className="flex items-start justify-between gap-2 py-2">
            <div className="min-w-0">
              <p className="font-semibold">
                {formatShort(w.date)} · день {w.type === 'A' ? 'А' : 'Б'} <span className="text-xs font-normal text-muted">{Math.round(w.durationSec / 60)} мин</span>
              </p>
              <p className="text-xs text-muted">
                {Object.entries(w.sets)
                  .map(([id, r]) => `${exerciseById(id)?.name ?? id}: ${r.join('/')}`)
                  .join(' · ')}
              </p>
            </div>
            <button className="icon-btn bg-transparent text-muted" aria-label="Удалить тренировку" onClick={() => setDel(w)}>
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>
      <Confirm open={!!del} title="Удалить тренировку?" text={del ? `${formatShort(del.date)}, день ${del.type === 'A' ? 'А' : 'Б'}` : ''} okText="Удалить" danger onOk={() => del?.id && db.workouts.delete(del.id)} onClose={() => setDel(null)} />
    </>
  );
}
