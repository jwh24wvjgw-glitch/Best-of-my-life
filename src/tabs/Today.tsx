import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ChevronLeft, ChevronRight, Droplet, Flame, Minus, Plus, Scale, Undo2 } from 'lucide-react';
import { db, emptyDay, useSettings } from '../lib/db';
import { addDays, diffDays, formatLong, plural, todayKey } from '../lib/date';
import { doneCount, isCounted, sortWeights, streak } from '../lib/stats';
import { changeDay } from '../lib/dayActions';
import { Bar, Card, NumField, parseNum, Ring, SectionTitle } from '../components/ui';
import { WeightSheet } from '../components/WeightSheet';

const GLASS = 250;
const WATER_GOAL = 2000;
const PROTEIN_MIN = 110;
const PROTEIN_MAX = 120;
const PROTEIN_QUICK: { label: string; g: number }[] = [
  { label: 'Яйцо', g: 6 },
  { label: 'Творог 250 г', g: 40 },
  { label: 'Курица 200 г', g: 46 },
  { label: 'Skyr', g: 20 },
  { label: 'Молоко 300 мл', g: 10 },
];

export function TodayTab({ day, setDay }: { day: string; setDay: (d: string) => void }) {
  const s = useSettings();
  const today = todayKey();
  const rec = useLiveQuery(() => db.days.get(day), [day]) ?? emptyDay(day);
  const allDays = useLiveQuery(() => db.days.toArray(), []) ?? [];
  const weights = useLiveQuery(() => db.weights.toArray(), []) ?? [];
  const [weightOpen, setWeightOpen] = useState(false);
  const [customProtein, setCustomProtein] = useState('');

  const dayMap = useMemo(() => new Map(allDays.map((d) => [d.date, d])), [allDays]);
  const series = streak(dayMap, s.habits, s.threshold, today);
  const sorted = sortWeights(weights);
  const current = sorted[sorted.length - 1]?.kg;
  const daysLeft = Math.max(0, diffDays(s.finishDate, today));
  const done = doneCount(rec, s.habits);
  const need = Math.min(s.threshold, s.habits.length);
  const counted = isCounted(rec, s.habits, s.threshold);
  const ringVal = current != null ? (current - s.startWeight) / (s.finalGoal - s.startWeight) : 0;
  const isToday = day === today;
  const minDay = s.startDate < today ? s.startDate : addDays(today, -30);

  const toggle = (id: string) => changeDay(day, (d) => void (d.checks[id] = !d.checks[id]));
  const addWater = (ml: number) =>
    changeDay(day, (d) => {
      d.water = Math.max(0, d.water + ml);
      if (ml > 0 && d.water >= WATER_GOAL && s.habits.some((h) => h.id === 'water')) d.checks.water = true;
    });
  const addProtein = (g: number) =>
    changeDay(day, (d) => {
      d.protein = Math.max(0, d.protein + g);
      d.proteinLog = [...(d.proteinLog ?? []), g];
      if (d.protein >= PROTEIN_MIN && s.habits.some((h) => h.id === 'protein')) d.checks.protein = true;
    });
  const undoProtein = () =>
    changeDay(day, (d) => {
      const last = d.proteinLog?.pop();
      if (last != null) d.protein = Math.max(0, d.protein - last);
    });

  return (
    <div className="space-y-4">
      {/* --- Шапка: обратный отсчёт, серия, вес --- */}
      <header className="anim-in rounded-3xl bg-gradient-to-br from-brand to-[#0e1f45] p-4 shadow-xl shadow-brand/20">
        <div className="flex items-center gap-4">
          <button onClick={() => setWeightOpen(true)} aria-label="Записать вес" className="rounded-full transition active:scale-95">
            <Ring value={ringVal} size={104} stroke={10}>
              {current != null ? (
                <>
                  <span className="font-display text-2xl leading-none">{String(current).replace('.', ',')}</span>
                  <span className="text-[11px] text-white/70">кг</span>
                </>
              ) : (
                <Scale size={28} className="text-white/80" />
              )}
            </Ring>
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/60">До 1 июня 2027</p>
            <p className="font-display text-3xl leading-tight">
              {daysLeft} <span className="text-lg">{plural(daysLeft, ['день', 'дня', 'дней'])}</span>
            </p>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm">
              <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${series > 0 ? 'bg-accent/90' : 'bg-white/10 text-white/70'}`}>
                <Flame size={16} className={series > 0 ? 'fill-yellow-300 text-yellow-300' : ''} />
                {series} {plural(series, ['день', 'дня', 'дней'])} подряд
              </span>
            </div>
            <p className="mt-1.5 text-xs text-white/70">
              {s.startWeight} → {s.finalGoal} кг
              {current != null && ` · ${Math.round(Math.max(0, Math.min(1, ringVal)) * 100)}%`}
            </p>
          </div>
        </div>
        {current == null && (
          <button className="btn-accent mt-4 w-full" onClick={() => setWeightOpen(true)}>
            <Scale size={20} /> Запиши первый вес
          </button>
        )}
      </header>

      {/* --- Переключатель дня --- */}
      <div className="flex items-center gap-2">
        <button className="icon-btn" aria-label="Предыдущий день" disabled={day <= minDay} onClick={() => setDay(addDays(day, -1))}>
          <ChevronLeft />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <p className="truncate font-semibold">{formatLong(day)}</p>
          {isToday ? (
            <p className="text-xs text-accent">сегодня</p>
          ) : (
            <button className="text-xs text-brand-light underline underline-offset-2" onClick={() => setDay(today)}>
              вернуться к сегодня
            </button>
          )}
        </div>
        <button className="icon-btn" aria-label="Следующий день" disabled={day >= today} onClick={() => setDay(addDays(day, 1))}>
          <ChevronRight />
        </button>
      </div>

      {/* --- Чек-лист --- */}
      <Card>
        <SectionTitle
          right={
            <span className={`rounded-full px-2.5 py-1 text-sm font-bold ${counted ? 'bg-ok/15 text-ok' : 'bg-surface2 text-muted'}`}>
              {done}/{s.habits.length}
            </span>
          }
        >
          Привычки
        </SectionTitle>
        <Bar value={done / need} color={counted ? 'bg-ok' : 'bg-accent'} />
        <p className="mb-3 mt-2 text-sm text-muted">
          {counted ? '🔥 День засчитан! Так держать.' : `Для зачёта дня нужно ${need} из ${s.habits.length} — осталось ${need - done}.`}
        </p>
        <ul className="space-y-2">
          {s.habits.map((h) => {
            const on = !!rec.checks[h.id];
            return (
              <li key={h.id}>
                <button
                  onClick={() => toggle(h.id)}
                  aria-pressed={on}
                  className={`flex min-h-14 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition active:scale-[0.98] ${
                    on ? 'border-accent/40 bg-accent/10' : 'border-line bg-surface2/60'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition ${
                      on ? 'anim-pop border-accent bg-accent text-white' : 'border-muted/50'
                    }`}
                  >
                    {on && <Check size={18} strokeWidth={3} />}
                  </span>
                  <span className={`text-[15px] leading-snug ${on ? 'text-white' : 'text-white/85'}`}>{h.title}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      {/* --- Вода --- */}
      <Card>
        <SectionTitle right={<span className="text-sm font-bold text-brand-light">{(rec.water / 1000).toFixed(2).replace('.', ',')} л</span>}>Вода</SectionTitle>
        <div className="mb-3 flex flex-wrap gap-1.5" aria-hidden>
          {Array.from({ length: Math.max(8, Math.ceil(rec.water / GLASS)) }, (_, i) => (
            <Droplet key={i} size={26} className={i < rec.water / GLASS ? 'fill-brand-light text-brand-light' : 'text-line'} />
          ))}
        </div>
        <Bar value={rec.water / WATER_GOAL} color="bg-brand-light" />
        <p className="mb-3 mt-2 text-sm text-muted">
          {rec.water / GLASS} {plural(rec.water / GLASS, ['стакан', 'стакана', 'стаканов'])} · цель 2–2,5 л (8–10 стаканов)
        </p>
        <div className="flex gap-2">
          <button className="icon-btn" aria-label="Убрать стакан" disabled={rec.water <= 0} onClick={() => addWater(-GLASS)}>
            <Minus />
          </button>
          <button className="btn-primary flex-1" onClick={() => addWater(GLASS)}>
            <Plus size={20} /> Стакан 250 мл
          </button>
        </div>
      </Card>

      {/* --- Белок --- */}
      <Card>
        <SectionTitle right={<span className="text-sm font-bold text-accent">{rec.protein} г</span>}>Белок</SectionTitle>
        <Bar value={rec.protein / PROTEIN_MIN} color={rec.protein >= PROTEIN_MIN ? 'bg-ok' : 'bg-accent'} />
        <p className="mb-3 mt-2 text-sm text-muted">
          Цель {PROTEIN_MIN}–{PROTEIN_MAX} г
          {rec.protein < PROTEIN_MIN ? ` · осталось ${PROTEIN_MIN - rec.protein} г` : ' · норма выполнена 💪'}
        </p>
        <div className="grid grid-cols-2 gap-2 min-[400px]:grid-cols-3">
          {PROTEIN_QUICK.map((p) => (
            <button key={p.label} className="chip flex-col gap-0 py-1.5 leading-tight" onClick={() => addProtein(p.g)}>
              <span>{p.label}</span>
              <span className="text-xs font-normal text-accent">+{p.g} г</span>
            </button>
          ))}
          <button className="chip gap-1.5 text-muted" disabled={!rec.proteinLog?.length} onClick={undoProtein}>
            <Undo2 size={16} /> Отменить
          </button>
        </div>
        <div className="mt-2 flex gap-2">
          <NumField value={customProtein} onChange={setCustomProtein} placeholder="Свои граммы" ariaLabel="Граммы белка" />
          <button
            className="btn-ghost"
            disabled={!parseNum(customProtein)}
            onClick={() => {
              const g = Math.round(parseNum(customProtein) ?? 0);
              if (g > 0) addProtein(g);
              setCustomProtein('');
            }}
          >
            Добавить
          </button>
        </div>
      </Card>

      <WeightSheet open={weightOpen} onClose={() => setWeightOpen(false)} />
    </div>
  );
}
