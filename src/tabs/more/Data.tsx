import { useRef, useState } from 'react';
import { Download, Upload, AlertTriangle } from 'lucide-react';
import { Card, Confirm, SectionTitle, Sheet, toast } from '../../components/ui';
import { exportData, importData, resetAll } from '../../lib/backup';
import { setKV } from '../../lib/db';

export function DataCard() {
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<File | null>(null);
  const [resetStep, setResetStep] = useState(0);
  const [word, setWord] = useState('');
  const [busy, setBusy] = useState(false);

  return (
    <Card>
      <SectionTitle>Данные</SectionTitle>
      <p className="mb-3 text-sm text-muted">
        Всё хранится только на этом телефоне. Раз в неделю делай <b className="text-white">экспорт</b> и сохраняй файл в «Файлы», Google Диск или отправь себе в мессенджер — при смене телефона просто сделай «Импорт».
      </p>
      <div className="mb-3 grid grid-cols-2 gap-2">
        <button
          className="btn-primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await exportData();
              await setKV('lastExport', Date.now());
              if (r === 'downloaded') toast('Файл сохранён в «Загрузки»');
            } catch {
              toast('Не удалось экспортировать');
            } finally {
              setBusy(false);
            }
          }}
        >
          <Download size={18} /> Экспорт
        </button>
        <button className="btn-ghost" disabled={busy} onClick={() => file.current?.click()}>
          <Upload size={18} /> Импорт
        </button>
        <input
          ref={file}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            setPending(e.target.files?.[0] ?? null);
            e.target.value = '';
          }}
        />
      </div>
      <button className="btn w-full border border-red-500/40 text-red-400" onClick={() => setResetStep(1)}>
        <AlertTriangle size={18} /> Сбросить все данные
      </button>

      <Confirm
        open={!!pending}
        title="Импортировать данные?"
        text="Текущие данные на этом телефоне будут заменены данными из файла."
        okText="Импорт"
        onOk={async () => {
          if (!pending) return;
          setBusy(true);
          try {
            await importData(pending);
            toast('Данные восстановлены ✅');
          } catch (e) {
            toast((e as Error).message || 'Ошибка импорта');
          } finally {
            setBusy(false);
          }
        }}
        onClose={() => setPending(null)}
      />
      <Sheet
        open={resetStep > 0}
        onClose={() => {
          setResetStep(0);
          setWord('');
        }}
        title="Сбросить всё?"
      >
        <p className="mb-3 text-muted">Удалятся отметки, вес, замеры, фото и тренировки. Это нельзя отменить. Сначала лучше сделать экспорт.</p>
        <label className="mb-4 block">
          <span className="label">Для подтверждения напиши: СБРОС</span>
          <input className="input" value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="characters" />
        </label>
        <button
          className="btn-danger w-full"
          disabled={word.trim().toUpperCase() !== 'СБРОС'}
          onClick={async () => {
            await resetAll();
            localStorage.clear();
            setResetStep(0);
            setWord('');
            toast('Все данные удалены');
          }}
        >
          Удалить всё
        </button>
      </Sheet>
    </Card>
  );
}
