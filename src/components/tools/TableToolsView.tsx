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
import { playSoftClick, playTimerFinishedSound } from '../../lib/sound';
import { formatDuration } from '../../lib/scoring';
import { PLAYER_COLORS, type Match, type PlayerProfile } from '../../types/models';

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
      ? activeMatch.players.map((p) => ({ name: p.name, color: p.color }))
      : sourceMode === 'auto' && players.length >= 2
        ? players.map((p) => ({ name: p.name, color: p.color }))
        : Array.from({ length: genericCount }, (_, idx) => ({
            name: `Jugador ${idx + 1}`,
            color: PLAYER_COLORS[idx % PLAYER_COLORS.length].hex,
          }));

  const handlePickStarter = () => {
    if (candidateList.length === 0 || spinning) return;
    setSpinning(true);
    setWinnerName(null);
    let step = 0;
    const totalSteps = 14 + Math.floor(Math.random() * 8);
    const interval = window.setInterval(() => {
      const idx = step % candidateList.length;
      setHighlightedIdx(idx);
      playSoftClick(soundEnabled);
      step += 1;
      if (step >= totalSteps) {
        window.clearInterval(interval);
        const finalIdx = Math.floor(Math.random() * candidateList.length);
        setHighlightedIdx(finalIdx);
        setWinnerName(candidateList[finalIdx].name);
        setSpinning(false);
      }
    }, 80);
  };

  // 2. Lanzador de dados
  const [dieSides, setDieSides] = useState<number>(6);
  const [dieCount, setDieCount] = useState<number>(2);
  const [diceResults, setDiceResults] = useState<number[]>([4, 6]);
  const [rollHistory, setRollHistory] = useState<{ label: string; values: number[]; sum: number }[]>([]);

  const handleRollDice = () => {
    playSoftClick(soundEnabled);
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
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Herramientas de mesa
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Todo lo necesario para la mesa: sorteo de inicio, dados y control de turno.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* 1. Selector de jugador inicial */}
        <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  <Sparkles className="h-4.5 w-4.5" />
                </div>
                <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                  Jugador inicial
                </h3>
              </div>

              {(activeMatch || players.length >= 2) && (
                <button
                  type="button"
                  onClick={() =>
                    setSourceMode((prev) => (prev === 'auto' ? 'custom' : 'auto'))
                  }
                  className="rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                >
                  {sourceMode === 'auto' ? 'Usar números' : activeMatch ? 'De la partida' : 'Mis perfiles'}
                </button>
              )}
            </div>

            {sourceMode === 'custom' && (
              <div className="mb-3 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-950/40">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Número de jugadores:
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setGenericCount((c) => Math.max(2, c - 1))}
                    className="h-7 w-7 rounded-lg bg-white font-bold shadow-xs dark:bg-slate-800"
                  >
                    -
                  </button>
                  <span className="w-6 text-center text-sm font-extrabold tabular-nums">
                    {genericCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGenericCount((c) => Math.min(12, c + 1))}
                    className="h-7 w-7 rounded-lg bg-white font-bold shadow-xs dark:bg-slate-800"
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
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? 'scale-105 border-amber-500 bg-amber-100 text-amber-950 shadow-sm dark:bg-amber-900/60 dark:text-amber-100'
                        : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300'
                    }`}
                  >
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: cand.color }} />
                    {cand.name}
                  </span>
                );
              })}
            </div>

            {winnerName && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-center dark:border-amber-800/60 dark:bg-amber-950/30">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                  Empieza la partida
                </p>
                <p className="mt-0.5 text-xl font-black text-amber-950 dark:text-white">
                  {winnerName}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={spinning}
            onClick={handlePickStarter}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-amber-600 disabled:opacity-60"
          >
            <Shuffle className="h-4 w-4" />
            {spinning ? 'Sorteando...' : 'Sortear jugador inicial'}
          </button>
        </section>

        {/* 2. Lanzador de dados */}
        <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="mb-3 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Dices className="h-4.5 w-4.5" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Lanzador de dados
              </h3>
            </div>

            <div className="mb-3 grid grid-cols-6 gap-1.5">
              {DIE_SIDES.map((sides) => (
                <button
                  key={sides}
                  type="button"
                  onClick={() => setDieSides(sides)}
                  className={`rounded-xl py-2 text-xs font-extrabold transition ${
                    dieSides === sides
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  d{sides}
                </button>
              ))}
            </div>

            <div className="mb-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 dark:bg-slate-950/40">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Cantidad de dados:
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDieCount((c) => Math.max(1, c - 1))}
                  className="h-8 w-8 rounded-lg bg-white font-bold shadow-xs dark:bg-slate-800"
                >
                  -
                </button>
                <span className="w-7 text-center text-sm font-extrabold tabular-nums">
                  {dieCount}
                </span>
                <button
                  type="button"
                  onClick={() => setDieCount((c) => Math.min(12, c + 1))}
                  className="h-8 w-8 rounded-lg bg-white font-bold shadow-xs dark:bg-slate-800"
                >
                  +
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-950/40">
              <div className="flex flex-wrap justify-center gap-2">
                {diceResults.map((val, idx) => (
                  <span
                    key={idx}
                    className="flex h-11 min-w-11 items-center justify-center rounded-xl border border-indigo-200 bg-white px-2.5 text-lg font-black text-indigo-700 shadow-xs tabular-nums dark:border-indigo-900/60 dark:bg-slate-900 dark:text-indigo-300"
                  >
                    {val}
                  </span>
                ))}
              </div>
              <p className="mt-2.5 text-xs font-bold text-slate-500 dark:text-slate-400">
                Total:{' '}
                <strong className="text-base text-slate-900 tabular-nums dark:text-white">
                  {diceResults.reduce((a, b) => a + b, 0)}
                </strong>
              </p>
            </div>

            {rollHistory.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {rollHistory.slice(1, 4).map((item, idx) => (
                  <span
                    key={idx}
                    className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500 tabular-nums dark:bg-slate-800 dark:text-slate-400"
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
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Dices className="h-4 w-4" />
            Lanzar {dieCount}d{dieSides}
          </button>
        </section>

        {/* 3. Temporizador y cronómetro de turno */}
        <section className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <Timer className="h-4.5 w-4.5" />
                </div>
                <h3 className="whitespace-nowrap text-base font-extrabold text-slate-900 dark:text-white">
                  Control de turno
                </h3>
              </div>

              <div className="inline-grid grid-cols-2 rounded-xl bg-slate-100 p-0.5 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setClockRunning(false);
                    setClockMode('countdown');
                  }}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    clockMode === 'countdown'
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                      : 'text-slate-500'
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
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                    clockMode === 'stopwatch'
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                      : 'text-slate-500'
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
                    className={`rounded-xl px-2.5 py-1 text-xs font-bold tabular-nums ${
                      presetSeconds === secs
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {secs >= 60 ? `${secs / 60}m` : `${secs}s`}
                  </button>
                ))}
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-center dark:border-slate-800 dark:bg-slate-950/40">
              {activeMatch && activeMatch.players.length > 0 && (
                <p className="mb-1 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  Turno de: {activeMatch.players[turnIndex % activeMatch.players.length].name}
                </p>
              )}
              <div
                className={`text-5xl font-black tracking-tight tabular-nums ${
                  clockMode === 'countdown' && secondsLeft <= 10 && secondsLeft > 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-slate-900 dark:text-white'
                }`}
              >
                {formatDuration(clockMode === 'countdown' ? secondsLeft : stopwatchSeconds)}
              </div>

              {clockMode === 'countdown' && (
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all duration-300 ${
                      secondsLeft <= 10 ? 'bg-rose-500' : 'bg-emerald-500'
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
                    className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1 dark:bg-slate-800/50"
                  >
                    <span className="font-semibold text-slate-600 dark:text-slate-300">
                      {lap.label}
                    </span>
                    <span className="font-bold tabular-nums text-slate-900 dark:text-white">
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
              className={`flex items-center justify-center gap-1.5 rounded-2xl py-3 text-xs font-extrabold text-white transition ${
                clockRunning ? 'bg-amber-500 hover:bg-amber-600' : 'bg-emerald-600 hover:bg-emerald-700'
              }`}
            >
              {clockRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
              {clockRunning ? 'Pausa' : 'Iniciar'}
            </button>

            <button
              type="button"
              onClick={handleNextTurn}
              className="flex items-center justify-center gap-1 rounded-2xl bg-indigo-50 py-3 text-xs font-extrabold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
            >
              <Flag className="h-4 w-4" />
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
              className="flex items-center justify-center gap-1 rounded-2xl border border-slate-200 py-3 text-xs font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
