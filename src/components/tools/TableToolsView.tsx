import { useEffect, useState } from 'react';
import {
  Dices,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Timer,
} from 'lucide-react';
import { hapticDice } from '../../lib/haptics';
import { formatDuration } from '../../lib/scoring';
import {
  playDiceClatter,
  playTimerFinishedSound,
  playWoodTap,
} from '../../lib/sound';
import {
  PLAYER_COLORS,
  PLAYER_TOKEN_SHAPES,
  type Match,
  type PlayerProfile,
} from '../../types/models';
import { PlayerToken } from '../common/PlayerToken';
import { ChessClockPanel } from './ChessClockPanel';

interface TableToolsViewProps {
  activeMatch: Match | null;
  players: PlayerProfile[];
  soundEnabled: boolean;
}

const DIE_SIDES = [4, 6, 8, 10, 12, 20] as const;

export function TableToolsView({
  activeMatch,
  players,
  soundEnabled,
}: TableToolsViewProps) {
  const [toolFilter, setToolFilter] = useState<'all' | 'chess' | 'table'>('all');
  // 1. Selector de jugador inicial
  const [sourceMode, setSourceMode] = useState<'auto' | 'custom'>(
    activeMatch || players.length >= 2 ? 'auto' : 'custom',
  );
  const [genericCount, setGenericCount] = useState<number>(4);
  const [spinning, setSpinning] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState<number | null>(null);
  const [winnerName, setWinnerName] = useState<string | null>(null);

  const candidateList =
    sourceMode === 'auto' && activeMatch
      ? activeMatch.players.map((p) => ({
          name: p.name,
          color: p.color,
          tokenShape: p.tokenShape ?? 'meeple',
        }))
      : sourceMode === 'auto' && players.length >= 2
        ? players.map((p) => ({
            name: p.name,
            color: p.color,
            tokenShape: p.tokenShape ?? 'meeple',
          }))
        : Array.from({ length: genericCount }, (_, idx) => ({
            name: `Jugador ${idx + 1}`,
            color: PLAYER_COLORS[idx % PLAYER_COLORS.length].hex,
            tokenShape: PLAYER_TOKEN_SHAPES[idx % PLAYER_TOKEN_SHAPES.length].id,
          }));

  const handlePickStarter = () => {
    if (candidateList.length === 0 || spinning) return;
    hapticDice();
    setSpinning(true);
    setWinnerName(null);
    let step = 0;
    const totalSteps = 14 + Math.floor(Math.random() * 8);
    const interval = window.setInterval(() => {
      const idx = step % candidateList.length;
      setHighlightedIdx(idx);
      playWoodTap(soundEnabled, 1 + (step % 3) * 0.08);
      step += 1;
      if (step >= totalSteps) {
        window.clearInterval(interval);
        const finalIdx = Math.floor(Math.random() * candidateList.length);
        setHighlightedIdx(finalIdx);
        setWinnerName(candidateList[finalIdx].name);
        setSpinning(false);
        hapticDice();
      }
    }, 80);
  };

  // 2. Lanzador de dados
  const [dieSides, setDieSides] = useState<number>(6);
  const [dieCount, setDieCount] = useState<number>(2);
  const [diceResults, setDiceResults] = useState<number[]>([4, 6]);
  const [rollHistory, setRollHistory] = useState<
    { label: string; values: number[]; sum: number }[]
  >([]);

  const handleRollDice = () => {
    hapticDice();
    playDiceClatter(soundEnabled);
    const values = Array.from(
      { length: dieCount },
      () => Math.floor(Math.random() * dieSides) + 1,
    );
    const sum = values.reduce((acc, v) => acc + v, 0);
    setDiceResults(values);
    setRollHistory((prev) => [
      { label: `${dieCount}d${dieSides}`, values, sum },
      ...prev.slice(0, 5),
    ]);
  };

  // 3. Temporizador / Cronómetro de turno
  const [clockMode, setClockMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [presetSeconds, setPresetSeconds] = useState<number>(60);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [stopwatchSeconds, setStopwatchSeconds] = useState<number>(0);
  const [clockRunning, setClockRunning] = useState<boolean>(false);
  const [laps, setLaps] = useState<{ label: string; time: string }[]>([]);
  const [turnIndex, setTurnIndex] = useState<number>(0);

  useEffect(() => {
    if (!clockRunning) return;
    const id = window.setInterval(() => {
      if (clockMode === 'countdown') {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setClockRunning(false);
            playTimerFinishedSound(soundEnabled);
            return 0;
          }
          return prev - 1;
        });
      } else {
        setStopwatchSeconds((prev) => prev + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [clockRunning, clockMode, soundEnabled]);

  const selectCountdownPreset = (secs: number) => {
    setClockRunning(false);
    setPresetSeconds(secs);
    setSecondsLeft(secs);
  };

  const handleNextTurn = () => {
    playWoodTap(soundEnabled, 1.15);
    const turnPlayers = activeMatch?.players ?? [];
    const currentTurnName =
      turnPlayers.length > 0
        ? turnPlayers[turnIndex % turnPlayers.length].name
        : `Turno ${laps.length + 1}`;

    if (clockMode === 'countdown') {
      const used = Math.max(0, presetSeconds - secondsLeft);
      setLaps((prev) => [
        { label: currentTurnName, time: formatDuration(used) },
        ...prev.slice(0, 7),
      ]);
      setSecondsLeft(presetSeconds);
      setClockRunning(true);
    } else {
      setLaps((prev) => [
        { label: currentTurnName, time: formatDuration(stopwatchSeconds) },
        ...prev.slice(0, 7),
      ]);
      setStopwatchSeconds(0);
    }

    if (turnPlayers.length > 0) {
      setTurnIndex((prev) => (prev + 1) % turnPlayers.length);
    }
  };

  const countdownProgress =
    presetSeconds > 0 ? Math.max(0, Math.min(100, (secondsLeft / presetSeconds) * 100)) : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
            Herramientas de mesa
          </h2>
          <p className="text-sm font-medium text-[var(--ink-muted)]">
            Sorteo de inicio, dados de madera, control de turno y reloj de ajedrez.
          </p>
        </div>

        <div className="tile-panel inline-grid grid-cols-3 gap-1 p-1">
          {(
            [
              { id: 'all', label: 'Todas' },
              { id: 'chess', label: 'Ajedrez' },
              { id: 'table', label: 'Dados y turno' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setToolFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-bold transition ${
                toolFilter === tab.id
                  ? 'border border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-[0_1px_0_var(--shadow-tile)]'
                  : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {(toolFilter === 'all' || toolFilter === 'table') && (
        <div className="grid gap-5 lg:grid-cols-3">
        {/* 1. Selector de jugador inicial */}
        <section className="tile-card flex flex-col justify-between p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]">
                  <Sparkles className="h-4.5 w-4.5" strokeWidth={2.25} />
                </div>
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Jugador inicial
                </h3>
              </div>

              {(activeMatch || players.length >= 2) && (
                <button
                  type="button"
                  onClick={() =>
                    setSourceMode((prev) => (prev === 'auto' ? 'custom' : 'auto'))
                  }
                  className="tile-btn-sm bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)]"
                >
                  {sourceMode === 'auto'
                    ? 'Usar números'
                    : activeMatch
                      ? 'De la partida'
                      : 'Mis perfiles'}
                </button>
              )}
            </div>

            {sourceMode === 'custom' && (
              <div className="tile-panel mb-3 flex items-center justify-between px-3 py-2">
                <span className="text-xs font-bold text-[var(--ink)]">
                  Número de jugadores:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGenericCount((c) => Math.max(2, c - 1))}
                    className="tile-btn-sm h-8 w-8 bg-[var(--bg-tile)] font-extrabold text-[var(--ink)]"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm font-extrabold text-[var(--ink)] tabular-nums">
                    {genericCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGenericCount((c) => Math.min(12, c + 1))}
                    className="tile-btn-sm h-8 w-8 bg-[var(--bg-tile)] font-extrabold text-[var(--ink)]"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {candidateList.map((cand, idx) => {
                const isSelected = highlightedIdx === idx;
                return (
                  <span
                    key={`${cand.name}-${idx}`}
                    className={`inline-flex items-center gap-1.5 rounded-lg border-2 border-[var(--border-tile)] px-3 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? 'scale-105 bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)] shadow-[0_3px_0_var(--shadow-tile)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                    }`}
                  >
                    <PlayerToken color={cand.color} shape={cand.tokenShape} size="xs" />
                    {cand.name}
                  </span>
                );
              })}
            </div>

            {winnerName && (
              <div className="mt-4 rounded-xl border-2 border-[var(--border-tile)] bg-[var(--accent-ochre)]/30 px-4 py-3 text-center shadow-[0_3px_0_var(--shadow-tile)]">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  Empieza la partida
                </p>
                <p className="font-display mt-0.5 text-xl font-bold text-[var(--ink)]">
                  {winnerName}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={handlePickStarter}
            className="tile-btn mt-4 flex min-h-12 w-full items-center justify-center gap-2 bg-[var(--accent-ochre)] px-4 py-3 text-sm font-extrabold text-[var(--accent-ochre-ink)]"
          >
            <Shuffle className="h-4 w-4" strokeWidth={2.25} />
            {spinning ? 'Sorteando...' : 'Sortear jugador inicial'}
          </button>
        </section>

        {/* 2. Lanzador de dados */}
        <section className="tile-card flex flex-col justify-between p-5">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]">
                <Dices className="h-4.5 w-4.5" strokeWidth={2.25} />
              </div>
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                Lanzador de dados
              </h3>
            </div>

            <div className="mb-3 grid grid-cols-6 gap-1.5">
              {DIE_SIDES.map((sides) => (
                <button
                  key={sides}
                  type="button"
                  onClick={() => setDieSides(sides)}
                  className={`tile-btn-sm min-h-11 py-2 text-xs font-extrabold tabular-nums ${
                    dieSides === sides
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                      : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                  }`}
                >
                  d{sides}
                </button>
              ))}
            </div>

            <div className="tile-panel mb-4 flex items-center justify-between px-3 py-2">
              <span className="text-xs font-bold text-[var(--ink)]">Cantidad de dados:</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDieCount((c) => Math.max(1, c - 1))}
                  className="tile-btn-sm h-9 w-9 bg-[var(--bg-tile)] font-extrabold text-[var(--ink)]"
                >
                  -
                </button>
                <span className="w-7 text-center text-sm font-extrabold text-[var(--ink)] tabular-nums">
                  {dieCount}
                </span>
                <button
                  type="button"
                  onClick={() => setDieCount((c) => Math.min(12, c + 1))}
                  className="tile-btn-sm h-9 w-9 bg-[var(--bg-tile)] font-extrabold text-[var(--ink)]"
                >
                  +
                </button>
              </div>
            </div>

            <div className="tile-panel p-4 text-center">
              <div className="flex flex-wrap justify-center gap-2.5">
                {diceResults.map((val, idx) => (
                  <span
                    key={idx}
                    className="flex h-12 min-w-12 items-center justify-center rounded-lg border-2 border-[var(--border-tile)] bg-[var(--bg-tile)] px-3 text-xl font-extrabold text-[var(--ink)] tabular-nums shadow-[0_3px_0_var(--shadow-tile)]"
                  >
                    {val}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs font-bold text-[var(--ink-muted)]">
                Total:{' '}
                <strong className="text-base text-[var(--ink)] tabular-nums">
                  {diceResults.reduce((a, b) => a + b, 0)}
                </strong>
              </p>
            </div>

            {rollHistory.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {rollHistory.slice(1, 4).map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded-md border border-[var(--border-tile)]/40 bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink-muted)] tabular-nums"
                  >
                    {item.label}: {item.sum}
                  </span>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={handleRollDice}
            className="tile-btn mt-4 flex min-h-12 w-full items-center justify-center gap-2 bg-[var(--accent-primary)] px-4 py-3 text-sm font-extrabold text-[var(--accent-primary-ink)]"
          >
            <Dices className="h-4 w-4" strokeWidth={2.25} />
            Lanzar {dieCount}d{dieSides}
          </button>
        </section>

        {/* 3. Temporizador y cronómetro de turno */}
        <section className="tile-card flex flex-col justify-between p-5">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]">
                  <Timer className="h-4.5 w-4.5" strokeWidth={2.25} />
                </div>
                <h3 className="font-display whitespace-nowrap text-base font-bold text-[var(--ink)]">
                  Control de turno
                </h3>
              </div>

              <div className="tile-panel inline-grid grid-cols-2 gap-1 p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setClockRunning(false);
                    setClockMode('countdown');
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold ${
                    clockMode === 'countdown'
                      ? 'border border-[var(--border-tile)] bg-[var(--bg-tile)] text-[var(--ink)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Temporizador
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setClockRunning(false);
                    setClockMode('stopwatch');
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-[11px] font-bold ${
                    clockMode === 'stopwatch'
                      ? 'border border-[var(--border-tile)] bg-[var(--bg-tile)] text-[var(--ink)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Cronómetro
                </button>
              </div>
            </div>

            {clockMode === 'countdown' && (
              <div className="mb-3 flex flex-wrap gap-1.5">
                {[30, 60, 90, 120, 180, 300].map((secs) => (
                  <button
                    key={secs}
                    type="button"
                    onClick={() => selectCountdownPreset(secs)}
                    className={`tile-btn-sm px-2.5 py-1.5 text-xs font-extrabold tabular-nums ${
                      presetSeconds === secs
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                    }`}
                  >
                    {secs >= 60 ? `${secs / 60}m` : `${secs}s`}
                  </button>
                ))}
              </div>
            )}

            <div className="tile-panel p-4 text-center">
              {activeMatch && activeMatch.players.length > 0 && (
                <p className="mb-1 text-xs font-extrabold text-[var(--accent-primary)]">
                  Turno de: {activeMatch.players[turnIndex % activeMatch.players.length].name}
                </p>
              )}
              <div
                className={`text-5xl font-extrabold tracking-tight tabular-nums ${
                  clockMode === 'countdown' && secondsLeft <= 10 && secondsLeft > 0
                    ? 'text-[var(--accent-warm)]'
                    : 'text-[var(--ink)]'
                }`}
              >
                {formatDuration(clockMode === 'countdown' ? secondsLeft : stopwatchSeconds)}
              </div>

              {clockMode === 'countdown' && (
                <div className="mt-3 h-3 w-full overflow-hidden rounded-md border-2 border-[var(--border-tile)] bg-[var(--bg-tile)]">
                  <div
                    className={`h-full transition-all duration-300 ${
                      secondsLeft <= 10
                        ? 'bg-[var(--accent-warm)]'
                        : 'bg-[var(--accent-primary)]'
                    }`}
                    style={{ width: `${countdownProgress}%` }}
                  />
                </div>
              )}
            </div>

            {laps.length > 0 && (
              <div className="mt-3 max-h-24 space-y-1 overflow-y-auto text-xs">
                {laps.map((lap, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-md border border-[var(--border-tile)]/35 bg-[var(--bg-secondary)]/60 px-2.5 py-1"
                  >
                    <span className="font-bold text-[var(--ink)]">{lap.label}</span>
                    <span className="font-extrabold text-[var(--ink)] tabular-nums">
                      {lap.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setClockRunning((r) => !r)}
              className={`tile-btn flex min-h-12 items-center justify-center gap-1.5 py-2.5 text-xs font-extrabold ${
                clockRunning
                  ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                  : 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
              }`}
            >
              {clockRunning ? (
                <Pause className="h-4 w-4" strokeWidth={2.25} />
              ) : (
                <Play className="h-4 w-4" strokeWidth={2.25} />
              )}
              {clockRunning ? 'Pausa' : 'Iniciar'}
            </button>

            <button
              type="button"
              onClick={handleNextTurn}
              className="tile-btn flex min-h-12 items-center justify-center gap-1 bg-[var(--bg-secondary)] py-2.5 text-xs font-extrabold text-[var(--ink)]"
            >
              <Flag className="h-4 w-4" strokeWidth={2.25} />
              Turno
            </button>

            <button
              type="button"
              onClick={() => {
                setClockRunning(false);
                setSecondsLeft(presetSeconds);
                setStopwatchSeconds(0);
                setLaps([]);
              }}
              aria-label="Reiniciar reloj"
              className="tile-btn flex min-h-12 items-center justify-center gap-1 bg-[var(--bg-tile)] py-2.5 text-xs font-bold text-[var(--ink)]"
            >
              <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
              Reset
            </button>
          </div>
        </section>
        </div>
      )}

      {(toolFilter === 'all' || toolFilter === 'chess') && (
        <ChessClockPanel soundEnabled={soundEnabled} />
      )}
    </div>
  );
}
