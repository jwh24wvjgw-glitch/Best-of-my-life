// Все даты — по локальному времени. Ключ дня: 'YYYY-MM-DD'. toISOString не используем.
export type DayKey = string;

const pad = (n: number) => String(n).padStart(2, '0');

export function toKey(d: Date): DayKey {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
export function parseKey(k: DayKey): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12); // полдень — защита от перехода на летнее время
}
export const todayKey = () => toKey(new Date());

export function addDays(k: DayKey, n: number): DayKey {
  const d = parseKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
}
export function diffDays(a: DayKey, b: DayKey): number {
  return Math.round((parseKey(a).getTime() - parseKey(b).getTime()) / 86400000);
}
/** 0 = понедельник ... 6 = воскресенье */
export function weekdayMon(k: DayKey): number {
  return (parseKey(k).getDay() + 6) % 7;
}
export function startOfWeek(k: DayKey): DayKey {
  return addDays(k, -weekdayMon(k));
}

const MONTHS_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
export const MONTHS_SHORT = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
const WEEKDAYS = ['понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье'];
export const WEEKDAYS_SHORT = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];

export function formatLong(k: DayKey): string {
  const d = parseKey(k);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}, ${WEEKDAYS[weekdayMon(k)]}`;
}
export function formatShort(k: DayKey): string {
  const d = parseKey(k);
  return `${d.getDate()} ${MONTHS_GEN[d.getMonth()]}`;
}
export function formatDM(k: DayKey): string {
  const d = parseKey(k);
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
}

/** Склонение: plural(5, ['день','дня','дней']) */
export function plural(n: number, forms: [string, string, string]): string {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  if (a > 10 && a < 20) return forms[2];
  if (b > 1 && b < 5) return forms[1];
  if (b === 1) return forms[0];
  return forms[2];
}

/** 'HH:MM' <-> минуты */
export const timeToMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
export const minToTime = (m: number) => {
  const x = ((m % 1440) + 1440) % 1440;
  return `${pad(Math.floor(x / 60))}:${pad(x % 60)}`;
};
