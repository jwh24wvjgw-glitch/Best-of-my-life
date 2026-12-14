import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarDays, Play, Trophy } from 'lucide-react';
import { Card, PageHeader, SectionTitle } from '../components/ui';
import { db, getKV, setKV } from '../lib/db';
import { addDays, plural, todayKey } from '../lib/date';
import { unlockAudio } from '../lib/feedback';
import { lastResult, nextType, PER_WEEK, progressionHint, thisWeekCount, WARMUP, WORKOUTS } from '../lib/workout';
import { WorkoutSession, type Draft } from './workout/Session';
import { History } from './workout/History';

const DRAFT_KEY = 'workoutDraft';

export function WorkoutTab({ onActiveChange }: { onActiveChange: (a: boolean) => void }) {
  const workouts = useLiveQuery(() => db.workouts.toArray(), []) ?? [];
  const [draft, setDraftState] = useState<Draft | null | undefined>(undefined);
  const [chosen, setChosen] = useState<'A' | 'B' | null>(null);
  const today = todayKey();

  useEffect(() => {
    void getKV<Draft>(DRAFT_KEY).then((d) => setDraftState(d ?? null));
  }, []);
  useEffect(() => {
    onActiveChange(!!draft);
    return () => onActiveChange(false);
  }, [draft, onActiveChange]);

  const setDraft = (d: Draft | null) => {
    setDraftState(d);
    void setKV(DRAFT_KEY, d);
  };

  if (draft === undefined) return null;
  if (draft) return <WorkoutSession draft={draft} setDraft={setDraft} workouts={workouts} />;

  const auto = nextType(workouts);
  const type = chosen ?? auto;
  const week = thisWeekCount(workouts, today);
  const trainedToday = workouts.some((w) => w.date === today);
  const trainedYesterday = workouts.some((w) => w.date === addDays(today, -1));
  let advice = 'Сегодня можно тренироваться 💪';
  if (trainedToday) advice = 'Сегодня тренировка уже есть — отдыхай и ешь 🍽';
  else if (week >= PER_WEEK) advice = `На этой неделе уже ${PER_WEEK} тренировки — по плану отдых. Мышцы растут во время восстановления.`;
  else if (trainedYesterday) advice = 'Вчера была тренировка — сегодня лучше день отдыха (это тоже «по плану»).';

  const start = () => {
    unlockAudio();
    const sets: Draft['sets'] = {};
    for (const ex of WORKOUTS[type]) sets[ex.id] = Array(ex.sets).fill(null);
    setDraft({ type, startedAt: Date.now(), step: -1, sets, warm: [], restUntil: null });
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Тренировка" subtitle="Дома: турник + пара гантелей" />

      <Card className="border-brand bg-gradient-to-br from-brand/50 to-surface">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted">Следующая</p>
            <h2 className="text-3xl">День {type === 'A' ? 'А' : 'Б'}</h2>
          </div>
          <div className="text-right">
            <p className="text-xs text-muted">Эта неделя</p>
            <p className="font-display text-2xl">
              {week}/{PER_WEEK}
            </p>
          </div>
        </div>
        <div className="mb-3 flex gap-1.5" aria-hidden>
          {Array.from({ length: PER_WEEK }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < week ? 'bg-accent' : 'bg-line'}`} />
          ))}
        </div>
        <p className="mb-4 flex gap-2 text-sm text-white/85">
          <CalendarDays size={18} className="shrink-0 text-brand-light" />
          {advice}
        </p>
        <div className="mb-3 grid grid-cols-2 gap-2" role="radiogroup" aria-label="Выбор тренировки">
          {(['A', 'B'] as const).map((t) => (
            <button key={t} role="radio" aria-checked={type === t} className={`chip flex-col gap-0 leading-tight ${type === t ? 'border-accent bg-accent/15 text-white' : 'text-muted'}`} onClick={() => setChosen(t)}>
              <span>День {t === 'A' ? 'А' : 'Б'}</span>
              {t === auto && <span className="text-[11px] font-normal opacity-80">по очереди</span>}
            </button>
          ))}
        </div>
        <button className="btn-accent w-full text-lg" onClick={start}>
          <Play size={20} className="fill-white" /> Начать тренировку
        </button>
      </Card>

      <Card>
        <SectionTitle>Разминка · 5 минут</SectionTitle>
        <ul className="list-disc space-y-1 pl-5 text-sm text-white/85">
          {WARMUP.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle>План: день {type === 'A' ? 'А' : 'Б'}</SectionTitle>
        <ul className="divide-y divide-line">
          {WORKOUTS[type].map((ex) => {
            const last = lastResult(workouts, ex.id);
            const hint = progressionHint(ex, last);
            return (
              <li key={ex.id} className="py-2.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-semibold">{ex.name}</span>
                  <span className="shrink-0 font-display text-accent">
                    {ex.sets}×{ex.target}
                  </span>
                </div>
                <p className="text-xs text-muted">
                  {last ? `Прошлый раз: ${last.join(' · ')}${ex.unit === 'sec' ? ' сек' : ''} → цель +${ex.unit === 'sec' ? '5 сек' : '1 повтор'}` : 'Ещё не делал — начни с техники.'}
                </p>
                {hint && <p className="mt-1 text-xs text-accent-soft">💡 {hint}</p>}
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-xs text-muted">3 раза в неделю, А и Б чередуются автоматически. Отдых между подходами — 90 секунд.</p>
      </Card>

      <Card>
        <SectionTitle right={<Trophy size={20} className="text-accent" />}>Рекорды и история</SectionTitle>
        <History workouts={workouts} />
        {workouts.length > 0 && (
          <p className="mt-2 text-xs text-muted">
            Всего {workouts.length} {plural(workouts.length, ['тренировка', 'тренировки', 'тренировок'])}
          </p>
        )}
      </Card>
    </div>
  );
}
