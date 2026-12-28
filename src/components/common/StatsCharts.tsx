import type { Match } from '../../types/models';
import { getMatchCumulativeSeries } from '../../lib/scoring';

interface RoundEvolutionChartProps {
  match: Match;
}

export function RoundEvolutionChart({ match }: RoundEvolutionChartProps) {
  const series = getMatchCumulativeSeries(match);
  const maxPointsCount = Math.max(...series.map((s) => s.points.length), 2);
  const allValues = series.flatMap((s) => s.points);
  const rawMin = Math.min(...allValues, 0);
  const rawMax = Math.max(...allValues, 10);
  const minVal = rawMin === rawMax ? rawMin - 5 : rawMin;
  const maxVal = rawMin === rawMax ? rawMax + 5 : rawMax;
  const range = maxVal - minVal || 1;

  const width = 560;
  const height = 220;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (idx: number) =>
    maxPointsCount <= 1 ? padLeft : padLeft + (idx / (maxPointsCount - 1)) * plotW;
  const yFor = (val: number) => padTop + plotH - ((val - minVal) / range) * plotH;

  const yTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];

  return (
    <div className="space-y-3">
      <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto w-full" role="img" aria-label="Gráfica de evolución por rondas">
          {yTicks.map((tick, idx) => {
            const y = yFor(tick);
            return (
              <g key={`${tick}-${idx}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="currentColor"
                  className="text-slate-200 dark:text-slate-800"
                  strokeDasharray="4 4"
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] tabular-nums dark:fill-slate-400"
                >
                  {tick}
                </text>
              </g>
            );
          })}

          {Array.from({ length: maxPointsCount }).map((_, idx) => (
            <text
              key={idx}
              x={xFor(idx)}
              y={height - 8}
              textAnchor="middle"
              className="fill-slate-500 text-[11px] tabular-nums dark:fill-slate-400"
            >
              {idx === 0 ? 'Ini' : `R${idx}`}
            </text>
          ))}

          {series.map((s) => {
            const pointsAttr = s.points
              .map((val, idx) => `${xFor(idx)},${yFor(val)}`)
              .join(' ');
            return (
              <g key={s.playerId}>
                <polyline
                  fill="none"
                  stroke={s.color}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={pointsAttr}
                />
                {s.points.map((val, idx) => (
                  <circle
                    key={idx}
                    cx={xFor(idx)}
                    cy={yFor(val)}
                    r="4"
                    fill={s.color}
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap gap-2">
        {series.map((s) => (
          <span
            key={s.playerId}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: s.color }} />
            {s.name} ({s.points[s.points.length - 1]})
          </span>
        ))}
      </div>
    </div>
  );
}

export interface PlayerStatRow {
  name: string;
  color: string;
  games: number;
  wins: number;
  winRate: number;
  bestScore: number;
  lowestScore: number;
}

export function WinRateBarChart({ rows }: { rows: PlayerStatRow[] }) {
  if (rows.length === 0) return null;

  return (
    <div className="space-y-3">
      {rows.map((row) => (
        <div key={row.name} className="space-y-1">
          <div className="flex items-center justify-between text-xs sm:text-sm">
            <span className="flex items-center gap-2 font-semibold text-slate-800 dark:text-slate-100">
              <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: row.color }} />
              <span className="truncate">{row.name}</span>
            </span>
            <span className="text-slate-500 tabular-nums dark:text-slate-400">
              {row.wins}/{row.games} victorias ({row.winRate}%) · Récord: {row.bestScore}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(4, row.winRate)}%`,
                backgroundColor: row.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
