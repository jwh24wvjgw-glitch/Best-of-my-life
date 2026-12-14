export interface Series {
  name: string;
  color: string;
  dashed?: boolean;
  points: { x: number; y: number }[];
  dots?: boolean;
}

/** Простой SVG-график. x — номер дня (или порядковый номер), y — значение. */
export function LineChart({
  series,
  xMin,
  xMax,
  yMin,
  yMax,
  xLabels = [],
  height = 180,
  unit = '',
}: {
  series: Series[];
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
  xLabels?: { x: number; label: string }[];
  height?: number;
  unit?: string;
}) {
  const W = 320;
  const H = height;
  const pl = 34,
    pr = 10,
    pt = 10,
    pb = 22;
  const sx = (x: number) => pl + ((x - xMin) / Math.max(1, xMax - xMin)) * (W - pl - pr);
  const sy = (y: number) => pt + (1 - (y - yMin) / Math.max(0.0001, yMax - yMin)) * (H - pt - pb);
  const span = yMax - yMin;
  const stepY = span <= 4 ? 1 : span <= 10 ? 2 : span <= 25 ? 5 : 10;
  const ticks: number[] = [];
  for (let y = Math.ceil(yMin / stepY) * stepY; y <= yMax + 1e-9; y += stepY) ticks.push(+y.toFixed(2));

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="График">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pl} x2={W - pr} y1={sy(t)} y2={sy(t)} stroke="var(--color-line)" strokeWidth={1} />
            <text x={pl - 6} y={sy(t) + 4} textAnchor="end" fontSize={10} fill="var(--color-muted)">
              {t}
            </text>
          </g>
        ))}
        {xLabels.map((l) => (
          <text key={l.x} x={sx(l.x)} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--color-muted)">
            {l.label}
          </text>
        ))}
        {series.map((s) => {
          if (!s.points.length) return null;
          const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(' ');
          return (
            <g key={s.name}>
              <path d={d} fill="none" stroke={s.color} strokeWidth={s.dashed ? 1.5 : 2.5} strokeDasharray={s.dashed ? '5 5' : undefined} strokeLinejoin="round" strokeLinecap="round" />
              {s.dots !== false &&
                !s.dashed &&
                s.points.map((p, i) => (
                  <circle key={i} cx={sx(p.x)} cy={sy(p.y)} r={3.5} fill="var(--color-bg)" stroke={s.color} strokeWidth={2}>
                    <title>
                      {p.y}
                      {unit}
                    </title>
                  </circle>
                ))}
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
        {series.map((s) => (
          <span key={s.name} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-4" style={{ background: s.color, opacity: s.dashed ? 0.7 : 1 }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}
