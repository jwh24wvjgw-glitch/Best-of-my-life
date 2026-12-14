import { useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { Card, SectionTitle, toast } from '../../components/ui';
import { saveSettings, useSettings } from '../../lib/db';
import type { Reminders } from '../../lib/defaults';
import { isIOS, notifStatus, requestPermission, showNotification, type NotifStatus } from '../../lib/reminders';

const STATUS_TEXT: Record<NotifStatus, { ok: boolean; text: string }> = {
  granted: { ok: true, text: 'Уведомления разрешены.' },
  default: { ok: false, text: 'Нужно разрешить уведомления.' },
  denied: { ok: false, text: 'Уведомления запрещены. Включи их в настройках браузера/телефона для этого сайта и перезапусти приложение.' },
  unsupported: { ok: false, text: 'На этом устройстве/браузере уведомления не поддерживаются. Ставь будильники в «Часах» по распорядку.' },
  'ios-not-installed': {
    ok: false,
    text: 'На iPhone уведомления работают только если приложение добавлено на экран «Домой» (iOS 16.4 и новее) и открыто оттуда.',
  },
};

function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-8 w-14 shrink-0 rounded-full transition ${on ? 'bg-accent' : 'bg-line'}`}>
      <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} />
    </button>
  );
}

export function RemindersCard() {
  const s = useSettings();
  const r = s.reminders;
  const [status, setStatus] = useState<NotifStatus>(notifStatus());
  const st = STATUS_TEXT[status];
  const set = (p: Partial<Reminders>) => saveSettings({ reminders: { ...r, ...p } });
  const usable = status === 'granted';

  return (
    <Card>
      <SectionTitle>Напоминания</SectionTitle>
      <div className={`mb-3 flex gap-2 rounded-xl p-3 text-sm ${st.ok ? 'bg-ok/10 text-ok' : 'bg-accent/10 text-accent-soft'}`}>
        {st.ok ? <Bell size={20} className="shrink-0" /> : <BellOff size={20} className="shrink-0" />}
        <p>{st.text}</p>
      </div>
      {status === 'default' && (
        <button className="btn-primary mb-3 w-full" onClick={async () => setStatus(await requestPermission())}>
          <Bell size={18} /> Разрешить уведомления
        </button>
      )}
      <p className="mb-4 text-xs text-muted">
        Честно: приложение работает без сервера, поэтому напоминания приходят, только пока оно открыто или недавно свёрнуто
        {isIOS() ? ' (iPhone быстро «усыпляет» свёрнутые приложения)' : ''}. Для надёжности продублируй отбой будильником.
      </p>

      <div className={`space-y-4 ${usable ? '' : 'opacity-50'}`}>
        <Row label="Вода" on={r.water} onToggle={(v) => set({ water: v })}>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <label>
              <span className="label text-xs">с</span>
              <input type="time" className="input px-2" value={r.waterFrom} onChange={(e) => e.target.value && set({ waterFrom: e.target.value })} />
            </label>
            <label>
              <span className="label text-xs">до</span>
              <input type="time" className="input px-2" value={r.waterTo} onChange={(e) => e.target.value && set({ waterTo: e.target.value })} />
            </label>
            <label>
              <span className="label text-xs">каждые</span>
              <select className="input px-2" value={r.waterEveryH} onChange={(e) => set({ waterEveryH: Number(e.target.value) })}>
                {[1, 2, 3].map((h) => (
                  <option key={h} value={h}>
                    {h} ч
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Row>
        <Row label="Тренировка" on={r.workout} onToggle={(v) => set({ workout: v })}>
          <input type="time" className="input mt-2" aria-label="Время тренировки" value={r.workoutTime} onChange={(e) => e.target.value && set({ workoutTime: e.target.value })} />
        </Row>
        <Row label="Отбой" on={r.bedtime} onToggle={(v) => set({ bedtime: v })}>
          <input type="time" className="input mt-2" aria-label="Время отбоя" value={r.bedtimeTime} onChange={(e) => e.target.value && set({ bedtimeTime: e.target.value })} />
        </Row>
      </div>
      {usable && (
        <button
          className="btn-ghost mt-4 w-full"
          onClick={async () => {
            const ok = await showNotification('Проверка 🔔', 'Если ты это видишь — уведомления работают.');
            if (!ok) toast('Не получилось показать уведомление на этом устройстве');
          }}
        >
          Проверить уведомление
        </button>
      )}
    </Card>
  );
}

function Row({ label, on, onToggle, children }: { label: string; on: boolean; onToggle: (v: boolean) => void; children: React.ReactNode }) {
  return (
    <div>
      <div className="flex min-h-12 items-center justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <Toggle on={on} onChange={onToggle} label={label} />
      </div>
      {on && children}
    </div>
  );
}
