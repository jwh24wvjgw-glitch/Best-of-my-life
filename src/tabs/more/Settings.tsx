import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Card, Confirm, LazyInput, NumField, parseNum, SectionTitle } from '../../components/ui';
import { saveSettings, useSettings } from '../../lib/db';
import { DEFAULT_HABITS, uid, type Settings } from '../../lib/defaults';

function NumSetting({ label, value, onSave, suffix }: { label: string; value: number; onSave: (n: number) => void; suffix?: string }) {
  const [v, setV] = useState(String(value).replace('.', ','));
  useEffect(() => setV(String(value).replace('.', ',')), [value]);
  return (
    <label className="block" onBlur={() => {
      const n = parseNum(v);
      if (n != null && n > 0 && n !== value) onSave(n);
      else setV(String(value).replace('.', ','));
    }}>
      <span className="label">{label}</span>
      <div className="relative">
        <NumField value={v} onChange={setV} ariaLabel={label} className="pr-10" />
        {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted">{suffix}</span>}
      </div>
    </label>
  );
}

export function SettingsCard() {
  const s = useSettings();
  const [resetHabits, setResetHabits] = useState(false);
  const save = (p: Partial<Settings>) => saveSettings(p);
  const habits = s.habits;
  const move = (i: number, d: number) => {
    const h = [...habits];
    [h[i], h[i + d]] = [h[i + d], h[i]];
    save({ habits: h });
  };
  const bmi = s.startWeight / (s.height / 100) ** 2;

  return (
    <Card>
      <SectionTitle>Настройки</SectionTitle>
      <h3 className="mb-2 font-sans text-sm font-bold uppercase tracking-wider text-muted">Цели</h3>
      <div className="mb-3 grid grid-cols-2 gap-3">
        <NumSetting label="Стартовый вес" value={s.startWeight} suffix="кг" onSave={(n) => save({ startWeight: n })} />
        <NumSetting label="Рост" value={s.height} suffix="см" onSave={(n) => save({ height: n })} />
        <NumSetting label="Цель к лету" value={s.summerGoal} suffix="кг" onSave={(n) => save({ summerGoal: n })} />
        <NumSetting label="Итоговая цель" value={s.finalGoal} suffix="кг" onSave={(n) => save({ finalGoal: n })} />
        <label>
          <span className="label">Старт</span>
          <input type="date" className="input px-2" value={s.startDate} onChange={(e) => e.target.value && e.target.value < s.finishDate && save({ startDate: e.target.value })} />
        </label>
        <label>
          <span className="label">Финиш</span>
          <input type="date" className="input px-2" value={s.finishDate} onChange={(e) => e.target.value && e.target.value > s.startDate && save({ finishDate: e.target.value })} />
        </label>
      </div>
      <p className="mb-5 text-xs text-muted">ИМТ на старте: {bmi.toFixed(1).replace('.', ',')}. Линия плана на графике идёт от стартового веса к цели к лету.</p>

      <h3 className="mb-2 font-sans text-sm font-bold uppercase tracking-wider text-muted">Привычки</h3>
      <ul className="mb-3 space-y-2">
        {habits.map((h, i) => (
          <li key={h.id} className="flex items-center gap-1">
            <div className="flex flex-col">
              <button className="flex h-6 w-9 items-center justify-center text-muted disabled:opacity-20" aria-label="Выше" disabled={i === 0} onClick={() => move(i, -1)}>
                <ArrowUp size={16} />
              </button>
              <button className="flex h-6 w-9 items-center justify-center text-muted disabled:opacity-20" aria-label="Ниже" disabled={i === habits.length - 1} onClick={() => move(i, 1)}>
                <ArrowDown size={16} />
              </button>
            </div>
            <LazyInput multiline className="min-w-0 text-sm" value={h.title} ariaLabel={`Привычка ${i + 1}`} onSave={(v) => v.trim() && save({ habits: habits.map((x) => (x.id === h.id ? { ...x, title: v.trim() } : x)) })} />
            <button className="icon-btn bg-transparent text-muted" aria-label="Удалить привычку" disabled={habits.length <= 1} onClick={() => save({ habits: habits.filter((x) => x.id !== h.id), threshold: Math.min(s.threshold, habits.length - 1) })}>
              <Trash2 size={18} />
            </button>
          </li>
        ))}
      </ul>
      <div className="mb-4 grid grid-cols-2 gap-2">
        <button className="btn-ghost" onClick={() => save({ habits: [...habits, { id: uid(), title: 'Новая привычка' }] })}>
          <Plus size={18} /> Добавить
        </button>
        <button className="btn-ghost text-muted" onClick={() => setResetHabits(true)}>
          <RotateCcw size={16} /> Как было
        </button>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm">
          День засчитан при <b>{Math.min(s.threshold, habits.length)}</b> из {habits.length}
        </span>
        <div className="flex gap-2">
          <button className="icon-btn" aria-label="Меньше" disabled={s.threshold <= 1} onClick={() => save({ threshold: Math.min(s.threshold, habits.length) - 1 })}>
            −
          </button>
          <button className="icon-btn" aria-label="Больше" disabled={s.threshold >= habits.length} onClick={() => save({ threshold: s.threshold + 1 })}>
            +
          </button>
        </div>
      </div>
      <Confirm
        open={resetHabits}
        title="Вернуть 8 привычек?"
        text="Список привычек станет как по умолчанию. Отметки прошлых дней сохранятся."
        okText="Вернуть"
        onOk={() => save({ habits: DEFAULT_HABITS.map((h) => ({ ...h })), threshold: 6 })}
        onClose={() => setResetHabits(false)}
      />
    </Card>
  );
}
