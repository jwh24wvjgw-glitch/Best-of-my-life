import confetti from 'canvas-confetti';

export const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function vibrate(pattern: number | number[] = 15) {
  try {
    if ('vibrate' in navigator) navigator.vibrate(pattern);
  } catch {
    /* нет вибрации — молча пропускаем */
  }
}

let ctx: AudioContext | null = null;
/** Нужно вызвать из обработчика нажатия, чтобы iOS разрешил звук позже */
export function unlockAudio() {
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx?.state === 'suspended') void ctx.resume();
  } catch {
    /* ignore */
  }
}
export function beep(times = 3) {
  if (!ctx) return;
  const now = ctx.currentTime;
  for (let i = 0; i < times; i++) {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = i === times - 1 ? 1320 : 880;
    const t = now + i * 0.3;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 0.25);
  }
}

export function celebrate() {
  vibrate([30, 40, 30]);
  if (reducedMotion()) return;
  const colors = ['#ff5a1f', '#ffffff', '#3b6fe0', '#ffb347'];
  confetti({ particleCount: 90, spread: 75, origin: { y: 0.7 }, colors, disableForReducedMotion: true });
  setTimeout(() => confetti({ particleCount: 60, spread: 110, origin: { y: 0.6 }, colors, disableForReducedMotion: true }), 220);
}
