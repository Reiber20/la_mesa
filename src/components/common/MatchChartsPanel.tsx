import { useState } from 'react';
import {
  AreaChart as AreaChartIcon,
  BarChart3,
  ChevronDown,
  ChevronUp,
  PieChart,
  TrendingUp,
} from 'lucide-react';
import { getMatchCumulativeSeries, rankPlayers } from '../../lib/scoring';
import type { Match } from '../../types/models';
import { PlayerToken } from './PlayerToken';

export type LiveChartType = 'line' | 'area' | 'bar' | 'donut';

const CHART_TYPE_STORAGE_KEY = 'micontador-chart-type';

const CHART_TABS: { id: LiveChartType; label: string; icon: typeof TrendingUp }[] = [
  { id: 'line', label: 'Líneas', icon: TrendingUp },
  { id: 'area', label: 'Área', icon: AreaChartIcon },
  { id: 'bar', label: 'Barras', icon: BarChart3 },
  { id: 'donut', label: 'Circular', icon: PieChart },
];

interface MatchChartsPanelProps {
  match: Match;
  title?: string;
  collapsible?: boolean;
  defaultOpen?: boolean;
}

export function MatchChartsPanel({
  match,
  title = 'Gráfica en vivo',
  collapsible = true,
  defaultOpen = true,
}: MatchChartsPanelProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [chartType, setChartType] = useState<LiveChartType>(() => {
    try {
      const saved = localStorage.getItem(CHART_TYPE_STORAGE_KEY);
      if (saved === 'line' || saved === 'area' || saved === 'bar' || saved === 'donut') {
        return saved;
      }
    } catch {
      // Ignorar
    }
    return 'line';
  });

  const selectChartType = (next: LiveChartType) => {
    setChartType(next);
    try {
      localStorage.setItem(CHART_TYPE_STORAGE_KEY, next);
    } catch {
      // Ignorar
    }
  };

  const series = getMatchCumulativeSeries(match);
  const ranked = rankPlayers(match.players, match.winCondition);

  return (
    <section className="tile-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={!collapsible}
          onClick={() => collapsible && setIsOpen((o) => !o)}
          className="flex items-center gap-2 text-left disabled:cursor-default"
        >
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]">
            <TrendingUp className="h-4 w-4" strokeWidth={2.25} />
          </div>
          <div>
            <h3 className="font-display text-sm font-bold text-[var(--ink)]">{title}</h3>
            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
              Evolución y comparativa en tiempo real
            </p>
          </div>
          {collapsible && (
            <span className="ml-1 rounded-md p-1 text-[var(--ink-muted)]">
              {isOpen ? (
                <ChevronUp className="h-4 w-4" strokeWidth={2.25} />
              ) : (
                <ChevronDown className="h-4 w-4" strokeWidth={2.25} />
              )}
            </span>
          )}
        </button>

        {isOpen && (
          <div
            className="tile-panel grid w-full grid-cols-4 gap-1 p-1 sm:w-auto"
            role="tablist"
            aria-label="Tipo de gráfica"
          >
            {CHART_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = chartType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectChartType(tab.id)}
                  className={`flex items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-bold transition sm:px-2.5 ${
                    active
                      ? 'border border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-[0_1px_0_var(--shadow-tile)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2.25} />
                  <span className="truncate">{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {isOpen && (
        <div className="mt-3 space-y-3">
          {(chartType === 'line' || chartType === 'area') && (
            <TimelineSvgChart
              series={series}
              isArea={chartType === 'area'}
              mode={match.mode}
              targetScore={match.targetScore}
            />
          )}

          {chartType === 'bar' && (
            <BarComparisonSvgChart match={match} targetScore={match.targetScore} />
          )}

          {chartType === 'donut' && <DonutShareSvgChart match={match} />}

          {/* Leyenda compartida */}
          <div className="flex flex-wrap gap-2">
            {ranked.map(({ player, rank }) => (
              <span
                key={player.id}
                className="inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--border-tile)] bg-[var(--bg-secondary)]/65 px-2.5 py-1 text-xs font-bold text-[var(--ink)] tabular-nums"
              >
                <span className="text-[var(--ink-muted)]">{rank}.º</span>
                <PlayerToken color={player.color} shape={player.tokenShape} size="xs" />
                <span>{player.name}</span>
                <strong className="font-extrabold">({player.score})</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function TimelineSvgChart({
  series,
  isArea,
  mode,
  targetScore,
}: {
  series: { playerId: string; name: string; color: string; points: number[] }[];
  isArea: boolean;
  mode: Match['mode'];
  targetScore?: number;
}) {
  const maxPointsCount = Math.max(...series.map((s) => s.points.length), 2);
  const allValues = series.flatMap((s) => s.points);
  if (targetScore !== undefined) allValues.push(targetScore);

  const rawMin = Math.min(...allValues, 0);
  const rawMax = Math.max(...allValues, 10);
  const minVal = rawMin === rawMax ? rawMin - 5 : rawMin;
  const maxVal = rawMin === rawMax ? rawMax + 5 : rawMax;
  const range = maxVal - minVal || 1;

  const width = 580;
  const height = 220;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const xFor = (idx: number) =>
    maxPointsCount <= 1 ? padLeft : padLeft + (idx / (maxPointsCount - 1)) * plotW;
  const yFor = (val: number) => padTop + plotH - ((val - minVal) / range) * plotH;
  const zeroY = yFor(Math.max(minVal, Math.min(maxVal, 0)));

  const yTicks = [minVal, Math.round((minVal + maxVal) / 2), maxVal];
  const stepLabelEvery = maxPointsCount > 10 ? Math.ceil(maxPointsCount / 8) : 1;

  return (
    <div className="tile-panel w-full overflow-hidden p-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label={isArea ? 'Gráfica de área de puntuaciones' : 'Gráfica de líneas de puntuaciones'}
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
                stroke="var(--border-tile)"
                strokeOpacity={0.28}
                strokeDasharray="5 5"
                strokeWidth={1.5}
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

        {/* Línea de meta si existe */}
        {targetScore !== undefined && (
          <g>
            <line
              x1={padLeft}
              y1={yFor(targetScore)}
              x2={width - padRight}
              y2={yFor(targetScore)}
              stroke="var(--accent-ochre)"
              strokeDasharray="6 4"
              strokeWidth={2}
            />
            <text
              x={width - padRight}
              y={Math.max(12, yFor(targetScore) - 5)}
              textAnchor="end"
              fill="var(--ink)"
              className="text-[10px] font-extrabold tabular-nums"
            >
              Meta: {targetScore}
            </text>
          </g>
        )}

        {/* Etiquetas eje X */}
        {Array.from({ length: maxPointsCount }).map((_, idx) => {
          if (idx !== 0 && idx !== maxPointsCount - 1 && idx % stepLabelEvery !== 0) return null;
          const label =
            idx === 0 ? 'Ini' : mode === 'rounds' ? `R${idx}` : `#${idx}`;
          return (
            <text
              key={idx}
              x={xFor(idx)}
              y={height - 8}
              textAnchor="middle"
              fill="var(--ink-muted)"
              className="text-[11px] font-bold tabular-nums"
            >
              {label}
            </text>
          );
        })}

        {/* Áreas rellenas */}
        {isArea &&
          series.map((s) => {
            const firstX = xFor(0);
            const lastX = xFor(s.points.length - 1);
            const polylinePoints = s.points.map((val, idx) => `${xFor(idx)},${yFor(val)}`).join(' ');
            const polygonPoints = `${firstX},${zeroY} ${polylinePoints} ${lastX},${zeroY}`;
            return (
              <polygon
                key={`area-${s.playerId}`}
                points={polygonPoints}
                fill={s.color}
                fillOpacity={0.22}
              />
            );
          })}

        {/* Líneas y nodos */}
        {series.map((s) => {
          const pointsAttr = s.points.map((val, idx) => `${xFor(idx)},${yFor(val)}`).join(' ');
          return (
            <g key={s.playerId}>
              <polyline
                fill="none"
                stroke={s.color}
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pointsAttr}
              />
              {s.points.map((val, idx) => (
                <circle
                  key={idx}
                  cx={xFor(idx)}
                  cy={yFor(val)}
                  r={s.points.length > 14 ? '3.5' : '4.5'}
                  fill={s.color}
                  stroke="#24211E"
                  strokeWidth="2"
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function BarComparisonSvgChart({
  match,
  targetScore,
}: {
  match: Match;
  targetScore?: number;
}) {
  const scores = match.players.map((p) => p.score);
  const allVals = [...scores, 0];
  if (targetScore !== undefined) allVals.push(targetScore);

  const rawMin = Math.min(...allVals);
  const rawMax = Math.max(...allVals, 10);
  const minVal = rawMin === rawMax ? rawMin - 5 : rawMin;
  const maxVal = rawMin === rawMax ? rawMax + 5 : rawMax;
  const range = maxVal - minVal || 1;

  const width = 580;
  const height = 220;
  const padLeft = 44;
  const padRight = 18;
  const padTop = 24;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const yFor = (val: number) => padTop + plotH - ((val - minVal) / range) * plotH;
  const zeroY = yFor(0);

  const count = Math.max(1, match.players.length);
  const slotW = plotW / count;
  const barW = Math.min(54, Math.max(18, slotW * 0.58));

  return (
    <div className="tile-panel w-full overflow-hidden p-3">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Gráfica de barras comparativa de puntuaciones"
      >
        {/* Líneas guía */}
        {[minVal, 0, maxVal]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((tick) => {
            const y = yFor(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="var(--border-tile)"
                  strokeOpacity={tick === 0 ? 0.6 : 0.25}
                  strokeDasharray={tick === 0 ? undefined : '5 5'}
                  strokeWidth={tick === 0 ? 2 : 1.5}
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

        {targetScore !== undefined && (
          <g>
            <line
              x1={padLeft}
              y1={yFor(targetScore)}
              x2={width - padRight}
              y2={yFor(targetScore)}
              stroke="var(--accent-ochre)"
              strokeDasharray="6 4"
              strokeWidth={2}
            />
            <text
              x={width - padRight}
              y={Math.max(12, yFor(targetScore) - 5)}
              textAnchor="end"
              fill="var(--ink)"
              className="text-[10px] font-extrabold tabular-nums"
            >
              Meta: {targetScore}
            </text>
          </g>
        )}

        {match.players.map((p, idx) => {
          const cx = padLeft + idx * slotW + slotW / 2;
          const x = cx - barW / 2;
          const valY = yFor(p.score);
          const rectY = p.score >= 0 ? valY : zeroY;
          const rectH = Math.max(3, Math.abs(valY - zeroY));
          const shortName = p.name.length > 9 ? `${p.name.slice(0, 8)}…` : p.name;

          return (
            <g key={p.id}>
              <rect
                x={x}
                y={rectY}
                width={barW}
                height={rectH}
                rx="5"
                fill={p.color}
                stroke="#24211E"
                strokeWidth="2"
              />
              <text
                x={cx}
                y={p.score >= 0 ? rectY - 6 : rectY + rectH + 14}
                textAnchor="middle"
                fill="var(--ink)"
                className="text-[12px] font-extrabold tabular-nums"
              >
                {p.score}
              </text>
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fill="var(--ink-muted)"
                className="text-[11px] font-bold"
              >
                {shortName}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function DonutShareSvgChart({ match }: { match: Match }) {
  const positivePlayers = match.players.filter((p) => p.score > 0);
  const totalPositive = positivePlayers.reduce((sum, p) => sum + p.score, 0);

  if (totalPositive <= 0) {
    return (
      <div className="tile-panel flex h-44 items-center justify-center p-4 text-center">
        <p className="text-xs font-bold text-[var(--ink-muted)]">
          Suma puntos positivos para visualizar el reparto circular entre jugadores.
        </p>
      </div>
    );
  }

  const size = 210;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = 86;
  const innerR = 48;

  const polarToCartesian = (r: number, angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return {
      x: cx + r * Math.cos(rad),
      y: cy + r * Math.sin(rad),
    };
  };

  let currentAngle = 0;

  return (
    <div className="tile-panel flex flex-col items-center justify-center gap-4 p-4 sm:flex-row sm:justify-around">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label="Gráfica circular de reparto de puntos"
      >
        {positivePlayers.length === 1 ? (
          <g>
            <circle
              cx={cx}
              cy={cy}
              r={outerR}
              fill={positivePlayers[0].color}
              stroke="#24211E"
              strokeWidth="2.2"
            />
            <circle
              cx={cx}
              cy={cy}
              r={innerR}
              fill="var(--bg-tile)"
              stroke="#24211E"
              strokeWidth="2.2"
            />
          </g>
        ) : (
          positivePlayers.map((p) => {
            const sliceDeg = (p.score / totalPositive) * 360;
            const startAngle = currentAngle;
            const endAngle = currentAngle + sliceDeg;
            currentAngle = endAngle;

            const largeArc = sliceDeg > 180 ? 1 : 0;
            const p1 = polarToCartesian(outerR, startAngle);
            const p2 = polarToCartesian(outerR, endAngle);
            const p3 = polarToCartesian(innerR, endAngle);
            const p4 = polarToCartesian(innerR, startAngle);

            const d = [
              `M ${p1.x} ${p1.y}`,
              `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
              `L ${p3.x} ${p3.y}`,
              `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
              'Z',
            ].join(' ');

            return (
              <path
                key={p.id}
                d={d}
                fill={p.color}
                stroke="#24211E"
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
            );
          })
        )}

        <circle
          cx={cx}
          cy={cy}
          r={innerR - 2}
          fill="var(--bg-tile)"
        />
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          fill="var(--ink-muted)"
          className="text-[10px] font-extrabold uppercase"
        >
          Total
        </text>
        <text
          x={cx}
          y={cy + 15}
          textAnchor="middle"
          fill="var(--ink)"
          className="text-lg font-extrabold tabular-nums"
        >
          {totalPositive}
        </text>
      </svg>

      <div className="w-full max-w-xs space-y-1.5">
        {positivePlayers.map((p) => {
          const pct = Math.round((p.score / totalPositive) * 100);
          return (
            <div
              key={p.id}
              className="flex items-center justify-between rounded-lg border border-[var(--border-tile)]/40 bg-[var(--bg-tile)] px-3 py-1.5 text-xs font-bold"
            >
              <span className="flex items-center gap-2 truncate text-[var(--ink)]">
                <PlayerToken color={p.color} shape={p.tokenShape} size="xs" />
                <span className="truncate">{p.name}</span>
              </span>
              <span className="shrink-0 text-[var(--ink)] tabular-nums">
                {p.score} pts ({pct}%)
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
