import { db, ensureSettings } from './db';
import { todayKey } from './date';

const blobToDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });
const dataUrlToBlob = async (u: string) => (await fetch(u)).blob();

export async function buildExport(): Promise<Blob> {
  const photos = await db.photos.toArray();
  const data = {
    app: 'novaya-zhizn',
    version: 1,
    exportedAt: new Date().toString(),
    days: await db.days.toArray(),
    weights: await db.weights.toArray(),
    measurements: await db.measurements.toArray(),
    workouts: await db.workouts.toArray(),
    kv: await db.kv.toArray(),
    photos: await Promise.all(photos.map(async (p) => ({ id: p.id, date: p.date, note: p.note, dataUrl: await blobToDataUrl(p.blob) }))),
  };
  return new Blob([JSON.stringify(data)], { type: 'application/json' });
}

export async function exportData(): Promise<'shared' | 'downloaded'> {
  const blob = await buildExport();
  const name = `novaya-zhizn-${todayKey()}.json`;
  const file = new File([blob], name, { type: 'application/json' });
  // На телефоне удобнее «Поделиться» → «Сохранить в Файлы» / Google Диск
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file], title: name });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'shared';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return 'downloaded';
}

export async function importData(file: File) {
  const text = await file.text();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Файл повреждён или это не JSON.');
  }
  if (data.app !== 'novaya-zhizn') throw new Error('Это не файл экспорта «Новой жизни».');
  const arr = <T,>(k: string) => (Array.isArray(data[k]) ? (data[k] as T[]) : []);
  const photos = await Promise.all(
    arr<{ id?: number; date: string; note?: string; dataUrl: string }>('photos').map(async (p) => ({
      id: p.id,
      date: p.date,
      note: p.note,
      blob: await dataUrlToBlob(p.dataUrl),
    })),
  );
  await db.transaction('rw', [db.days, db.weights, db.measurements, db.workouts, db.kv, db.photos], async () => {
    await Promise.all([db.days.clear(), db.weights.clear(), db.measurements.clear(), db.workouts.clear(), db.kv.clear(), db.photos.clear()]);
    await db.days.bulkPut(arr('days'));
    await db.weights.bulkPut(arr('weights'));
    await db.measurements.bulkPut(arr('measurements'));
    await db.workouts.bulkPut(arr('workouts'));
    await db.kv.bulkPut(arr('kv'));
    await db.photos.bulkPut(photos);
  });
  await ensureSettings();
}

export async function resetAll() {
  await db.transaction('rw', [db.days, db.weights, db.measurements, db.workouts, db.kv, db.photos], async () => {
    await Promise.all([db.days.clear(), db.weights.clear(), db.measurements.clear(), db.workouts.clear(), db.kv.clear(), db.photos.clear()]);
  });
  await ensureSettings();
}
