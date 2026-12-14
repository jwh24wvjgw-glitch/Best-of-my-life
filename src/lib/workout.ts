import type { WorkoutLog } from './db';
import { startOfWeek } from './date';

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  target: string; // «макс», «12», «10–15», «40 сек»
  targetReps?: number; // цель по умолчанию, если истории нет
  unit: 'reps' | 'sec';
  perSide?: boolean;
  dumbbell?: boolean; // можно утяжелить гантелями
  tip?: string;
}

export const WORKOUTS: Record<'A' | 'B', Exercise[]> = {
  A: [
    { id: 'pullups', name: 'Подтягивания', sets: 4, target: 'макс', unit: 'reps', tip: 'Если получается меньше 5 — делай негативы: запрыгни наверх и опускайся 5 секунд.' },
    { id: 'squats', name: 'Приседания с гантелями', sets: 4, target: '12', targetReps: 12, unit: 'reps', dumbbell: true, tip: 'Спина ровная, колени смотрят по направлению носков.' },
    { id: 'pushups', name: 'Отжимания', sets: 4, target: '10–15', targetReps: 10, unit: 'reps', dumbbell: true, tip: 'Корпус — прямая линия, грудь почти касается пола.' },
    { id: 'press', name: 'Жим гантелей стоя', sets: 3, target: '10', targetReps: 10, unit: 'reps', dumbbell: true, tip: 'Пресс напряжён, не прогибайся в пояснице.' },
    { id: 'plank', name: 'Планка', sets: 3, target: '40 сек', targetReps: 40, unit: 'sec', tip: 'Ягодицы напряжены, таз не проваливается.' },
  ],
  B: [
    { id: 'chinups', name: 'Подтягивания обратным хватом', sets: 4, target: 'макс', unit: 'reps', tip: 'Если мало — негативы по 5 секунд.' },
    { id: 'lunges', name: 'Выпады с гантелями', sets: 3, target: '10 на ногу', targetReps: 10, unit: 'reps', perSide: true, dumbbell: true, tip: 'Шаг широкий, колено задней ноги почти касается пола.' },
    { id: 'row', name: 'Тяга гантели в наклоне', sets: 4, target: '10', targetReps: 10, unit: 'reps', dumbbell: true, tip: 'Тяни локтем к поясу, лопатку своди.' },
    { id: 'dips', name: 'Узкие отжимания или на стульях', sets: 3, target: 'макс', unit: 'reps', dumbbell: true, tip: 'Локти вдоль корпуса.' },
    { id: 'legraise', name: 'Подъём ног в висе', sets: 3, target: '10', targetReps: 10, unit: 'reps', tip: 'Без раскачки, медленно опускай.' },
  ],
};

export const WARMUP = [
  'Вращения суставов: шея, плечи, локти, кисти, таз, колени, стопы',
  '20 приседаний',
  '10 отжиманий от стены',
  'Вис на турнике 20 сек',
];

export const ALL_EXERCISES: Exercise[] = [...WORKOUTS.A, ...WORKOUTS.B];
export const exerciseById = (id: string) => ALL_EXERCISES.find((e) => e.id === id);

export const REST_SEC = 90;
export const PER_WEEK = 3;

export function sortedWorkouts(w: WorkoutLog[]) {
  return [...w].sort((a, b) => a.finishedAt - b.finishedAt);
}

/** А и Б чередуются: следующий — противоположный последнему. Первый — А. */
export function nextType(w: WorkoutLog[]): 'A' | 'B' {
  const s = sortedWorkouts(w);
  const last = s[s.length - 1];
  return !last || last.type === 'B' ? 'A' : 'B';
}

export function thisWeekCount(w: WorkoutLog[], today: string): number {
  const mon = startOfWeek(today);
  return w.filter((x) => x.date >= mon && x.date <= today).length;
}

/** Прошлый результат по упражнению (последняя тренировка, где оно было) */
export function lastResult(w: WorkoutLog[], exId: string, beforeTs = Infinity): number[] | undefined {
  const s = sortedWorkouts(w).filter((x) => x.finishedAt < beforeTs && x.sets[exId]?.length);
  return s[s.length - 1]?.sets[exId];
}

/** Лучший подход за всю историю */
export function bestSet(w: WorkoutLog[], exId: string, beforeTs = Infinity): number {
  let best = 0;
  for (const x of w) if (x.finishedAt < beforeTs) for (const r of x.sets[exId] ?? []) best = Math.max(best, r);
  return best;
}

/** Подсказка прогрессии */
export function progressionHint(ex: Exercise, last?: number[]): string | null {
  if (!last?.length) return null;
  const max = Math.max(...last);
  if ((ex.id === 'pullups' || ex.id === 'chinups') && max < 5) return 'Пока меньше 5 — добавляй негативы по 5 секунд после основных повторов.';
  if (ex.unit === 'reps' && last.every((r) => r >= 15)) {
    return ex.dumbbell
      ? '15 повторов даются легко — возьми гантели тяжелее или замедли движение (3 сек вниз, пауза внизу).'
      : '15 повторов даются легко — замедли движение (3 сек вниз) или добавь вес (рюкзак/гантель).';
  }
  if (ex.unit === 'sec' && last.every((r) => r >= 60)) return 'Минута держится легко — попробуй планку на вытянутых руках с подъёмом ноги.';
  return null;
}

/** Цель на подход: прошлый результат +1 (для секунд +5) */
export function goalFor(ex: Exercise, last: number[] | undefined, setIdx: number): number | null {
  const prev = last?.[setIdx] ?? last?.[last.length - 1];
  if (prev != null) return prev + (ex.unit === 'sec' ? 5 : 1);
  return ex.targetReps ?? null;
}
