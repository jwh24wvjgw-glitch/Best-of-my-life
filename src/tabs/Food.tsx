import { useState } from 'react';
import { Check, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Card, PageHeader, SectionTitle } from '../components/ui';
import { saveSettings, useSettings } from '../lib/db';
import { uid } from '../lib/defaults';
import { vibrate } from '../lib/feedback';

const MEALS = [
  { time: 'Завтрак', items: 'Овсянка 100 г на молоке, банан, ложка арахисовой пасты', kcal: 750, p: 25 },
  { time: 'Обед', items: 'Рис 150 г (сухого), курица 200 г, овощи, ложка масла', kcal: 950, p: 55 },
  { time: 'Перекус', items: 'Творог 250 г с мёдом или Skyr, горсть орехов', kcal: 500, p: 40 },
  { time: 'Ужин', items: 'Макароны или гречка 100 г + фарш 150 г или 3–4 яйца', kcal: 650, p: 30 },
  { time: 'Перед сном', items: 'Стакан молока или кефира', kcal: 150, p: 8 },
];
const RULES = [
  { icon: '🥩', title: 'Белок 110–120 г в день', text: 'Источник белка — в каждом приёме пищи.' },
  { icon: '💧', title: 'Вода 2–2,5 литра', text: 'Стакан утром, стакан к каждому приёму, бутылка с собой на смену.' },
  { icon: '🥤', title: 'Нет аппетита — пей калории', text: 'Молоко + банан + овсянка в блендере ≈ 600 ккал за пару минут.' },
  { icon: '🛒', title: 'Закупка раз в неделю', text: 'По списку ниже. Готовь сразу на 2 дня — меньше соблазна пропустить еду.' },
];

export function FoodTab() {
  const s = useSettings();
  const [text, setText] = useState('');
  const list = s.shopping;
  const done = list.filter((i) => i.done).length;
  const setList = (shopping: typeof list) => saveSettings({ shopping });
  const totalK = MEALS.reduce((a, m) => a + m.kcal, 0);

  return (
    <div className="space-y-4">
      <PageHeader title="Питание" subtitle="≈3000 ккал · 4–5 приёмов в день" />

      <Card>
        <SectionTitle right={<span className="text-sm text-muted">≈{totalK} ккал</span>}>Пример дня</SectionTitle>
        <ol className="space-y-2">
          {MEALS.map((m) => (
            <li key={m.time} className="rounded-xl bg-surface2/70 p-3">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-accent">{m.time}</span>
                <span className="text-xs text-muted">
                  ~{m.kcal} ккал · {m.p} г
                </span>
              </div>
              <p className="mt-0.5 text-[15px] text-white/90">{m.items}</p>
            </li>
          ))}
        </ol>
        <p className="mt-2 text-xs text-muted">Калории и белок примерные — белка в примере с запасом, минимум 110–120 г. Главное — стабильно есть 4–5 раз и следить за весом раз в неделю.</p>
      </Card>

      <Card>
        <SectionTitle>Правила</SectionTitle>
        <ul className="space-y-3">
          {RULES.map((r) => (
            <li key={r.title} className="flex gap-3">
              <span className="text-2xl leading-none" aria-hidden>
                {r.icon}
              </span>
              <div>
                <p className="font-bold">{r.title}</p>
                <p className="text-sm text-muted">{r.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <SectionTitle
          right={
            <button className="chip min-h-10 gap-1.5 text-muted" disabled={!done} onClick={() => setList(list.map((i) => ({ ...i, done: false })))}>
              <RotateCcw size={16} /> Новая неделя
            </button>
          }
        >
          Покупки{' '}
          <span className="text-sm text-muted">
            {done}/{list.length}
          </span>
        </SectionTitle>
        <ul className="space-y-1.5">
          {[...list].sort((a, b) => Number(a.done) - Number(b.done)).map((i) => (
            <li key={i.id} className="flex items-center gap-1">
              <button
                aria-pressed={i.done}
                onClick={() => {
                  vibrate(10);
                  setList(list.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)));
                }}
                className="flex min-h-12 flex-1 items-center gap-3 rounded-xl px-2 text-left transition active:bg-surface2"
              >
                <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 ${i.done ? 'border-ok bg-ok text-bg' : 'border-muted/50'}`}>{i.done && <Check size={16} strokeWidth={3} />}</span>
                <span className={i.done ? 'text-muted line-through' : ''}>{i.text}</span>
              </button>
              <button className="icon-btn bg-transparent text-muted" aria-label={`Удалить «${i.text}»`} onClick={() => setList(list.filter((x) => x.id !== i.id))}>
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!text.trim()) return;
            setList([...list, { id: uid(), text: text.trim(), done: false }]);
            setText('');
          }}
        >
          <input className="input" placeholder="Добавить продукт" value={text} onChange={(e) => setText(e.target.value)} aria-label="Новый продукт" />
          <button className="icon-btn bg-brand" aria-label="Добавить" disabled={!text.trim()}>
            <Plus />
          </button>
        </form>
      </Card>
    </div>
  );
}
