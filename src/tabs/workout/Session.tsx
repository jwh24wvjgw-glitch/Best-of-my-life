import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Minus, Pause, Play, Plus, Timer, Trophy, X } from 'lucide-react';
import { Confirm } from '../../components/ui';
import { db, getSettings, type WorkoutLog } from '../../lib/db';
import { todayKey } from '../../lib/date';
import { beep, celebrate, unlockAudio, vibrate } from '../../lib/feedback';
import { changeDay } from '../../lib/dayActions';
import { bestSet, goalFor, lastResult, progressionHint, REST_SEC, WARMUP, WORKOUTS, type Exercise } from '../../lib/workout';
import { showNotification } from '../../lib/reminders';

export interface Draft {
  type: 'A' | 'B';
  startedAt: number;
  step: number; // -1 разминка, 0..n-1 упражнения, n — итог
  sets: Record<string, (number | null)[]>;
  warm: number[];
  restUntil: number | null;
}

export function WorkoutSession({ draft, setDraft, workouts }: { draft: Draft; setDraft: (d: Draft | null) => void; workouts: WorkoutLog[] }) {
  const plan = WORKOUTS[draft.type];
  const [cancel, setCancel] = useState(false);
  const step = draft.step;
  const up = (patch: Partial<Draft>) => setDraft({ ...draft, ...patch });
  const go = (s: number) => {
    up({ step: s, restUntil: null });
    window.scrollTo({ top: 0 });
  };
  const title = `День ${draft.type === 'A' ? 'А' : 'Б'}`;

  return (
    <div className="anim-in">
      <div className="mb-3 flex items-center gap-2">
        <button className="icon-btn" aria-label="Прервать тренировку" onClick={() => setCancel(true)}>
          <X />
        </button>
        <div className="flex-1">
          <p className="font-display text-lg leading-tight">{title}</p>
          <p className="text-xs text-muted">{step < 0 ? 'Разминка' : step < plan.length ? `Упражнение ${step + 1} из ${plan.length}` : 'Итог'}</p>
        </div>
        <Elapsed since={draft.startedAt} />
      </div>
      <div className="mb-4 flex gap-1" aria-hidden>
        {[-1, ...plan.map((_, i) => i)].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < step ? 'bg-accent' : i === step ? 'bg-white' : 'bg-line'}`} />
        ))}
      </div>

      {step < 0 && <Warmup draft={draft} up={up} onNext={() => go(0)} />}
      {step >= 0 && step < plan.length && (
        <ExerciseStep key={plan[step].id} ex={plan[step]} draft={draft} up={up} workouts={workouts} onPrev={() => go(step - 1)} onNext={() => go(step + 1)} isLast={step === plan.length - 1} />
      )}
      {step >= plan.length && <Summary draft={draft} workouts={workouts} onBack={() => go(plan.length - 1)} onDone={() => setDraft(null)} />}

      <Confirm
        open={cancel}
        title="Прервать тренировку?"
        text="Введённые подходы не сохранятся."
        okText="Прервать"
        danger
        onOk={() => setDraft(null)}
        onClose={() => setCancel(false)}
      />
    </div>
  );
}

function Elapsed({ since }: { since: number }) {
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);
  const s = Math.floor((Date.now() - since) / 1000);
  return (
    <span className="rounded-lg bg-surface2 px-2.5 py-1.5 font-mono text-sm tabular-nums">
      {Math.floor(s / 60)}:{String(s % 60).padStart(2, '0')}
    </span>
  );
}

function Warmup({ draft, up, onNext }: { draft: Draft; up: (p: Partial<Draft>) => void; onNext: () => void }) {
  return (
    <div className="card">
      <h2 className="mb-1 text-2xl">Разминка</h2>
      <p className="mb-4 text-sm text-muted">5 минут. Отметь, что сделал — это защищает суставы.</p>
      <ul className="mb-5 space-y-2">
        {WARMUP.map((w, i) => {
          const on = draft.warm.includes(i);
          return (
            <li key={w}>
              <button
                aria-pressed={on}
                onClick={() => {
                  vibrate(10);
                  up({ warm: on ? draft.warm.filter((x) => x !== i) : [...draft.warm, i] });
                }}
                className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 text-left transition active:scale-[0.98] ${on ? 'border-accent/40 bg-accent/10' : 'border-line bg-surface2/60'}`}
              >
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 ${on ? 'border-accent bg-accent' : 'border-muted/50'}`}>{on && <Check size={18} strokeWidth={3} />}</span>
                <span className="text-[15px]">{w}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <button className="btn-accent w-full" onClick={onNext}>
        К упражнениям <ChevronRight size={20} />
      </button>
    </div>
  );
}

function ExerciseStep({
  ex,
  draft,
  up,
  workouts,
  onPrev,
  onNext,
  isLast,
}: {
  ex: Exercise;
  draft: Draft;
  up: (p: Partial<Draft>) => void;
  workouts: WorkoutLog[];
  onPrev: () => void;
  onNext: () => void;
  isLast: boolean;
}) {
  const sets = draft.sets[ex.id] ?? Array(ex.sets).fill(null);
  const last = lastResult(workouts, ex.id);
  const firstEmpty = sets.findIndex((x) => x == null);
  const [active, setActive] = useState(firstEmpty === -1 ? sets.length - 1 : firstEmpty);
  const goal = goalFor(ex, last, active);
  const [val, setVal] = useState<number>(sets[active] ?? goal ?? (ex.unit === 'sec' ? 30 : 8));
  const hint = progressionHint(ex, last);
  const step = ex.unit === 'sec' ? 5 : 1;
  const unit = ex.unit === 'sec' ? 'сек' : ex.perSide ? 'на ногу' : 'повт.';
  const allDone = sets.every((x) => x != null);

  const selectSet = (i: number) => {
    setActive(i);
    setVal(sets[i] ?? goalFor(ex, last, i) ?? val);
  };

  const logSet = () => {
    unlockAudio();
    const next = [...sets];
    next[active] = val;
    const nextIdx = next.findIndex((x) => x == null);
    vibrate(20);
    up({ sets: { ...draft.sets, [ex.id]: next }, restUntil: nextIdx !== -1 || !isLast ? Date.now() + REST_SEC * 1000 : null });
    if (nextIdx !== -1) {
      setActive(nextIdx);
      setVal(goalFor(ex, last, nextIdx) ?? val);
    }
  };

  return (
    <>
      <div className="card">
        <p className="font-display text-accent">
          {ex.sets} × {ex.target}
        </p>
        <h2 className="mb-2 text-2xl leading-tight">{ex.name}</h2>
        {ex.tip && <p className="mb-2 text-sm text-white/80">{ex.tip}</p>}
        <p className="text-sm text-muted">
          {last ? (
            <>
              Прошлый раз: <b className="text-white">{last.join(' · ')}</b> → цель <b className="text-accent">+{ex.unit === 'sec' ? '5 сек' : '1'}</b>
            </>
          ) : (
            'Первый раз — главное техника.'
          )}
        </p>
        {hint && <p className="mt-2 rounded-xl bg-accent/10 px-3 py-2 text-sm text-accent-soft">💡 {hint}</p>}

        <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${sets.length}, minmax(0,1fr))` }} role="tablist" aria-label="Подходы">
          {sets.map((r, i) => (
            <button
              key={i}
              role="tab"
              aria-selected={i === active}
              onClick={() => selectSet(i)}
              className={`flex min-h-14 flex-col items-center justify-center rounded-xl border text-xs transition ${
                i === active ? 'border-white bg-surface2' : r != null ? 'border-accent/40 bg-accent/10' : 'border-line'
              }`}
            >
              <span className="text-muted">Подход {i + 1}</span>
              <span className="font-display text-base">{r ?? '—'}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 flex items-center justify-center gap-4">
          <button className="icon-btn h-16 w-16 rounded-2xl" aria-label="Меньше" onClick={() => setVal(Math.max(0, val - step))}>
            <Minus size={28} />
          </button>
          <div className="min-w-24 text-center">
            <input
              className="w-24 bg-transparent text-center font-display text-6xl leading-none text-white focus:outline-none"
              inputMode="numeric"
              value={val}
              aria-label={`Подход ${active + 1}, ${unit}`}
              onChange={(e) => setVal(Math.min(999, Number(e.target.value.replace(/\D/g, '')) || 0))}
            />
            <p className="text-xs text-muted">
              {unit}
              {goalFor(ex, last, active) != null && ` · цель ${goalFor(ex, last, active)}`}
            </p>
          </div>
          <button className="icon-btn h-16 w-16 rounded-2xl" aria-label="Больше" onClick={() => setVal(val + step)}>
            <Plus size={28} />
          </button>
        </div>
        {ex.unit === 'sec' && <Stopwatch onStop={(s) => setVal(s)} />}

        <button className="btn-accent mt-5 w-full text-lg" onClick={logSet}>
          <Check size={22} /> {sets[active] != null ? 'Исправить подход' : `Записать подход ${active + 1}`}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <button className="btn-ghost" onClick={onPrev}>
          <ChevronLeft size={20} /> Назад
        </button>
        <button className={allDone ? 'btn-accent' : 'btn-ghost'} onClick={onNext}>
          {isLast ? 'Итог' : 'Дальше'} <ChevronRight size={20} />
        </button>
      </div>

      {draft.restUntil && <RestTimer until={draft.restUntil} onAdd={(s) => up({ restUntil: draft.restUntil! + s * 1000 })} onClose={() => up({ restUntil: null })} />}
    </>
  );
}

function Stopwatch({ onStop }: { onStop: (sec: number) => void }) {
  const [start, setStart] = useState<number | null>(null);
  const [, tick] = useState(0);
  useEffect(() => {
    if (!start) return;
    const id = setInterval(() => tick((x) => x + 1), 250);
    return () => clearInterval(id);
  }, [start]);
  const sec = start ? Math.floor((Date.now() - start) / 1000) : 0;
  return (
    <button
      className="btn-ghost mt-3 w-full"
      onClick={() => {
        if (start) {
          onStop(sec);
          setStart(null);
          vibrate(30);
        } else setStart(Date.now());
      }}
    >
      {start ? <Pause size={18} /> : <Play size={18} />}
      {start ? `Стоп · ${sec} сек` : 'Секундомер'}
    </button>
  );
}

function RestTimer({ until, onAdd, onClose }: { until: number; onAdd: (s: number) => void; onClose: () => void }) {
  const [now, setNow] = useState(Date.now());
  const fired = useRef(false);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((until - now) / 1000));
  useEffect(() => {
    if (left > 0) fired.current = false;
    if (left === 0 && !fired.current) {
      fired.current = true;
      beep(3);
      vibrate([200, 100, 200]);
      if (document.visibilityState === 'hidden') void showNotification('Отдых окончен', 'Следующий подход!');
    }
  }, [left]);
  const frac = left / REST_SEC;
  const done = left === 0;
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 px-safe pt-3 backdrop-blur-lg" style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 12px)' }} role="timer" aria-live="polite">
      <div className="mx-auto max-w-lg">
        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-line">
          <div className={`h-full ${done ? 'bg-ok' : 'bg-accent'} transition-[width] duration-300`} style={{ width: `${Math.min(1, frac) * 100}%` }} />
        </div>
        <div className="flex items-center gap-2">
          <Timer className={done ? 'text-ok' : 'text-accent'} />
          <span className="flex-1 font-display text-2xl tabular-nums">{done ? 'Поехали!' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</span>
          <button className="chip" onClick={() => onAdd(30)}>
            +30 с
          </button>
          <button className={done ? 'btn-accent' : 'btn-ghost'} onClick={onClose}>
            {done ? 'Готово' : 'Пропустить'}
          </button>
        </div>
      </div>
    </div>
  );
}

