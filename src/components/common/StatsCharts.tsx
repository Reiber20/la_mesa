import { getMatchCumulativeSeries } from '../../lib/scoring';
import type { Match, PlayerTokenShape } from '../../types/models';
import { PlayerToken } from './PlayerToken';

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
      <div className="tavern-panel w-full overflow-hidden p-3">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Gráfica de evolución por rondas"
        >
          {yTicks.map((tick, idx) => {
            const y = yFor(tick);
            return (
              <g key={`${tick}-${idx}`}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border-strong)"
                  strokeOpacity={0.38}
                  strokeDasharray="5 5"
                  strokeWidth={1.2}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="var(--ink-muted)"
                  className="text-[11px] font-bold tabular-nums"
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
              fill="var(--ink-muted)"
              className="text-[11px] font-bold tabular-nums"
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
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={pointsAttr}
                />
                {s.points.map((val, idx) => (
                  <circle
                    key={idx}
                    cx={xFor(idx)}
                    cy={yFor(val)}
                    r="4.5"
                    fill={s.color}
                    stroke="#2A211B"
                    strokeWidth="1.6"
                  />
                ))}
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap gap-2">
        {series.map((s) => {
          const mp = match.players.find((p) => p.id === s.playerId);
          return (
            <span
              key={s.playerId}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-tile)] bg-[var(--bg-tile)] px-2.5 py-1 text-xs font-bold text-[var(--ink)] tabular-nums"
            >
              <PlayerToken color={s.color} shape={mp?.tokenShape} size="xs" />
              <span className="font-display">{s.name}</span> ({s.points[s.points.length - 1]})
            </span>
          );
        })}
      </div>
    </div>
  );
}

export interface PlayerStatRow {
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape | string;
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
        <div key={row.name} className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="flex items-center gap-2 font-bold text-[var(--ink)]">
              <PlayerToken color={row.color} shape={row.tokenShape} size="xs" />
              <span className="font-display truncate">{row.name}</span>
            </span>
            <span className="font-medium text-[var(--ink-muted)] tabular-nums">
              {row.wins}/{row.games} victorias ({row.winRate}%) · Récord: {row.bestScore}
            </span>
          </div>
          <div className="h-4 w-full overflow-hidden rounded-lg border border-[var(--border-tile)] bg-[var(--bg-secondary)]">
            <div
              className="h-full border-r border-[#2A211B]/40 transition-all duration-500"
              style={{
                width: `${Math.max(5, row.winRate)}%`,
                backgroundColor: row.color,
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
