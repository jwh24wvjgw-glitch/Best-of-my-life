import { PageHeader } from '../components/ui';
import { Stages } from './progress/Stages';
import { Heatmap } from './progress/Heatmap';
import { WeightLog } from './progress/WeightLog';
import { Measurements } from './progress/Measurements';
import { Photos } from './progress/Photos';

export function ProgressTab({ openDay }: { openDay: (d: string) => void }) {
  return (
    <div className="space-y-4">
      <PageHeader title="Прогресс" subtitle="14 декабря 2026 → 1 июня 2027" />
      <Stages />
      <Heatmap openDay={openDay} />
      <WeightLog />
      <Measurements />
      <Photos />
    </div>
  );
}
