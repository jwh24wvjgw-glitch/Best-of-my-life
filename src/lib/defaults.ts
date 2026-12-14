export interface Habit {
  id: string;
  title: string;
}
export interface ScheduleItem {
  id: string;
  time: string; // HH:MM
  text: string;
}
export interface ShopItem {
  id: string;
  text: string;
  done: boolean;
}
export interface Reminders {
  water: boolean;
  waterFrom: string;
  waterTo: string;
  waterEveryH: number;
  workout: boolean;
  workoutTime: string;
  bedtime: boolean;
  bedtimeTime: string;
}
export interface Settings {
  height: number;
  startWeight: number;
  summerGoal: number;
  finalGoal: number;
  startDate: string;
  finishDate: string;
  threshold: number;
  habits: Habit[];
  workdaySchedule: ScheduleItem[];
  weekendSchedule: ScheduleItem[];
  shopping: ShopItem[];
  reminders: Reminders;
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

/** Стабильные id привычек: water / protein / train автоматически отмечаются из счётчиков и тренировки */
export const DEFAULT_HABITS: Habit[] = [
  { id: 'wake', title: 'Встал вовремя' },
  { id: 'train', title: 'Тренировка по плану (или день отдыха по плану)' },
  { id: 'meals', title: '4–5 приёмов пищи (~3000 ккал)' },
  { id: 'protein', title: 'Белок в каждом приёме (110–120 г)' },
  { id: 'water', title: '2 литра воды' },
  { id: 'self', title: '20 минут на себя (теория прав, Bewerbung, книга)' },
  { id: 'nophone', title: 'Без телефона 30 мин перед сном' },
  { id: 'sleep', title: 'Сон 8 часов' },
];

const s = (time: string, text: string): ScheduleItem => ({ id: uid(), time, text });

export const DEFAULT_WORKDAY: ScheduleItem[] = [
  s('08:00', 'Подъём, стакан воды'),
  s('08:20', 'Завтрак: овсянка на молоке, банан, арахисовая паста'),
  s('09:00', 'Тренировка (если день по плану) или 20 минут на себя'),
  s('10:30', 'Перекус: творог / Skyr, орехи'),
  s('11:30', 'Обед перед сменой: рис, курица, овощи'),
  s('12:30', 'Смена в ресторане (взять с собой перекус и воду)'),
  s('17:00', 'Перекус на смене'),
  s('22:30', 'Ужин: гречка/макароны + фарш или яйца'),
  s('23:30', 'Телефон в сторону, стакан молока/кефира'),
  s('00:00', 'Отбой'),
];
export const DEFAULT_WEEKEND: ScheduleItem[] = [
  s('08:00', 'Подъём, стакан воды'),
  s('08:30', 'Завтрак: овсянка на молоке, банан, арахисовая паста'),
  s('10:00', 'Тренировка или прогулка'),
  s('11:30', 'Перекус: творог / Skyr, орехи'),
  s('13:30', 'Обед: рис, курица, овощи'),
  s('15:00', 'Закупка на неделю, готовка на 2 дня'),
  s('17:00', 'Перекус'),
  s('19:30', 'Ужин'),
  s('20:30', '20 минут на себя: теория прав, Bewerbung, книга'),
  s('22:30', 'Телефон в сторону, стакан молока/кефира'),
  s('23:00', 'Отбой'),
];

const shop = (text: string): ShopItem => ({ id: uid(), text, done: false });
export const DEFAULT_SHOPPING: ShopItem[] = [
  'Овсянка — 1 кг',
  'Молоко — 5 л',
  'Кефир — 2 л',
  'Бананы — 10 шт',
  'Арахисовая паста — 1 банка',
  'Рис — 1 кг',
  'Курица (филе) — 1,5 кг',
  'Овощи (огурцы, помидоры, морковь, замороженная смесь)',
  'Растительное масло',
  'Творог — 1 кг',
  'Skyr — 3–4 шт',
  'Орехи — 300 г',
  'Мёд',
  'Макароны — 1 кг',
  'Гречка — 1 кг',
  'Фарш — 1 кг',
  'Яйца — 20 шт',
].map(shop);

export const DEFAULT_REMINDERS: Reminders = {
  water: false,
  waterFrom: '09:00',
  waterTo: '21:00',
  waterEveryH: 2,
  workout: false,
  workoutTime: '09:00',
  bedtime: false,
  bedtimeTime: '23:30',
};

export function defaultSettings(): Settings {
  return {
    height: 178,
    startWeight: 58,
    summerGoal: 64,
    finalGoal: 67,
    startDate: '2026-12-14',
    finishDate: '2027-06-01',
    threshold: 6,
    habits: DEFAULT_HABITS.map((h) => ({ ...h })),
    workdaySchedule: DEFAULT_WORKDAY,
    weekendSchedule: DEFAULT_WEEKEND,
    shopping: DEFAULT_SHOPPING,
    reminders: { ...DEFAULT_REMINDERS },
  };
}
