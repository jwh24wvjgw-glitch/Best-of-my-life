import type { DayRecord, WeightEntry } from './db';
import type { Habit } from './defaults';
import { addDays, diffDays, parseKey, toKey } from './date';

export function doneCount(day: DayRecord | undefined, habits: Habit[]): number {
  if (!day) return 0;
  return habits.reduce((n, h) => n + (day.checks[h.id] ? 1 : 0), 0);
}
export function isCounted(day: DayRecord | undefined, habits: Habit[], threshold: number): boolean {
  return doneCount(day, habits) >= Math.min(threshold, habits.length);
}

/** Серия засчитанных дней подряд. Если сегодня ещё не засчитан — считаем до вчера. */
export function streak(days: Map<string, DayRecord>, habits: Habit[], threshold: number, today: string): number {
  let k = isCounted(days.get(today), habits, threshold) ? today : addDays(today, -1);
  let n = 0;
  while (isCounted(days.get(k), habits, threshold)) {
    n++;
    k = addDays(k, -1);
  }
  return n;
}

export const sortWeights = (w: WeightEntry[]) => [...w].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.id ?? 0) - (b.id ?? 0)));

/** Последняя запись с датой не позже `date` */
export function weightAtOrBefore(sorted: WeightEntry[], date: string): WeightEntry | undefined {
  let r: WeightEntry | undefined;
  for (const w of sorted) if (w.date <= date) r = w;
  return r;
}

export function weightChange(sorted: WeightEntry[], days: number): number | null {
  if (sorted.length < 2) return null;
  const last = sorted[sorted.length - 1];
  const ref = weightAtOrBefore(sorted.slice(0, -1), addDays(last.date, -days));
  if (!ref) return null;
  return +(last.kg - ref.kg).toFixed(1);
}

/** true, если за последние 2 недели вес не вырос (нужно ≥ 14 дней наблюдений) */
export function weightStalled(sorted: WeightEntry[]): boolean {
  if (sorted.length < 2) return false;
  const last = sorted[sorted.length - 1];
  const ref = weightAtOrBefore(sorted.slice(0, -1), addDays(last.date, -14));
  if (!ref) return false;
  return last.kg <= ref.kg;
}

/** План: линейно от startWeight в startDate до summerGoal в finishDate */
export function planWeight(date: string, startDate: string, finishDate: string, from: number, to: number): number {
  const total = diffDays(finishDate, startDate);
  const t = Math.min(1, Math.max(0, diffDays(date, startDate) / total));
  return from + (to - from) * t;
}

export function eachDay(from: string, to: string): string[] {
  const out: string[] = [];
  const d = parseKey(from);
  const end = parseKey(to).getTime();
  while (d.getTime() <= end) {
    out.push(toKey(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}
