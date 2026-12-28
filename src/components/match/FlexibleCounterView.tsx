import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  Crown,
  Pause,
  Plus,
  Table2,
  Undo2,
} from 'lucide-react';
import {
  computeRoundTotal,
  createId,
  formatDuration,
  rankPlayers,
} from '../../lib/scoring';
import type { Match, ScoreAction } from '../../types/models';
import { NumericKeypadModal } from '../common/NumericKeypadModal';

interface FlexibleCounterViewProps {
  match: Match;
  onUpdateMatch: (updated: Match) => Promise<void>;
  onPauseMatch: (match: Match) => Promise<void>;
  onFinishMatch: (match: Match) => Promise<void>;
}

interface KeypadTarget {
  playerId: string;
  playerName: string;
  roundIndex?: number;
  currentValue: number;
}

export function FlexibleCounterView({
  match,
  onUpdateMatch,
  onPauseMatch,
  onFinishMatch,
}: FlexibleCounterViewProps) {
  const [elapsed, setElapsed] = useState(match.elapsedSeconds);
  const [mobileRoundView, setMobileRoundView] = useState<'active' | 'table'>('active');
  const [keypadTarget, setKeypadTarget] = useState<KeypadTarget | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);

  useEffect(() => {
    setElapsed(match.elapsedSeconds);
  }, [match.id, match.elapsedSeconds]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [match.id]);

  const ranked = rankPlayers(match.players, match.winCondition);
  const rankMap = new Map(ranked.map((r) => [r.player.id, r]));
  const lastAction = match.undoStack[match.undoStack.length - 1];
  const lastActionPlayer = lastAction
    ? match.players.find((p) => p.id === lastAction.playerId)
    : null;

  const targetReachedPlayers =
    match.targetScore !== undefined
      ? match.players.filter((p) => p.score >= match.targetScore!)
      : [];

  const roundCount =
    match.mode === 'rounds'
      ? Math.max(1, ...match.players.map((p) => p.roundScores.length))
      : 0;
  const activeRoundIndex = Math.max(0, match.currentRound - 1);

  const applyFreeDelta = async (playerId: string, delta: number, label?: string) => {
    if (delta === 0) return;
    const now = new Date().toISOString();
    const targetPlayer = match.players.find((p) => p.id === playerId);
    if (!targetPlayer) return;

    const prevScore = targetPlayer.score;
    const nextScore = prevScore + delta;
    const action: ScoreAction = {
      id: createId('act'),
      timestamp: now,
      playerId,
      delta,
      previousScore: prevScore,
      newScore: nextScore,
      label,
    };

    const updatedPlayers = match.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            score: nextScore,
            roundScores: [...p.roundScores, delta],
          }
        : p,
    );

    await onUpdateMatch({
      ...match,
      elapsedSeconds: elapsed,
      players: updatedPlayers,
      undoStack: [...match.undoStack.slice(-49), action],
    });
  };

  const applyRoundDelta = async (playerId: string, roundIdx: number, newValue: number) => {
    const now = new Date().toISOString();
    const targetPlayer = match.players.find((p) => p.id === playerId);
    if (!targetPlayer) return;

    const paddedRounds = [...targetPlayer.roundScores];
    while (paddedRounds.length <= roundIdx) paddedRounds.push(0);

    const prevRoundVal = paddedRounds[roundIdx];
    if (prevRoundVal === newValue) return;

    paddedRounds[roundIdx] = newValue;
    const prevTotal = targetPlayer.score;
    const nextTotal = computeRoundTotal(paddedRounds, match.initialScore);

    const action: ScoreAction = {
      id: createId('act'),
      timestamp: now,
      playerId,
      roundIndex: roundIdx,
      delta: newValue - prevRoundVal,
      previousScore: prevRoundVal,
      newScore: newValue,
      label: `Ronda ${roundIdx + 1}`,
    };

    const updatedPlayers = match.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            roundScores: paddedRounds,
            score: nextTotal,
          }
        : p,
    );

    if (prevTotal === nextTotal && prevRoundVal === newValue) return;

    await onUpdateMatch({
      ...match,
      elapsedSeconds: elapsed,
      players: updatedPlayers,
      undoStack: [...match.undoStack.slice(-49), action],
    });
  };

  const handleUndo = async () => {
    if (match.undoStack.length === 0) return;
    const last = match.undoStack[match.undoStack.length - 1];
    const remaining = match.undoStack.slice(0, -1);

    const updatedPlayers = match.players.map((p) => {
      if (p.id !== last.playerId) return p;
      if (match.mode === 'rounds' && last.roundIndex !== undefined) {
        const rounds = [...p.roundScores];
        rounds[last.roundIndex] = last.previousScore;
        return {
          ...p,
          roundScores: rounds,
          score: computeRoundTotal(rounds, match.initialScore),
        };
      }
      return {
        ...p,
        score: last.previousScore,
        roundScores: p.roundScores.slice(0, -1),
      };
    });

    await onUpdateMatch({
      ...match,
      elapsedSeconds: elapsed,
      players: updatedPlayers,
      undoStack: remaining,
    });
  };

  const handleNextRound = async () => {
    const nextRoundNum = roundCount + 1;
    const updatedPlayers = match.players.map((p) => {
      const rounds = [...p.roundScores];
      while (rounds.length < nextRoundNum) rounds.push(0);
      return {
        ...p,
        roundScores: rounds,
        score: computeRoundTotal(rounds, match.initialScore),
      };
    });

    await onUpdateMatch({
      ...match,
      elapsedSeconds: elapsed,
      currentRound: nextRoundNum,
      players: updatedPlayers,
    });
  };

  return (
    <div className="space-y-4">
      {/* Cabecera de partida */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-xl font-extrabold text-slate-900 dark:text-white">
              {match.title}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(elapsed)}
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
              {match.winCondition === 'lowest' ? 'Gana menor puntuación' : 'Gana mayor puntuación'}
            </span>
            {match.targetScore !== undefined && (
              <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                Meta: {match.targetScore}
              </span>
            )}
          </div>

          {lastAction && lastActionPlayer && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Último cambio: <strong>{lastActionPlayer.name}</strong>{' '}
              <span className="tabular-nums">
                ({lastAction.delta >= 0 ? `+${lastAction.delta}` : lastAction.delta}
                {lastAction.label ? ` en ${lastAction.label}` : ''})
              </span>
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={match.undoStack.length === 0}
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Undo2 className="h-4 w-4" />
            Deshacer
          </button>

          <button
            type="button"
            onClick={() => onPauseMatch({ ...match, elapsedSeconds: elapsed })}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Pause className="h-4 w-4" />
            Pausar
          </button>

          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Finalizar
          </button>
        </div>
      </div>

      {/* Aviso de meta alcanzada */}
      {targetReachedPlayers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              <strong>{targetReachedPlayers.map((p) => p.name).join(', ')}</strong> alcanzó la meta de{' '}
              <strong>{match.targetScore} puntos</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700"
          >
            Cerrar partida
          </button>
        </div>
      )}

      {/* Clasificación en tiempo real */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {ranked.map(({ player, rank, isLeader }) => (
          <div
            key={player.id}
            className={`flex shrink-0 items-center gap-2 rounded-2xl border px-3 py-2 ${
              isLeader
                ? 'border-amber-300 bg-amber-50/70 dark:border-amber-700/60 dark:bg-amber-950/30'
                : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
            }`}
          >
            <span className="text-xs font-extrabold text-slate-400 tabular-nums">{rank}.º</span>
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: player.color }} />
            <span className="text-xs font-bold text-slate-800 dark:text-slate-100">
              {player.name}
            </span>
            <span className="text-sm font-black text-slate-900 tabular-nums dark:text-white">
              {player.score}
            </span>
            {isLeader && <Crown className="h-3.5 w-3.5 text-amber-500" />}
          </div>
        ))}
      </div>

      {/* MODO LIBRE */}
      {match.mode === 'free' && (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {match.players.map((player) => {
            const info = rankMap.get(player.id);
            return (
              <div
                key={player.id}
                className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-4 shadow-xs transition dark:border-slate-800 dark:bg-slate-900"
              >
                <div
                  className="absolute inset-x-0 top-0 h-1.5"
                  style={{ backgroundColor: player.color }}
                />

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ backgroundColor: player.color }}
                    >
                      {player.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-base font-bold text-slate-900 dark:text-white">
                        {player.name}
                      </p>
                      <p className="text-xs font-semibold text-slate-400">
                        Posición {info?.rank ?? 1}.º
                      </p>
                    </div>
                  </div>
                  {info?.isLeader && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Crown className="h-3.5 w-3.5" />
                      Líder
                    </span>
                  )}
                </div>

                {/* Marcador grande táctil */}
                <button
                  type="button"
                  onClick={() =>
                    setKeypadTarget({
                      playerId: player.id,
                      playerName: player.name,
                      currentValue: player.score,
                    })
                  }
                  className="my-3 flex w-full items-center justify-between rounded-2xl bg-slate-50 px-4 py-3 text-left transition hover:bg-slate-100 active:scale-99 dark:bg-slate-950/50 dark:hover:bg-slate-800/70"
                >
                  <span className="text-5xl font-black tracking-tight text-slate-900 tabular-nums dark:text-white">
                    {player.score}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 shadow-xs dark:bg-slate-800 dark:text-slate-300">
                    <Calculator className="h-3.5 w-3.5" />
                    Teclado
                  </span>
                </button>

                {/* Botones rápidos de suma/resta */}
                <div className="grid grid-cols-5 gap-1.5">
                  {[-5, -1, 1, 5, 10].map((delta) => {
                    const isPositive = delta > 0;
                    return (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => applyFreeDelta(player.id, delta)}
                        className={`flex h-12 items-center justify-center rounded-2xl text-sm font-extrabold tabular-nums transition active:scale-95 ${
                          isPositive
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300 dark:hover:bg-emerald-900/60'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-900/60'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODO POR RONDAS */}
      {match.mode === 'rounds' && (
        <div className="space-y-4">
          {/* Barra de control de ronda */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <span className="rounded-xl bg-indigo-600 px-3 py-1 text-xs font-extrabold text-white tabular-nums">
                Ronda {match.currentRound} de {roundCount}
              </span>
              {roundCount > 1 && (
                <div className="flex items-center gap-1">
                  {Array.from({ length: roundCount }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onUpdateMatch({ ...match, currentRound: idx + 1, elapsedSeconds: elapsed })
                      }
                      className={`h-7 min-w-7 rounded-lg px-2 text-xs font-bold tabular-nums transition ${
                        idx === activeRoundIndex
                          ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                          : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      R{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-grid grid-cols-2 rounded-xl bg-slate-100 p-0.5 md:hidden dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setMobileRoundView('active')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    mobileRoundView === 'active'
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                      : 'text-slate-500'
                  }`}
                >
                  Ronda
                </button>
                <button
                  type="button"
                  onClick={() => setMobileRoundView('table')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                    mobileRoundView === 'table'
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                      : 'text-slate-500'
                  }`}
                >
                  Tabla
                </button>
              </div>

              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700"
              >
                <Plus className="h-4 w-4" />
                Nueva ronda
              </button>
            </div>
          </div>

          {/* Entrada rápida de ronda actual */}
          <div
            className={`${
              mobileRoundView === 'table' ? 'hidden md:grid' : 'grid'
            } gap-3 sm:grid-cols-2 lg:grid-cols-3`}
          >
            {match.players.map((player) => {
              const roundVal = player.roundScores[activeRoundIndex] ?? 0;
              return (
                <div
                  key={player.id}
                  className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-3.5 w-3.5 shrink-0 rounded-full"
                        style={{ backgroundColor: player.color }}
                      />
                      <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        {player.name}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                      Total: <strong className="text-slate-900 dark:text-white">{player.score}</strong>
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setKeypadTarget({
                        playerId: player.id,
                        playerName: player.name,
                        roundIndex: activeRoundIndex,
                        currentValue: roundVal,
                      })
                    }
                    className="mb-2.5 flex w-full items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-2.5 dark:bg-slate-950/50"
                  >
                    <span className="text-xs font-semibold text-slate-500">
                      Ronda {activeRoundIndex + 1}
                    </span>
                    <span className="text-3xl font-black text-slate-900 tabular-nums dark:text-white">
                      {roundVal > 0 ? `+${roundVal}` : roundVal}
                    </span>
                  </button>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[-5, -1, 1, 5, 10].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => applyRoundDelta(player.id, activeRoundIndex, roundVal + delta)}
                        className={`flex h-11 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums transition active:scale-95 ${
                          delta > 0
                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-rose-50 text-rose-700 hover:bg-rose-100 dark:bg-rose-950/50 dark:text-rose-300'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta}
                      </button>
                    ))}
                  </div>

                  {match.templateId === 'tpl_skyjo' && roundVal > 0 && (
                    <button
                      type="button"
                      onClick={() => applyRoundDelta(player.id, activeRoundIndex, roundVal * 2)}
                      className="mt-2 w-full rounded-xl border border-sky-200 bg-sky-50 py-1.5 text-[11px] font-bold text-sky-700 hover:bg-sky-100 dark:border-sky-900 dark:bg-sky-950/40 dark:text-sky-300"
                    >
                      Penalización Skyjo ×2 ({roundVal * 2})
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Tabla amplia de todas las rondas */}
          <div
            className={`${
              mobileRoundView === 'active' ? 'hidden md:block' : 'block'
            } overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900`}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Table2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Tabla completa de rondas
                </h3>
              </div>
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Añadir ronda <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40">
                    <th className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                      Ronda
                    </th>
                    {match.players.map((p) => (
                      <th key={p.id} className="px-4 py-2.5 text-center">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-100">
                          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: p.color }} />
                          {p.name}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {Array.from({ length: roundCount }).map((_, rIdx) => (
                    <tr
                      key={rIdx}
                      className={
                        rIdx === activeRoundIndex ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''
                      }
                    >
                      <td className="px-4 py-2.5 text-xs font-bold text-slate-500 tabular-nums">
                        Ronda {rIdx + 1}
                      </td>
                      {match.players.map((p) => {
                        const val = p.roundScores[rIdx] ?? 0;
                        return (
                          <td key={p.id} className="px-2 py-1.5 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                setKeypadTarget({
                                  playerId: p.id,
                                  playerName: p.name,
                                  roundIndex: rIdx,
                                  currentValue: val,
                                })
                              }
                              className="w-full rounded-xl py-1.5 font-semibold text-slate-800 tabular-nums hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                            >
                              {val > 0 ? `+${val}` : val}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-200 bg-slate-50 font-extrabold dark:border-slate-700 dark:bg-slate-950/60">
                    <td className="px-4 py-3 text-xs uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Total
                    </td>
                    {match.players.map((p) => {
                      const isLeader = rankMap.get(p.id)?.isLeader;
                      return (
                        <td
                          key={p.id}
                          className={`px-4 py-3 text-center text-base tabular-nums ${
                            isLeader
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-900 dark:text-white'
                          }`}
                        >
                          {p.score}
                        </td>
                      );
                    })}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Modal teclado numérico */}
      <NumericKeypadModal
        open={Boolean(keypadTarget)}
        title={keypadTarget ? keypadTarget.playerName : ''}
        subtitle={
          keypadTarget?.roundIndex !== undefined
            ? `Editar puntuación de Ronda ${keypadTarget.roundIndex + 1}`
            : 'Introduce suma/resta o valor exacto'
        }
        currentValue={keypadTarget?.currentValue ?? 0}
        defaultMode={keypadTarget?.roundIndex !== undefined ? 'set' : 'delta'}
        onClose={() => setKeypadTarget(null)}
        onConfirm={(resultVal, mode, numericInput) => {
          if (!keypadTarget) return;
          if (match.mode === 'rounds' && keypadTarget.roundIndex !== undefined) {
            applyRoundDelta(keypadTarget.playerId, keypadTarget.roundIndex, resultVal);
          } else {
            const delta = mode === 'delta' ? numericInput : resultVal - keypadTarget.currentValue;
            applyFreeDelta(keypadTarget.playerId, delta, 'Teclado');
          }
        }}
      />

      {/* Confirmación de fin de partida */}
      {confirmFinish && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmFinish(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              ¿Finalizar y guardar partida?
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Se guardará el resultado en el historial y las estadísticas.
            </p>

            <div className="my-4 space-y-2">
              {ranked.map(({ player, rank, isLeader }) => (
                <div
                  key={player.id}
                  className={`flex items-center justify-between rounded-2xl px-3.5 py-2.5 ${
                    isLeader
                      ? 'bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-200'
                      : 'bg-slate-50 dark:bg-slate-800/60'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold">
                    <span className="w-5 text-xs text-slate-400">{rank}.º</span>
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: player.color }} />
                    {player.name}
                    {isLeader && <Crown className="h-4 w-4 text-amber-500" />}
                  </span>
                  <span className="text-base font-black tabular-nums">{player.score}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className="rounded-2xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Seguir jugando
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmFinish(false);
                  await onFinishMatch({ ...match, elapsedSeconds: elapsed });
                }}
                className="rounded-2xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
              >
                Guardar resultado
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
