import Dexie, { type Table } from 'dexie';
import { useLiveQuery } from 'dexie-react-hooks';
import { defaultSettings, type Settings } from './defaults';

export interface DayRecord {
  date: string; // YYYY-MM-DD
  checks: Record<string, boolean>;
  water: number; // мл
  protein: number; // г
  proteinLog?: number[]; // для «отменить»
}
export interface WeightEntry {
  id?: number;
  date: string;
  kg: number;
}
export interface Measurement {
  id?: number;
  date: string;
  arm?: number;
  chest?: number;
  waist?: number;
}
export interface Photo {
  id?: number;
  date: string;
  blob: Blob;
  note?: string;
}
export interface WorkoutLog {
  id?: number;
  date: string;
  type: 'A' | 'B';
  sets: Record<string, number[]>; // exerciseId -> повторы (или секунды) по подходам
  durationSec: number;
  finishedAt: number;
}
export interface KV {
  key: string;
  value: unknown;
}

class AppDB extends Dexie {
  days!: Table<DayRecord, string>;
  weights!: Table<WeightEntry, number>;
  measurements!: Table<Measurement, number>;
  photos!: Table<Photo, number>;
  workouts!: Table<WorkoutLog, number>;
  kv!: Table<KV, string>;
  constructor() {
    super('novaya-zhizn');
    this.version(1).stores({
      days: 'date',
      weights: '++id, date',
      measurements: '++id, date',
      photos: '++id, date',
      workouts: '++id, date',
      kv: 'key',
    });
  }
}
export const db = new AppDB();

export const emptyDay = (date: string): DayRecord => ({ date, checks: {}, water: 0, protein: 0, proteinLog: [] });

export async function updateDay(date: string, fn: (d: DayRecord) => void) {
  await db.transaction('rw', db.days, async () => {
    const d = (await db.days.get(date)) ?? emptyDay(date);
    fn(d);
    await db.days.put(d);
  });
}

// ---------- настройки ----------
export async function getSettings(): Promise<Settings> {
  const row = await db.kv.get('settings');
  return { ...defaultSettings(), ...((row?.value as Partial<Settings>) ?? {}) };
}
export async function saveSettings(patch: Partial<Settings>) {
  const cur = await getSettings();
  await db.kv.put({ key: 'settings', value: { ...cur, ...patch } });
}
const DEFAULTS = defaultSettings();
export function useSettings(): Settings {
  return useLiveQuery(getSettings, [], DEFAULTS) ?? DEFAULTS;
}

export async function getKV<T>(key: string): Promise<T | undefined> {
  return (await db.kv.get(key))?.value as T | undefined;
}
export async function setKV(key: string, value: unknown) {
  await db.kv.put({ key, value });
}

/** При первом запуске сохраняем шаблоны (привычки, распорядок, покупки), чтобы у них были постоянные id. */
export async function ensureSettings() {
  const row = await db.kv.get('settings');
  if (!row) await db.kv.put({ key: 'settings', value: defaultSettings() });
  else await db.kv.put({ key: 'settings', value: { ...defaultSettings(), ...(row.value as object) } });
}
