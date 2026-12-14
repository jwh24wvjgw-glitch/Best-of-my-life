import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Camera, Columns2, ImagePlus, Trash2 } from 'lucide-react';
import { Card, Confirm, Empty, SectionTitle, Sheet, toast } from '../../components/ui';
import { db, type Photo } from '../../lib/db';
import { formatShort, todayKey } from '../../lib/date';

/** Уменьшаем фото до 1600 px по длинной стороне, чтобы не забивать память телефона */
async function shrink(file: File): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * k);
    c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close?.();
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return blob ?? file;
  } catch {
    return file; // формат не распознан (например, HEIC в старом браузере) — храним как есть
  }
}

function useObjectUrls(photos: Photo[]) {
  const urls = useMemo(() => new Map(photos.map((p) => [p.id!, URL.createObjectURL(p.blob)])), [photos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  return urls;
}

export function Photos() {
  const photos = (useLiveQuery(() => db.photos.orderBy('date').toArray(), []) ?? []) as Photo[];
  const urls = useObjectUrls(photos);
  const input = useRef<HTMLInputElement>(null);
  const [date, setDate] = useState(todayKey());
  const [compare, setCompare] = useState(false);
  const [picked, setPicked] = useState<number[]>([]);
  const [view, setView] = useState<Photo | null>(null);
  const [del, setDel] = useState<Photo | null>(null);
  const [busy, setBusy] = useState(false);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const f of Array.from(files)) await db.photos.add({ date, blob: await shrink(f) });
      toast(files.length > 1 ? `Добавлено фото: ${files.length}` : 'Фото добавлено');
    } catch {
      toast('Не удалось сохранить фото — возможно, мало памяти');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };

  const pick = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p.slice(-1), id]));
  const pair = picked.map((id) => photos.find((p) => p.id === id)).filter(Boolean) as Photo[];
  pair.sort((a, b) => (a.date < b.date ? -1 : 1));

  return (
    <Card>
      <SectionTitle
        right={
          photos.length >= 2 && (
            <button
              className={`chip min-h-10 gap-1.5 ${compare ? 'border-accent text-accent' : ''}`}
              aria-pressed={compare}
              onClick={() => {
                setCompare(!compare);
                setPicked(photos.length >= 2 ? [photos[0].id!, photos[photos.length - 1].id!] : []);
              }}
            >
              <Columns2 size={16} /> Сравнить
            </button>
          )
        }
      >
        Фото
      </SectionTitle>

      {compare && pair.length === 2 && (
        <div className="mb-3 grid grid-cols-2 gap-2">
          {pair.map((p) => (
            <figure key={p.id} className="overflow-hidden rounded-xl bg-surface2">
              <img src={urls.get(p.id!)} alt={`Фото ${formatShort(p.date)}`} className="aspect-[3/4] w-full object-cover" />
              <figcaption className="py-1.5 text-center text-xs font-semibold">{formatShort(p.date)}</figcaption>
            </figure>
          ))}
        </div>
      )}
      {compare && <p className="mb-3 text-sm text-muted">Выбери два фото ниже — они встанут рядом.</p>}

      {photos.length === 0 ? (
        <Empty icon={<Camera size={32} />} text="Сделай фото «до»: при одинаковом свете, в одной позе, спереди и сбоку. Фото хранятся только на этом телефоне." />
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p) => {
            const sel = picked.includes(p.id!);
            return (
              <button
                key={p.id}
                onClick={() => (compare ? pick(p.id!) : setView(p))}
                className={`relative overflow-hidden rounded-xl bg-surface2 transition active:scale-95 ${compare && sel ? 'ring-3 ring-accent' : ''}`}
                aria-label={`Фото ${formatShort(p.date)}`}
              >
                <img src={urls.get(p.id!)} alt="" className="aspect-[3/4] w-full object-cover" loading="lazy" />
                <span className="absolute inset-x-0 bottom-0 bg-black/60 py-0.5 text-[11px] font-semibold">{formatShort(p.date)}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <input type="date" className="input w-auto flex-1" aria-label="Дата фото" value={date} max={todayKey()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        <button className="btn-primary flex-1" disabled={busy} onClick={() => input.current?.click()}>
          <ImagePlus size={20} /> {busy ? 'Сохраняю…' : 'Добавить'}
        </button>
        <input ref={input} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
      </div>

      <Sheet open={!!view} onClose={() => setView(null)} title={view ? formatShort(view.date) : ''}>
        {view && <img src={urls.get(view.id!)} alt="" className="mb-4 max-h-[65dvh] w-full rounded-xl object-contain" />}
        <button className="btn-danger w-full" onClick={() => setDel(view)}>
          <Trash2 size={18} /> Удалить фото
        </button>
      </Sheet>
      <Confirm
        open={!!del}
        title="Удалить фото?"
        text="Фото будет удалено без возможности восстановления (если нет экспорта)."
        okText="Удалить"
        danger
        onOk={() => {
          if (del?.id) void db.photos.delete(del.id);
          setView(null);
          setPicked((p) => p.filter((x) => x !== del?.id));
        }}
        onClose={() => setDel(null)}
      />
    </Card>
  );
}
