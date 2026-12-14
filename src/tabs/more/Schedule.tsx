import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Card, LazyInput, SectionTitle } from '../../components/ui';
import { saveSettings, useSettings } from '../../lib/db';
import { DEFAULT_WEEKEND, DEFAULT_WORKDAY, uid, type ScheduleItem } from '../../lib/defaults';
import { minToTime, timeToMin } from '../../lib/date';

type Kind = 'work' | 'off';

/** Сутки распорядка начинаются в 05:00: отбой в 00:30 — это конец дня, а не начало */
const DAY_START = 5 * 60;
const dayMin = (t: string) => {
  const m = timeToMin(t);
  return m < DAY_START ? m + 1440 : m;
};

export function Schedule() {
  const s = useSettings();
  const [kind, setKind] = useState<Kind>(() => (localStorage.getItem('nz-sched') as Kind) || 'work');
  const [edit, setEdit] = useState(false);
  const [nowMin, setNowMin] = useState(() => new Date().getHours() * 60 + new Date().getMinutes());
  useEffect(() => {
    const id = setInterval(() => setNowMin(new Date().getHours() * 60 + new Date().getMinutes()), 60000);
    return () => clearInterval(id);
  }, []);
  const key = kind === 'work' ? 'workdaySchedule' : 'weekendSchedule';
  const items = s[key];
  const save = (list: ScheduleItem[]) => saveSettings({ [key]: list });
  const sorted = [...items].sort((a, b) => dayMin(a.time) - dayMin(b.time));
  const nowDay = nowMin < DAY_START ? nowMin + 1440 : nowMin;
  // текущий пункт — последний, чьё время уже наступило (утро до первого пункта — ничего)
  let currentId: string | undefined;
  for (const it of sorted) if (dayMin(it.time) <= nowDay) currentId = it.id;

  const choose = (k: Kind) => {
    setKind(k);
    localStorage.setItem('nz-sched', k);
  };

  return (
    <Card>
      <SectionTitle
        right={
          <button className={`chip min-h-10 gap-1.5 ${edit ? 'border-accent text-accent' : ''}`} aria-pressed={edit} onClick={() => setEdit(!edit)}>
            <Pencil size={16} /> {edit ? 'Готово' : 'Изменить'}
          </button>
        }
      >
        Распорядок дня
      </SectionTitle>
      <div className="mb-3 grid grid-cols-2 gap-1 rounded-xl bg-bg p-1" role="tablist">
        {(
          [
            ['work', 'Рабочий день'],
            ['off', 'Выходной'],
          ] as const
        ).map(([k, label]) => (
          <button key={k} role="tab" aria-selected={kind === k} onClick={() => choose(k)} className={`min-h-11 rounded-lg text-sm font-semibold transition ${kind === k ? 'bg-brand text-white' : 'text-muted'}`}>
            {label}
          </button>
        ))}
      </div>
      {kind === 'work' && !edit && <p className="mb-3 text-xs text-muted">Смена в ресторане сдвигается? Нажми «Изменить» → «−30 / +30 мин», чтобы подвинуть весь день.</p>}

      {!edit ? (
        <ol className="relative ml-2 border-l-2 border-line">
          {sorted.map((it) => {
            const cur = it.id === currentId;
            return (
              <li key={it.id} className="relative mb-2 pl-4">
                <span className={`absolute -left-[7px] top-2.5 h-3 w-3 rounded-full border-2 ${cur ? 'border-accent bg-accent' : 'border-line bg-bg'}`} />
                <div className={`rounded-xl px-3 py-2 ${cur ? 'bg-accent/10' : ''}`}>
                  <span className={`mr-2 font-display ${cur ? 'text-accent' : 'text-brand-light'}`}>{it.time}</span>
                  <span className="text-[15px]">{it.text}</span>
                  {cur && <span className="ml-2 text-xs text-accent">сейчас</span>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <div className="space-y-2">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button className="chip" onClick={() => save(items.map((i) => ({ ...i, time: minToTime(timeToMin(i.time) - 30) })))}>
              Всё −30 мин
            </button>
            <button className="chip" onClick={() => save(items.map((i) => ({ ...i, time: minToTime(timeToMin(i.time) + 30) })))}>
              Всё +30 мин
            </button>
          </div>
          {sorted.map((it) => (
            <div key={it.id} className="flex items-center gap-2">
              <input
                type="time"
                className="input w-[6.5rem] shrink-0 px-2"
                value={it.time}
                aria-label="Время"
                onChange={(e) => e.target.value && save(items.map((x) => (x.id === it.id ? { ...x, time: e.target.value } : x)))}
              />
              <LazyInput multiline className="min-w-0" value={it.text} ariaLabel="Что делать" onSave={(v) => save(items.map((x) => (x.id === it.id ? { ...x, text: v } : x)))} />
              <button className="icon-btn bg-transparent text-muted" aria-label="Удалить пункт" onClick={() => save(items.filter((x) => x.id !== it.id))}>
                <Trash2 size={18} />
              </button>
            </div>
          ))}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button className="btn-ghost" onClick={() => save([...items, { id: uid(), time: sorted.length ? minToTime(timeToMin(sorted[sorted.length - 1].time) + 30) : '08:00', text: 'Новый пункт' }])}>
              <Plus size={18} /> Пункт
            </button>
            <button className="btn-ghost text-muted" onClick={() => save((kind === 'work' ? DEFAULT_WORKDAY : DEFAULT_WEEKEND).map((i) => ({ ...i, id: uid() })))}>
              Шаблон
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
