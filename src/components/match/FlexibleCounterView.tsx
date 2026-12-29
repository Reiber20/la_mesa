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
import { hapticScore } from '../../lib/haptics';
import {
  computeRoundTotal,
  createId,
  formatDuration,
  rankPlayers,
} from '../../lib/scoring';
import { playWoodTap } from '../../lib/sound';
import type { Match, ScoreAction } from '../../types/models';
import { MatchChartsPanel } from '../common/MatchChartsPanel';
import { NumericKeypadModal } from '../common/NumericKeypadModal';
import { LeaderCrownBadge, PlayerToken } from '../common/PlayerToken';
import { Flip7RoundModal } from './Flip7RoundModal';

interface FlexibleCounterViewProps {
  match: Match;
  soundEnabled: boolean;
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

interface FloatingDelta {
  key: number;
  delta: number;
}

export function FlexibleCounterView({
  match,
  soundEnabled,
  onUpdateMatch,
  onPauseMatch,
  onFinishMatch,
}: FlexibleCounterViewProps) {
  const [elapsed, setElapsed] = useState(match.elapsedSeconds);
  const [mobileRoundView, setMobileRoundView] = useState<'active' | 'table'>('active');
  const [keypadTarget, setKeypadTarget] = useState<KeypadTarget | null>(null);
  const [flip7Target, setFlip7Target] = useState<{
    playerId: string;
    playerName: string;
    roundIndex: number;
    currentValue: number;
  } | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [bouncingPlayers, setBouncingPlayers] = useState<Record<string, boolean>>({});
  const [floatingDeltas, setFloatingDeltas] = useState<Record<string, FloatingDelta>>({});

  useEffect(() => {
    setElapsed(match.elapsedSeconds);
  }, [match.id, match.elapsedSeconds]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [match.id]);

  const triggerScoreFeedback = (playerId: string, delta: number) => {
    hapticScore();
    playWoodTap(soundEnabled, delta >= 0 ? 1.06 : 0.86);

    setBouncingPlayers((prev) => ({ ...prev, [playerId]: true }));
    window.setTimeout(() => {
      setBouncingPlayers((prev) => ({ ...prev, [playerId]: false }));
    }, 150);

    const effectKey = Date.now() + Math.random();
    setFloatingDeltas((prev) => ({
      ...prev,
      [playerId]: { key: effectKey, delta },
    }));
  };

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

    triggerScoreFeedback(playerId, delta);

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

    const delta = newValue - prevRoundVal;
    triggerScoreFeedback(playerId, delta);

    paddedRounds[roundIdx] = newValue;
    const nextTotal = computeRoundTotal(paddedRounds, match.initialScore);

    const action: ScoreAction = {
      id: createId('act'),
      timestamp: now,
      playerId,
      roundIndex: roundIdx,
      delta,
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

    await onUpdateMatch({
      ...match,
      elapsedSeconds: elapsed,
      players: updatedPlayers,
      undoStack: [...match.undoStack.slice(-49), action],
    });
  };

  const handleUndo = async () => {
    if (match.undoStack.length === 0) return;
    hapticScore();
    playWoodTap(soundEnabled, 0.8);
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
    playWoodTap(soundEnabled, 1.15);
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
      <div className="tile-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display truncate text-xl font-bold text-[var(--ink)]">
              {match.title}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums">
              <Clock className="h-3.5 w-3.5" strokeWidth={2.25} />
              {formatDuration(elapsed)}
            </span>
            <span className="rounded-md border border-[var(--border-tile)] bg-[var(--accent-primary)]/15 px-2.5 py-0.5 text-xs font-bold text-[var(--ink)]">
              {match.winCondition === 'lowest' ? 'Gana menor puntuación' : 'Gana mayor puntuación'}
            </span>
            {match.targetScore !== undefined && (
              <span className="rounded-md border border-[var(--border-tile)] bg-[var(--accent-ochre)]/30 px-2.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums">
                Meta: {match.targetScore}
              </span>
            )}
          </div>

          {lastAction && lastActionPlayer && (
            <p className="mt-1.5 text-xs font-medium text-[var(--ink-muted)]">
              Último movimiento: <strong className="text-[var(--ink)]">{lastActionPlayer.name}</strong>{' '}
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
            className="tile-btn-sm inline-flex min-h-12 items-center gap-1.5 bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-bold text-[var(--ink)]"
          >
            <Undo2 className="h-4 w-4" strokeWidth={2.25} />
            Deshacer
          </button>

          <button
            type="button"
            onClick={() => onPauseMatch({ ...match, elapsedSeconds: elapsed })}
            className="tile-btn-sm inline-flex min-h-12 items-center gap-1.5 bg-[var(--bg-secondary)] px-3.5 py-2 text-xs font-bold text-[var(--ink)]"
          >
            <Pause className="h-4 w-4" strokeWidth={2.25} />
            Pausar
          </button>

          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="tile-btn-sm inline-flex min-h-12 items-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
          >
            <CheckCircle2 className="h-4 w-4" strokeWidth={2.25} />
            Finalizar
          </button>
        </div>
      </div>

      {/* Aviso de meta alcanzada */}
      {targetReachedPlayers.length > 0 && (
        <div className="tile-card flex flex-wrap items-center justify-between gap-3 bg-[var(--accent-ochre)]/25 px-4 py-3 text-sm text-[var(--ink)]">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--accent-warm)]" strokeWidth={2.25} />
            <span>
              <strong>{targetReachedPlayers.map((p) => p.name).join(', ')}</strong> alcanzó la meta de{' '}
              <strong className="tabular-nums">{match.targetScore} puntos</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="tile-btn-sm bg-[var(--accent-warm)] px-3.5 py-2 text-xs font-extrabold text-[var(--accent-warm-ink)]"
          >
            Cerrar partida
          </button>
        </div>
      )}

      {/* Clasificación en tiempo real */}
      <div className="flex gap-2 overflow-x-auto pt-1 pb-1.5">
        {ranked.map(({ player, rank, isLeader }) => (
          <div
            key={player.id}
            className={`flex shrink-0 items-center gap-2 rounded-lg border-2 border-[var(--border-tile)] px-3 py-2 shadow-[0_2px_0_var(--shadow-tile)] ${
              isLeader ? 'bg-[var(--accent-ochre)]/25' : 'bg-[var(--bg-tile)]'
            }`}
          >
            <span className="text-xs font-extrabold text-[var(--ink-muted)] tabular-nums">
              {rank}.º
            </span>
            <PlayerToken color={player.color} shape={player.tokenShape} size="xs" />
            <span className="text-xs font-bold text-[var(--ink)]">{player.name}</span>
            <span className="text-sm font-extrabold text-[var(--ink)] tabular-nums">
              {player.score}
            </span>
            {isLeader && <Crown className="h-3.5 w-3.5 text-[var(--accent-ochre)]" strokeWidth={2.5} />}
          </div>
        ))}
      </div>

      {/* MODO LIBRE */}
      {match.mode === 'free' && (
        <div className="grid gap-4 pt-1 sm:grid-cols-2 lg:grid-cols-3">
          {match.players.map((player) => {
            const info = rankMap.get(player.id);
            const isBouncing = Boolean(bouncingPlayers[player.id]);
            const floatItem = floatingDeltas[player.id];

            return (
              <div key={player.id} className="tile-card relative p-4">
                {/* Franja lacada superior */}
                <div
                  className="mb-3 h-2.5 w-full rounded-sm border border-[var(--border-tile)]"
                  style={{ backgroundColor: player.color }}
                />

                {/* Insignia troquelada de corona en la esquina del líder */}
                {info?.isLeader && (
                  <div className="absolute -top-3 right-3 z-10">
                    <LeaderCrownBadge />
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <PlayerToken color={player.color} shape={player.tokenShape} size="lg" />
                    <div className="min-w-0">
                      <p className="font-display truncate text-base font-bold text-[var(--ink)]">
                        {player.name}
                      </p>
                      <p className="text-xs font-bold text-[var(--ink-muted)] tabular-nums">
                        Posición {info?.rank ?? 1}.º
                      </p>
                    </div>
                  </div>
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
                  className="tile-panel relative my-3 flex w-full items-center justify-between px-4 py-3 text-left transition hover:brightness-98 active:translate-y-[2px]"
                >
                  <div className="relative">
                    <span
                      className={`inline-block text-5xl font-extrabold tracking-tight text-[var(--ink)] tabular-nums transition-transform duration-150 ${
                        isBouncing ? 'scale-110' : 'scale-100'
                      }`}
                    >
                      {player.score}
                    </span>

                    {floatItem && (
                      <span
                        key={floatItem.key}
                        className={`animate-score-float pointer-events-none absolute -top-2 -right-12 rounded-md border-2 border-[var(--border-tile)] px-1.5 py-0.5 text-xs font-extrabold tabular-nums shadow-[0_2px_0_var(--shadow-tile)] ${
                          floatItem.delta >= 0
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                            : 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
                        }`}
                      >
                        {floatItem.delta >= 0 ? `+${floatItem.delta}` : floatItem.delta}
                      </span>
                    )}
                  </div>

                  <span className="tile-btn-sm inline-flex items-center gap-1 bg-[var(--bg-tile)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink)]">
                    <Calculator className="h-3.5 w-3.5" strokeWidth={2.25} />
                    Teclado
                  </span>
                </button>

                {/* Botones rápidos de suma/resta (mínimo 48x48px) */}
                <div className="grid grid-cols-5 gap-2">
                  {[-5, -1, 1, 5, 10].map((delta) => {
                    const isPositive = delta > 0;
                    return (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => applyFreeDelta(player.id, delta)}
                        className={`tile-btn flex min-h-12 min-w-12 items-center justify-center text-sm font-extrabold tabular-nums ${
                          isPositive
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                            : 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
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
          <div className="tile-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-primary)] px-3 py-1 text-xs font-extrabold text-[var(--accent-primary-ink)] tabular-nums">
                Ronda {match.currentRound} de {roundCount}
              </span>
              {roundCount > 1 && (
                <div className="flex flex-wrap items-center gap-1">
                  {Array.from({ length: roundCount }).map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() =>
                        onUpdateMatch({ ...match, currentRound: idx + 1, elapsedSeconds: elapsed })
                      }
                      className={`h-8 min-w-8 rounded-lg border-2 px-2 text-xs font-bold tabular-nums transition ${
                        idx === activeRoundIndex
                          ? 'border-[var(--border-tile)] bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                          : 'border-transparent text-[var(--ink-muted)] hover:bg-[var(--bg-secondary)]'
                      }`}
                    >
                      R{idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="tile-panel inline-grid grid-cols-2 gap-1 p-0.5 md:hidden">
                <button
                  type="button"
                  onClick={() => setMobileRoundView('active')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold ${
                    mobileRoundView === 'active'
                      ? 'border border-[var(--border-tile)] bg-[var(--bg-tile)] text-[var(--ink)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Ronda
                </button>
                <button
                  type="button"
                  onClick={() => setMobileRoundView('table')}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-bold ${
                    mobileRoundView === 'table'
                      ? 'border border-[var(--border-tile)] bg-[var(--bg-tile)] text-[var(--ink)]'
                      : 'text-[var(--ink-muted)]'
                  }`}
                >
                  Tabla
                </button>
              </div>

              <button
                type="button"
                onClick={handleNextRound}
                className="tile-btn-sm inline-flex min-h-11 items-center gap-1.5 bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
              >
                <Plus className="h-4 w-4" strokeWidth={2.25} />
                Nueva ronda
              </button>
            </div>
          </div>

          {/* Entrada rápida de ronda actual */}
          <div
            className={`${
              mobileRoundView === 'table' ? 'hidden md:grid' : 'grid'
            } gap-4 sm:grid-cols-2 lg:grid-cols-3`}
          >
            {match.players.map((player) => {
              const roundVal = player.roundScores[activeRoundIndex] ?? 0;
              const info = rankMap.get(player.id);
              const isBouncing = Boolean(bouncingPlayers[player.id]);
              const floatItem = floatingDeltas[player.id];

              return (
                <div key={player.id} className="tile-card relative p-4">
                  {info?.isLeader && (
                    <div className="absolute -top-3 right-3 z-10">
                      <LeaderCrownBadge />
                    </div>
                  )}

                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <PlayerToken color={player.color} shape={player.tokenShape} size="sm" />
                      <span className="font-display truncate text-sm font-bold text-[var(--ink)]">
                        {player.name}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[var(--ink-muted)] tabular-nums">
                      Total:{' '}
                      <strong
                        className={`inline-block text-sm text-[var(--ink)] transition-transform duration-150 ${
                          isBouncing ? 'scale-110' : 'scale-100'
                        }`}
                      >
                        {player.score}
                      </strong>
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
                    className="tile-panel relative mb-3 flex w-full items-center justify-between px-3.5 py-2.5"
                  >
                    <span className="text-xs font-bold text-[var(--ink-muted)]">
                      Ronda {activeRoundIndex + 1}
                    </span>
                    <div className="relative">
                      <span className="text-3xl font-extrabold text-[var(--ink)] tabular-nums">
                        {roundVal > 0 ? `+${roundVal}` : roundVal}
                      </span>
                      {floatItem && (
                        <span
                          key={floatItem.key}
                          className={`animate-score-float pointer-events-none absolute -top-3 -left-12 rounded-md border-2 border-[var(--border-tile)] px-1.5 py-0.5 text-xs font-extrabold tabular-nums ${
                            floatItem.delta >= 0
                              ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                              : 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
                          }`}
                        >
                          {floatItem.delta >= 0 ? `+${floatItem.delta}` : floatItem.delta}
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="grid grid-cols-5 gap-1.5">
                    {[-5, -1, 1, 5, 10].map((delta) => (
                      <button
                        key={delta}
                        type="button"
                        onClick={() => applyRoundDelta(player.id, activeRoundIndex, roundVal + delta)}
                        className={`tile-btn flex min-h-12 items-center justify-center text-xs font-extrabold tabular-nums ${
                          delta > 0
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                            : 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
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
                      className="tile-btn-sm mt-2.5 w-full bg-[var(--accent-ochre)] py-2 text-xs font-extrabold text-[var(--accent-ochre-ink)] tabular-nums"
                    >
                      Penalización Skyjo ×2 ({roundVal * 2})
                    </button>
                  )}

                  {match.templateId === 'tpl_flip7_venganza' && (
                    <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setFlip7Target({
                            playerId: player.id,
                            playerName: player.name,
                            roundIndex: activeRoundIndex,
                            currentValue: roundVal,
                          })
                        }
                        className="tile-btn-sm flex min-h-10 items-center justify-center gap-1 bg-[var(--bg-secondary)] px-1.5 text-[11px] font-extrabold text-[var(--ink)]"
                        title="Calculadora con orden oficial de Flip 7 Venganza"
                      >
                        <Calculator className="h-3.5 w-3.5" strokeWidth={2.25} />
                        Calc
                      </button>
                      <button
                        type="button"
                        disabled={roundVal <= 0}
                        onClick={() =>
                          applyRoundDelta(player.id, activeRoundIndex, Math.floor(roundVal / 2))
                        }
                        className="tile-btn-sm min-h-10 bg-[var(--bg-secondary)] text-xs font-extrabold text-[var(--ink)] tabular-nums"
                        title="Dividir entre 2 redondeando hacia abajo"
                      >
                        ÷2
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          applyRoundDelta(player.id, activeRoundIndex, roundVal + 15)
                        }
                        className="tile-btn-sm min-h-10 bg-[var(--accent-ochre)] text-xs font-extrabold text-[var(--accent-ochre-ink)] tabular-nums"
                        title="Bonificación Flip 7 (+15)"
                      >
                        +15
                      </button>
                      <button
                        type="button"
                        onClick={() => applyRoundDelta(player.id, activeRoundIndex, 0)}
                        className="tile-btn-sm min-h-10 bg-[var(--accent-warm)] text-xs font-extrabold text-[var(--accent-warm-ink)]"
                        title="Bust: pasa el límite y puntúa 0 en la ronda"
                      >
                        Bust
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Tabla amplia de todas las rondas estilo bloc impreso */}
          <div
            className={`${
              mobileRoundView === 'active' ? 'hidden md:block' : 'block'
            } tile-card overflow-hidden`}
          >
            <div className="flex items-center justify-between border-b-2 border-[var(--border-tile)] bg-[var(--bg-secondary)] px-4 py-3">
              <div className="flex items-center gap-2">
                <Table2 className="h-4.5 w-4.5 text-[var(--accent-primary)]" strokeWidth={2.25} />
                <h3 className="font-display text-sm font-bold text-[var(--ink)]">
                  Hoja de rondas
                </h3>
              </div>
              <button
                type="button"
                onClick={handleNextRound}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-[var(--accent-primary)] hover:underline"
              >
                Añadir ronda <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.25} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[var(--border-tile)] bg-[var(--bg-secondary)]/55">
                    <th className="px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                      Ronda
                    </th>
                    {match.players.map((p) => (
                      <th key={p.id} className="px-4 py-2.5 text-center">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                          <PlayerToken color={p.color} shape={p.tokenShape} size="xs" />
                          {p.name}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: roundCount }).map((_, rIdx) => (
                    <tr
                      key={rIdx}
                      className={`border-b border-dashed border-[var(--border-tile)]/35 ${
                        rIdx === activeRoundIndex ? 'bg-[var(--accent-ochre)]/10' : ''
                      }`}
                    >
                      <td className="px-4 py-2.5 text-xs font-extrabold text-[var(--ink-muted)] tabular-nums">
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
                              className="min-h-10 w-full rounded-lg border border-transparent py-1.5 font-bold text-[var(--ink)] tabular-nums hover:border-[var(--border-tile)] hover:bg-[var(--bg-secondary)]"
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
                  <tr className="border-t-4 border-double border-[var(--border-tile)] bg-[#E2A832]/20 font-extrabold dark:bg-[#E9B949]/20">
                    <td className="font-display px-4 py-3 text-xs uppercase tracking-wider text-[var(--ink)]">
                      Total
                    </td>
                    {match.players.map((p) => {
                      const isLeader = rankMap.get(p.id)?.isLeader;
                      return (
                        <td
                          key={p.id}
                          className="px-4 py-3 text-center text-lg font-extrabold text-[var(--ink)] tabular-nums"
                        >
                          <span className="inline-flex items-center gap-1">
                            {p.score}
                            {isLeader && (
                              <Crown
                                className="h-4 w-4 text-[var(--accent-ochre)]"
                                strokeWidth={2.5}
                              />
                            )}
                          </span>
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

      {/* Gráfica en vivo mientras la partida está en marcha */}
      <MatchChartsPanel match={match} />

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

      {/* Modal asistente oficial Flip 7: Venganza */}
      <Flip7RoundModal
        open={Boolean(flip7Target)}
        playerName={flip7Target?.playerName ?? ''}
        roundNumber={(flip7Target?.roundIndex ?? 0) + 1}
        initialTotal={flip7Target?.currentValue ?? 0}
        onClose={() => setFlip7Target(null)}
        onApply={(roundTotal) => {
          if (!flip7Target) return;
          applyRoundDelta(flip7Target.playerId, flip7Target.roundIndex, roundTotal);
        }}
      />

      {/* Confirmación de fin de partida */}
      {confirmFinish && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24211E]/60 p-4 dark:bg-[#0E1114]/75"
          onClick={() => setConfirmFinish(false)}
        >
          <div
            className="tile-card w-full max-w-md p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-bold text-[var(--ink)]">
              ¿Finalizar y guardar partida?
            </h3>
            <p className="mt-1 text-sm font-medium text-[var(--ink-muted)]">
              Se guardará el resultado en el historial y las estadísticas.
            </p>

            <div className="my-4 space-y-2">
              {ranked.map(({ player, rank, isLeader }) => (
                <div
                  key={player.id}
                  className={`flex items-center justify-between rounded-lg border-2 border-[var(--border-tile)] px-3.5 py-2.5 ${
                    isLeader ? 'bg-[var(--accent-ochre)]/25' : 'bg-[var(--bg-secondary)]/60'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                    <span className="w-5 text-xs text-[var(--ink-muted)] tabular-nums">{rank}.º</span>
                    <PlayerToken color={player.color} shape={player.tokenShape} size="sm" />
                    {player.name}
                    {isLeader && (
                      <Crown className="h-4 w-4 text-[var(--accent-ochre)]" strokeWidth={2.25} />
                    )}
                  </span>
                  <span className="text-base font-extrabold text-[var(--ink)] tabular-nums">
                    {player.score}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className="tile-btn min-h-12 bg-[var(--bg-secondary)] py-2.5 text-sm font-bold text-[var(--ink)]"
              >
                Seguir jugando
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmFinish(false);
                  await onFinishMatch({ ...match, elapsedSeconds: elapsed });
                }}
                className="tile-btn min-h-12 bg-[var(--accent-primary)] py-2.5 text-sm font-extrabold text-[var(--accent-primary-ink)]"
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
