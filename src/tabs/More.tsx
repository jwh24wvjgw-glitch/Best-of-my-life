import { PageHeader } from '../components/ui';
import { Schedule } from './more/Schedule';
import { RemindersCard } from './more/Reminders';
import { SettingsCard } from './more/Settings';
import { DataCard } from './more/Data';

export function MoreTab() {
  return (
    <div className="space-y-4">
      <PageHeader title="Ещё" subtitle="Распорядок, напоминания, настройки" />
      <Schedule />
      <RemindersCard />
      <SettingsCard />
      <DataCard />
      <p className="pb-2 text-center text-xs text-muted">«Новая жизнь» · данные хранятся только на этом устройстве</p>
    </div>
  );
}