function Summary({ draft, workouts, onBack, onDone }: { draft: Draft; workouts: WorkoutLog[]; onBack: () => void; onDone: () => void }) {
  const plan = WORKOUTS[draft.type];
  const [saving, setSaving] = useState(false);
  const dur = Math.round((Date.now() - draft.startedAt) / 1000);
  const rows = plan.map((ex) => {
    const done = (draft.sets[ex.id] ?? []).filter((x): x is number => x != null);
    const max = done.length ? Math.max(...done) : 0;
    const prevBest = bestSet(workouts, ex.id);
    return { ex, done, total: done.reduce((a, b) => a + b, 0), record: max > 0 && max > prevBest, prevBest, max };
  });
  const records = rows.filter((r) => r.record && r.prevBest > 0);
  const empty = rows.every((r) => r.done.length === 0);

  const save = async () => {
    setSaving(true);
    const sets: Record<string, number[]> = {};
    for (const r of rows) if (r.done.length) sets[r.ex.id] = r.done;
    const date = todayKey();
    await db.workouts.add({ date, type: draft.type, sets, durationSec: dur, finishedAt: Date.now() });
    const s = await getSettings();
    let counted = false;
    if (s.habits.some((h) => h.id === 'train')) counted = await changeDay(date, (d) => void (d.checks.train = true));
    if (!counted) celebrate();
    onDone();
  };

  return (
    <div className="space-y-4">
      <div className="card text-center">
        <Trophy size={40} className="mx-auto mb-2 text-accent" />
        <h2 className="text-2xl">Тренировка окончена!</h2>
        <p className="text-sm text-muted">
          {Math.floor(dur / 60)} мин · день {draft.type === 'A' ? 'А' : 'Б'}
        </p>
      </div>
      {records.length > 0 && (
        <div className="card border-accent bg-accent/10">
          <h3 className="mb-2 text-lg">🏆 Новые рекорды</h3>
          <ul className="space-y-1 text-sm">
            {records.map((r) => (
              <li key={r.ex.id}>
                <b>{r.ex.name}</b>: {r.max} {r.ex.unit === 'sec' ? 'сек' : 'повт.'} (было {r.prevBest})
              </li>
            ))}
          </ul>
        </div>
      )}
      <div className="card">
        <ul className="divide-y divide-line">
          {rows.map((r) => (
            <li key={r.ex.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0">
                <span className="block font-semibold">{r.ex.name}</span>
                <span className="text-xs text-muted">{r.done.length ? r.done.join(' · ') : 'пропущено'}</span>
              </span>
              <span className="shrink-0 font-display text-accent">
                {r.done.length ? r.total : '—'}
                {r.done.length > 0 && <span className="ml-0.5 text-xs text-muted">{r.ex.unit === 'sec' ? 'с' : ''}</span>}
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-ghost" onClick={onBack}>
          <ChevronLeft size={20} /> Назад
        </button>
        <button className="btn-accent" disabled={saving || empty} onClick={save}>
          <Check size={20} /> Сохранить
        </button>
      </div>
      {empty && <p className="text-center text-sm text-muted">Запиши хотя бы один подход, чтобы сохранить.</p>}
    </div>
  );
}
