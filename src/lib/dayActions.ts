import { db, getSettings, updateDay, type DayRecord } from './db';
import { isCounted } from './stats';
import { celebrate, vibrate } from './feedback';

/** Меняет день и, если он впервые стал «засчитанным», — конфетти. */
export async function changeDay(date: string, fn: (d: DayRecord) => void): Promise<boolean> {
  const s = await getSettings();
  const before = isCounted(await db.days.get(date), s.habits, s.threshold);
  await updateDay(date, fn);
  const after = isCounted(await db.days.get(date), s.habits, s.threshold);
  if (!before && after) {
    celebrate();
    return true;
  }
  vibrate(12);
  return false;
}
