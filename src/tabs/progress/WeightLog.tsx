import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Lightbulb, Scale, Trash2 } from 'lucide-react';
import { Card, Confirm, Empty, SectionTitle } from '../../components/ui';
import { LineChart } from '../../components/LineChart';
import { WeightSheet } from '../../components/WeightSheet';
import { db, useSettings, type WeightEntry } from '../../lib/db';
import { diffDays, formatShort, MONTHS_SHORT, parseKey, todayKey } from '../../lib/date';
import { planWeight, sortWeights, weightChange, weightStalled } from '../../lib/stats';

const fmt = (n: number) => String(+n.toFixed(1)).replace('.', ',');
const signed = (n: number | null) => (n == null ? '—' : `${n > 0 ? '+' : n < 0 ? '−' : '±'}${fmt(Math.abs(n))} кг`);

export function WeightLog() {
  const s = useSettings();
  const weights = sortWeights(useLiveQuery(() => db.weights.toArray(), []) ?? []);
  const [open, setOpen] = useState(false);
  const [del, setDel] = useState<WeightEntry | null>(null);
  const today = todayKey();
  const last = weights[weights.length - 1];
  const week = weightChange(weights, 7);
  const month = weightChange(weights, 28);
  const stalled = weightStalled(weights);
  const planNow = planWeight(today, s.startDate, s.finishDate, s.startWeight, s.summerGoal);
  const due = !last || diffDays(today, last.date) >= 7;

  const total = diffDays(s.finishDate, s.startDate);
  const x = (d: string) => diffDays(d, s.startDate);
  const ys = [s.startWeight, s.summerGoal, ...weights.map((w) => w.kg)];
  const yMin = Math.floor(Math.min(...ys) - 1);
  const yMax = Math.ceil(Math.max(...ys) + 1);
  const xLabels: { x: number; label: string }[] = [];
  {
    const d = parseKey(s.startDate);
    d.setDate(1);
    for (let i = 0; i < 8; i++) {
      d.setMonth(d.getMonth() + (i ? 1 : 0));
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
      const xi = x(k);
      if (xi >= 0 && xi <= total) xLabels.push({ x: xi, label: MONTHS_SHORT[d.getMonth()] });
    }
  }

  return (
    <Card>
      <SectionTitle
        right={
          <button className="btn-accent min-h-10 px-3 text-sm" onClick={() => setOpen(true)}>
            <Scale size={18} /> Записать
          </button>
        }
      >
        Вес
      </SectionTitle>

      {!last ? (
        <Empty icon={<Scale size={32} />} text="Запиши первый вес — и здесь появится график с линией плана." action={<button className="btn-accent" onClick={() => setOpen(true)}>Запиши первый вес</button>} />
      ) : (
        <>
          <div className="mb-3 grid grid-cols-3 gap-2 text-center">
            <Stat label="Сейчас" value={`${fmt(last.kg)} кг`} />
            <Stat label="За неделю" value={signed(week)} tone={week} />
            <Stat label="За месяц" value={signed(month)} tone={month} />
          </div>
          <p className="mb-3 text-sm text-muted">
            По плану на сегодня: <b className="text-white">{fmt(planNow)} кг</b>
            {' · '}
            {last.kg >= planNow - 0.05 ? <span className="text-ok">идёшь по плану 👍</span> : <span className="text-accent-soft">отставание {fmt(planNow - last.kg)} кг</span>}
          </p>
          {due && <p className="mb-3 rounded-xl bg-brand/30 px-3 py-2 text-sm">⏰ Прошла неделя — пора взвеситься.</p>}
          {stalled && (
            <div className="mb-3 flex gap-2 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm">
              <Lightbulb size={20} className="shrink-0 text-accent" />
              <p>
                <b>Вес не растёт 2 недели — добавь 300 ккал.</b> Например: стакан молока + банан или ложка арахисовой пасты + горсть орехов.
              </p>
            </div>
          )}
          <LineChart
            series={[
              { name: `План ${s.startWeight} → ${s.summerGoal} кг`, color: '#8d9ab8', dashed: true, points: [{ x: 0, y: s.startWeight }, { x: total, y: s.summerGoal }] },
              { name: 'Факт', color: '#ff5a1f', points: weights.map((w) => ({ x: x(w.date), y: w.kg })) },
            ]}
            xMin={0}
            xMax={total}
            yMin={yMin}
            yMax={yMax}
            xLabels={xLabels}
            unit=" кг"
          />
          <p className="mt-2 text-xs text-muted">Цель к лету — {s.summerGoal} кг, итоговая — {s.finalGoal} кг. Набирай 0,25–0,35 кг в неделю.</p>
          <details className="mt-3">
            <summary className="min-h-12 cursor-pointer py-3 text-sm font-semibold text-brand-light">Все записи ({weights.length})</summary>
            <ul className="divide-y divide-line">
              {[...weights].reverse().map((w) => (
                <li key={w.id} className="flex items-center justify-between py-1">
                  <span className="text-sm text-muted">{formatShort(w.date)}</span>
                  <span className="flex items-center gap-2">
                    <b>{fmt(w.kg)} кг</b>
                    <button className="icon-btn bg-transparent text-muted" aria-label="Удалить запись" onClick={() => setDel(w)}>
                      <Trash2 size={18} />
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
      <WeightSheet open={open} onClose={() => setOpen(false)} />
      <Confirm
        open={!!del}
        title="Удалить запись?"
        text={del ? `${formatShort(del.date)} — ${fmt(del.kg)} кг` : ''}
        okText="Удалить"
        danger
        onOk={() => del?.id && db.weights.delete(del.id)}
        onClose={() => setDel(null)}
      />
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: number | null }) {
  const c = tone == null ? 'text-white' : tone > 0 ? 'text-ok' : tone < 0 ? 'text-red-400' : 'text-muted';
  return (
    <div className="rounded-xl bg-surface2 px-1 py-2">
      <p className="text-[11px] text-muted">{label}</p>
      <p className={`font-bold ${c}`}>{value}</p>
    </div>
  );
}
