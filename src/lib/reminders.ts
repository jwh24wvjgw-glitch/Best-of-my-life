import type { Reminders } from './defaults';
import { minToTime, timeToMin, todayKey } from './date';

export type NotifStatus = 'unsupported' | 'ios-not-installed' | 'denied' | 'default' | 'granted';

export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true;

export function notifStatus(): NotifStatus {
  if (!('Notification' in window)) return isIOS() && !isStandalone() ? 'ios-not-installed' : 'unsupported';
  return Notification.permission as NotifStatus;
}

export async function requestPermission(): Promise<NotifStatus> {
  if (!('Notification' in window)) return notifStatus();
  try {
    await Notification.requestPermission();
  } catch {
    /* старые браузеры */
  }
  return notifStatus();
}

export async function showNotification(title: string, body: string) {
  if (notifStatus() !== 'granted') return false;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (reg) {
      await reg.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: title });
    } else {
      new Notification(title, { body, icon: 'icon-192.png' });
    }
    return true;
  } catch {
    return false;
  }
}

interface Due {
  id: string;
  time: string;
  title: string;
  body: string;
}
export function todaysEvents(r: Reminders): Due[] {
  const out: Due[] = [];
  if (r.water) {
    const step = Math.max(1, r.waterEveryH) * 60;
    for (let m = timeToMin(r.waterFrom); m <= timeToMin(r.waterTo); m += step)
      out.push({ id: `water-${m}`, time: minToTime(m), title: 'Вода 💧', body: 'Выпей стакан воды (250 мл) и отметь в приложении.' });
  }
  if (r.workout) out.push({ id: 'workout', time: r.workoutTime, title: 'Тренировка 💪', body: 'Если сегодня день тренировки — пора! Разминка 5 минут.' });
  if (r.bedtime) out.push({ id: 'bed', time: r.bedtimeTime, title: 'Отбой 🌙', body: 'Телефон в сторону, стакан молока или кефира — и спать.' });
  return out;
}

/** Проверка раз в 30 сек, пока приложение открыто. Сработавшие события запоминаем по дате. */
export function startReminderLoop(get: () => Reminders) {
  const tick = () => {
    if (notifStatus() !== 'granted') return;
    const day = todayKey();
    const key = `nz-fired-${day}`;
    const fired: string[] = JSON.parse(localStorage.getItem(key) || '[]');
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    for (const e of todaysEvents(get())) {
      const t = timeToMin(e.time);
      // окно 10 минут, чтобы не присылать пачку старых уведомлений при открытии
      if (!fired.includes(e.id) && nowMin >= t && nowMin - t <= 10) {
        fired.push(e.id);
        void showNotification(e.title, e.body);
      }
    }
    localStorage.setItem(key, JSON.stringify(fired));
  };
  tick();
  const id = setInterval(tick, 30000);
  return () => clearInterval(id);
}
