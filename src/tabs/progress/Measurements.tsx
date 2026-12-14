import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Ruler, Trash2 } from 'lucide-react';
import { Card, Confirm, Empty, NumField, parseNum, SectionTitle, Sheet, toast } from '../../components/ui';
import { db, type Measurement } from '../../lib/db';
import { diffDays, formatShort, todayKey } from '../../lib/date';

const FIELDS: { key: 'arm' | 'chest' | 'waist'; label: string }[] = [
  { key: 'arm', label: 'Рука' },
  { key: 'chest', label: 'Грудь' },
  { key: 'waist', label: 'Талия' },
];
const fmt = (n?: number) => (n == null ? '—' : String(n).replace('.', ','));

export function Measurements() {
  const list = (useLiveQuery(() => db.measurements.orderBy('date').toArray(), []) ?? []) as Measurement[];
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<Measurement | null>(null);
  const [form, setForm] = useState({ date: todayKey(), arm: '', chest: '', waist: '' });
  const last = list[list.length - 1];
  const due = !last || diffDays(todayKey(), last.date) >= 30;

  const save = async () => {
    const m: Measurement = { date: form.date };
    for (const f of FIELDS) {
      const v = parseNum(form[f.key]);
      if (v != null) m[f.key] = v;
    }
    await db.measurements.add(m);
    toast('Замеры сохранены');
    setOpen(false);
  };
  const canSave = FIELDS.some((f) => parseNum(form[f.key]) != null);

  return (
    <Card>
      <SectionTitle
        right={
          <button
            className="btn-ghost min-h-10 px-3 text-sm"
            onClick={() => {
              setForm({ date: todayKey(), arm: '', chest: '', waist: '' });
              setOpen(true);
            }}
          >
            <Ruler size={18} /> Замерить
          </button>
        }
      >
        Замеры
      </SectionTitle>
      {list.length === 0 ? (
        <Empty icon={<Ruler size={32} />} text="Раз в месяц меряй обхват руки (напряжённой), груди и талии (по пупку) сантиметровой лентой." />
      ) : (
        <>
          {due && <p className="mb-3 rounded-xl bg-brand/30 px-3 py-2 text-sm">📏 Прошёл месяц — пора сделать замеры.</p>}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-1 font-normal">Дата</th>
                  {FIELDS.map((f) => (
                    <th key={f.key} className="py-1 text-right font-normal">
                      {f.label}
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...list].reverse().map((m, i, arr) => {
                  const prev = arr[i + 1];
                  return (
                    <tr key={m.id} className="border-t border-line">
                      <td className="py-1 text-muted">{formatShort(m.date)}</td>
                      {FIELDS.map((f) => {
                        const d = m[f.key] != null && prev?.[f.key] != null ? +(m[f.key]! - prev[f.key]!).toFixed(1) : null;
                        return (
                          <td key={f.key} className="py-1 text-right">
                            <b>{fmt(m[f.key])}</b>
                            {d != null && d !== 0 && <span className={`ml-1 text-[11px] ${(f.key === 'waist' ? d < 0 : d > 0) ? 'text-ok' : 'text-accent-soft'}`}>{d > 0 ? `+${fmt(d)}` : `−${fmt(-d)}`}</span>}
                          </td>
                        );
                      })}
                      <td className="w-12 text-right">
                        <button className="icon-btn bg-transparent text-muted" aria-label="Удалить" onClick={() => setDel(m)}>
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-1 text-xs text-muted">Сантиметры</p>
        </>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="Замеры, см">
        <label className="mb-3 block">
          <span className="label">Дата</span>
          <input type="date" className="input" value={form.date} max={todayKey()} onChange={(e) => e.target.value && setForm({ ...form, date: e.target.value })} />
        </label>
        <div className="mb-5 grid grid-cols-3 gap-2">
          {FIELDS.map((f) => (
            <label key={f.key}>
              <span className="label">{f.label}</span>
              <NumField value={form[f.key]} onChange={(v) => setForm({ ...form, [f.key]: v })} placeholder={last?.[f.key] ? fmt(last[f.key]) : 'см'} ariaLabel={f.label} />
            </label>
          ))}
        </div>
        <button className="btn-accent w-full" disabled={!canSave} onClick={save}>
          Сохранить
        </button>
      </Sheet>
      <Confirm open={!!del} title="Удалить замеры?" text={del ? formatShort(del.date) : ''} okText="Удалить" danger onOk={() => del?.id && db.measurements.delete(del.id)} onClose={() => setDel(null)} />
    </Card>
  );
}
