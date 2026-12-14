import { useEffect, useState } from 'react';
import { Sheet, NumField, parseNum, toast } from './ui';
import { db } from '../lib/db';
import { todayKey } from '../lib/date';
import { vibrate } from '../lib/feedback';

export function WeightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [kg, setKg] = useState('');
  const [date, setDate] = useState(todayKey());
  useEffect(() => {
    if (open) {
      setDate(todayKey());
      void db.weights.orderBy('date').last().then((w) => setKg(w ? String(w.kg).replace('.', ',') : ''));
    }
  }, [open]);
  const n = parseNum(kg);
  const valid = n != null && n >= 30 && n <= 200;
  const save = async () => {
    if (!valid) return;
    // одна запись на дату: перезаписываем, если уже есть
    const existing = await db.weights.where('date').equals(date).first();
    if (existing) await db.weights.update(existing.id!, { kg: n! });
    else await db.weights.add({ date, kg: n! });
    vibrate(20);
    toast(`Вес ${String(n).replace('.', ',')} кг записан`);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Записать вес">
      <p className="mb-4 text-sm text-muted">Взвешивайся раз в неделю, утром натощак, после туалета — так цифры сравнимы.</p>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <label>
          <span className="label">Вес, кг</span>
          <NumField value={kg} onChange={setKg} placeholder="58,0" ariaLabel="Вес в килограммах" />
        </label>
        <label>
          <span className="label">Дата</span>
          <input type="date" className="input" value={date} max={todayKey()} onChange={(e) => e.target.value && setDate(e.target.value)} />
        </label>
      </div>
      <div className="mb-5 flex gap-2">
        {[-0.5, -0.1, +0.1, +0.5].map((d) => (
          <button key={d} className="chip flex-1" onClick={() => setKg(String(+((n ?? 58) + d).toFixed(1)).replace('.', ','))}>
            {d > 0 ? '+' : '−'}
            {Math.abs(d).toString().replace('.', ',')}
          </button>
        ))}
      </div>
      <button className="btn-accent w-full" disabled={!valid} onClick={save}>
        Сохранить
      </button>
    </Sheet>
  );
}
