import { useEffect, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`card anim-in ${className}`}>{children}</section>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-lg leading-tight">{children}</h2>
      {right}
    </div>
  );
}

export function PageHeader({ title, subtitle, right }: { title: string; subtitle?: string; right?: ReactNode }) {
  return (
    <header className="mb-4 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl leading-tight">{title}</h1>
        {subtitle && <p className="mt-0.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-sheet max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-safe pt-3"
        style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-line" />
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-xl">{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Закрыть">
            <X size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Confirm({
  open,
  title,
  text,
  okText = 'Да',
  danger,
  onOk,
  onClose,
}: {
  open: boolean;
  title: string;
  text: string;
  okText?: string;
  danger?: boolean;
  onOk: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="mb-5 text-muted">{text}</p>
      <div className="grid grid-cols-2 gap-3">
        <button className="btn-ghost" onClick={onClose}>
          Отмена
        </button>
        <button
          className={danger ? 'btn-danger' : 'btn-accent'}
          onClick={() => {
            onOk();
            onClose();
          }}
        >
          {okText}
        </button>
      </div>
    </Sheet>
  );
}

export function Ring({ value, size = 96, stroke = 10, children, color = 'var(--color-accent)' }: { value: number; size?: number; stroke?: number; children?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset .6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, color = 'bg-accent' }: { value: number; color?: string }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-line">
      <div className={`h-full rounded-full ${color} transition-[width] duration-500`} style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }} />
    </div>
  );
}

export function Empty({ icon, text, action }: { icon: ReactNode; text: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-line px-4 py-6 text-center text-muted">
      <div className="text-brand-light">{icon}</div>
      <p className="text-sm">{text}</p>
      {action}
    </div>
  );
}

/** Числовое поле: принимает и запятую, и точку */
export function NumField({
  value,
  onChange,
  placeholder,
  step = 'any',
  ariaLabel,
  className = '',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  step?: string;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <input
      className={`input ${className}`}
      inputMode="decimal"
      type="text"
      step={step}
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      onChange={(e) => onChange(e.target.value.replace(/[^\d.,]/g, ''))}
    />
  );
}
export const parseNum = (s: string): number | null => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

let toastTimer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string) {
  let el = document.getElementById('nz-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'nz-toast';
    el.setAttribute('role', 'status');
    el.className =
      'fixed left-1/2 z-[60] -translate-x-1/2 rounded-xl bg-surface2 border border-line px-4 py-3 text-sm font-semibold shadow-xl transition-opacity duration-300 max-w-[90vw] text-center';
    el.style.bottom = 'calc(env(safe-area-inset-bottom) + 92px)';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.style.opacity = '1';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    if (el) el.style.opacity = '0';
  }, 2400);
}

/** Поле, которое сохраняет значение при потере фокуса (чтобы не дёргать базу на каждую букву) */
export function LazyInput({
  value,
  onSave,
  className = '',
  ariaLabel,
  placeholder,
  multiline,
}: {
  value: string;
  onSave: (v: string) => void;
  className?: string;
  ariaLabel?: string;
  placeholder?: string;
  multiline?: boolean;
}) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  if (multiline)
    return (
      <textarea
        className={`input resize-none py-2.5 leading-snug [field-sizing:content] ${className}`}
        rows={2}
        value={v}
        aria-label={ariaLabel}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value.replace(/\n/g, ' '))}
        onBlur={() => v !== value && onSave(v)}
        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), (e.target as HTMLTextAreaElement).blur())}
      />
    );
  return (
    <input
      className={`input ${className}`}
      value={v}
      aria-label={ariaLabel}
      placeholder={placeholder}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== value && onSave(v)}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  );
}
