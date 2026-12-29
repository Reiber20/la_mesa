import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Crown,
  Minus,
  Pause,
  Plus,
  Table2,
  Undo2,
  UserCheck,
} from 'lucide-react';
import { hapticScore } from '../../lib/haptics';
import {
  computeSheetBreakdown,
  createId,
  evaluateCategoryPoints,
  formatDuration,
  rankPlayers,
} from '../../lib/scoring';
import { playWoodTap } from '../../lib/sound';
import type { Match, ScoreAction } from '../../types/models';
import type { GameTemplate, ScoringCategory } from '../../types/templates';
import { MatchChartsPanel } from '../common/MatchChartsPanel';
import { NumericKeypadModal } from '../common/NumericKeypadModal';
import { LeaderCrownBadge, PlayerToken } from '../common/PlayerToken';

interface ScoreSheetViewProps {
  match: Match;
  template: GameTemplate;
  soundEnabled: boolean;
  onUpdateMatch: (updated: Match) => Promise<void>;
  onPauseMatch: (match: Match) => Promise<void>;
  onFinishMatch: (match: Match) => Promise<void>;
}

interface SheetKeypadTarget {
  playerId: string;
  playerName: string;
  category: ScoringCategory;
  currentValue: number;
}

export function ScoreSheetView({
  match,
  template,
  soundEnabled,
  onUpdateMatch,
  onPauseMatch,
  onFinishMatch,
}: ScoreSheetViewProps) {
  const [elapsed, setElapsed] = useState(match.elapsedSeconds);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(match.players[0]?.id ?? '');
  const [mobileMode, setMobileMode] = useState<'player' | 'compare'>('player');
  const [keypadTarget, setKeypadTarget] = useState<SheetKeypadTarget | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [bouncingPlayers, setBouncingPlayers] = useState<Record<string, boolean>>({});
  const [floatingDeltas, setFloatingDeltas] = useState<
    Record<string, { key: number; delta: number }>
  >({});

  useEffect(() => {
    setElapsed(match.elapsedSeconds);
  }, [match.id, match.elapsedSeconds]);

  useEffect(() => {
    if (!match.players.some((p) => p.id === selectedPlayerId)) {
      setSelectedPlayerId(match.players[0]?.id ?? '');
    }
  }, [match.players, selectedPlayerId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [match.id]);

  const groupedCategories = useMemo(() => {
    const groups: { name: string; items: ScoringCategory[] }[] = [];
    for (const cat of template.categories) {
      const groupName = cat.group || 'Categorías';
      const existing = groups.find((g) => g.name === groupName);
      if (existing) {
        existing.items.push(cat);
      } else {
        groups.push({ name: groupName, items: [cat] });
      }
    }
    return groups;
  }, [template.categories]);

  const ranked = rankPlayers(match.players, match.winCondition);
  const activePlayer =
    match.players.find((p) => p.id === selectedPlayerId) ?? match.players[0];
  const targetReachedPlayers =
    match.targetScore !== undefined
      ? match.players.filter((p) => p.score >= match.targetScore!)
      : [];

  const triggerSheetFeedback = (playerId: string, pointDelta: number) => {
    hapticScore();
    playWoodTap(soundEnabled, pointDelta >= 0 ? 1.05 : 0.85);

    setBouncingPlayers((prev) => ({ ...prev, [playerId]: true }));
    window.setTimeout(() => {
      setBouncingPlayers((prev) => ({ ...prev, [playerId]: false }));
    }, 150);

    if (pointDelta !== 0) {
      setFloatingDeltas((prev) => ({
        ...prev,
        [playerId]: { key: Date.now() + Math.random(), delta: pointDelta },
      }));
    }
  };

  const updateSheetValue = async (
    playerId: string,
    category: ScoringCategory,
    nextRawValue: number | number[],
  ) => {
    const targetPlayer = match.players.find((p) => p.id === playerId);
    if (!targetPlayer) return;

    const prevScore = targetPlayer.score;
    const prevPoints = evaluateCategoryPoints(category, targetPlayer.sheetValues[category.id]);
    const nextPoints = evaluateCategoryPoints(category, nextRawValue);

    triggerSheetFeedback(playerId, nextPoints - prevPoints);

    const nextSheetValues = {
      ...targetPlayer.sheetValues,
      [category.id]: nextRawValue,
    };
    const breakdown = computeSheetBreakdown(template, nextSheetValues, match.initialScore);

    const action: ScoreAction = {
      id: createId('act'),
      timestamp: new Date().toISOString(),
      playerId,
      delta: nextPoints - prevPoints,
      previousScore: prevScore,
      newScore: breakdown.total,
      label: category.label,
    };

    const updatedPlayers = match.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            sheetValues: nextSheetValues,
            score: breakdown.total,
          }
        : p,
    );

    sheetUndoSnapshots.set(action.id, {
      categoryId: category.id,
      previousRaw:
        targetPlayer.sheetValues[category.id] ??
        (category.rule.type === 'science_7w' ? [0, 0, 0] : 0),
    });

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
    const snapshot = sheetUndoSnapshots.get(last.id);
    if (!snapshot) return;

    hapticScore();
    playWoodTap(soundEnabled, 0.8);

    const updatedPlayers = match.players.map((p) => {
      if (p.id !== last.playerId) return p;
      const nextSheet = {
        ...p.sheetValues,
        [snapshot.categoryId]: snapshot.previousRaw,
      };
      const breakdown = computeSheetBreakdown(template, nextSheet, match.initialScore);
      return {
        ...p,
        sheetValues: nextSheet,
        score: breakdown.total,
      };
    });

    await onUpdateMatch({
      ...match,
      elapsedSeconds: elapsed,
      players: updatedPlayers,
      undoStack: match.undoStack.slice(0, -1),
    });
  };

  const clampValue = (cat: ScoringCategory, val: number): number => {
    let next = val;
    if (!cat.allowNegative && cat.min === undefined) {
      next = Math.max(0, next);
    }
    if (cat.min !== undefined) next = Math.max(cat.min, next);
    if (cat.max !== undefined) next = Math.min(cat.max, next);
    return next;
  };

  const renderScienceInputs = (
    playerId: string,
    cat: ScoringCategory,
    raw: number | number[] | undefined,
  ) => {
    const arr = Array.isArray(raw) ? raw : [0, 0, 0];
    const labels = cat.inputLabels ?? ['Símbolo A', 'Símbolo B', 'Símbolo C'];
    const totalPts = evaluateCategoryPoints(cat, arr);

    return (
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-1.5">
          {labels.map((lbl, idx) => {
            const count = Math.max(0, Number(arr[idx]) || 0);
            const updateIdx = (delta: number) => {
              const copy = [...arr];
              copy[idx] = Math.max(0, count + delta);
              updateSheetValue(playerId, cat, copy);
            };
            return (
              <div
                key={lbl}
                className="rounded-lg border-2 border-[var(--border-tile)] bg-[var(--bg-secondary)] p-1.5 text-center"
              >
                <span className="block truncate text-[10px] font-bold text-[var(--ink-muted)]">
                  {lbl}
                </span>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => updateIdx(-1)}
                    aria-label={`Restar ${lbl}`}
                    className="tile-btn-sm flex h-8 w-8 items-center justify-center bg-[var(--bg-tile)] text-[var(--ink)]"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  </button>
                  <span className="text-sm font-extrabold text-[var(--ink)] tabular-nums">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateIdx(1)}
                    aria-label={`Sumar ${lbl}`}
                    className="tile-btn-sm flex h-8 w-8 items-center justify-center bg-[var(--bg-tile)] text-[var(--ink)]"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-right text-xs font-extrabold text-[var(--accent-primary)] tabular-nums">
          Ciencia: +{totalPts} PV
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Barra superior */}
      <div className="tile-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[var(--border-tile)]"
              style={{ backgroundColor: template.accentColor }}
            />
            <h2 className="font-display truncate text-xl font-bold text-[var(--ink)]">
              {match.title}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums">
              <Clock className="h-3.5 w-3.5" strokeWidth={2.25} />
              {formatDuration(elapsed)}
            </span>
            {match.targetScore !== undefined && (
              <span className="rounded-md border border-[var(--border-tile)] bg-[var(--accent-ochre)]/30 px-2.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums">
                Meta: {match.targetScore} PV
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
            Hoja de puntuación impresa · {template.categories.length} categorías
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={
              match.undoStack.length === 0 ||
              !sheetUndoSnapshots.has(match.undoStack[match.undoStack.length - 1]?.id ?? '')
            }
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
        {ranked.map(({ player, rank, isLeader }) => {
          const isBouncing = Boolean(bouncingPlayers[player.id]);
          const floatItem = floatingDeltas[player.id];
          return (
            <div
              key={player.id}
              className={`relative flex shrink-0 items-center gap-2 rounded-lg border-2 border-[var(--border-tile)] px-3 py-2 shadow-[0_2px_0_var(--shadow-tile)] ${
                isLeader ? 'bg-[var(--accent-ochre)]/25' : 'bg-[var(--bg-tile)]'
              }`}
            >
              <span className="text-xs font-extrabold text-[var(--ink-muted)] tabular-nums">
                {rank}.º
              </span>
              <PlayerToken color={player.color} shape={player.tokenShape} size="xs" />
              <span className="text-xs font-bold text-[var(--ink)]">{player.name}</span>
              <span
                className={`inline-block text-sm font-extrabold text-[var(--ink)] tabular-nums transition-transform duration-150 ${
                  isBouncing ? 'scale-110' : 'scale-100'
                }`}
              >
                {player.score}
              </span>
              {isLeader && (
                <Crown className="h-3.5 w-3.5 text-[var(--accent-ochre)]" strokeWidth={2.5} />
              )}
              {floatItem && (
                <span
                  key={floatItem.key}
                  className={`animate-score-float pointer-events-none absolute -top-3 right-1 rounded border border-[var(--border-tile)] px-1 text-[10px] font-extrabold tabular-nums ${
                    floatItem.delta >= 0
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                      : 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
                  }`}
                >
                  {floatItem.delta >= 0 ? `+${floatItem.delta}` : floatItem.delta}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Selector móvil: Rellenar jugador vs Comparativa */}
      <div className="flex items-center justify-between gap-2 md:hidden">
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {match.players.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setSelectedPlayerId(p.id);
                setMobileMode('player');
              }}
              className={`tile-btn-sm inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                mobileMode === 'player' && activePlayer?.id === p.id
                  ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                  : 'bg-[var(--bg-tile)] text-[var(--ink)]'
              }`}
            >
              <PlayerToken color={p.color} shape={p.tokenShape} size="xs" />
              {p.name}
              <span className="tabular-nums opacity-90">({p.score})</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMobileMode((prev) => (prev === 'player' ? 'compare' : 'player'))}
          className="tile-btn-sm inline-flex min-h-11 shrink-0 items-center gap-1 bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-bold text-[var(--ink)]"
        >
          {mobileMode === 'player' ? (
            <Table2 className="h-3.5 w-3.5" strokeWidth={2.25} />
          ) : (
            <UserCheck className="h-3.5 w-3.5" strokeWidth={2.25} />
          )}
          {mobileMode === 'player' ? 'Tabla' : 'Ficha'}
        </button>
      </div>

      {/* VISTA MÓVIL POR JUGADOR */}
      {mobileMode === 'player' && activePlayer && (
        <div className="space-y-4 md:hidden">
          {groupedCategories.map((group, groupIdx) => (
            <div key={group.name} className="tile-card relative p-4">
              {groupIdx === 0 && ranked[0]?.player.score === activePlayer.score && (
                <div className="absolute -top-3 right-3">
                  <LeaderCrownBadge />
                </div>
              )}

              <h3 className="font-display mb-3 border-b-2 border-dashed border-[var(--border-tile)]/35 pb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]">
                {group.name}
              </h3>

              <div className="divide-y divide-dashed divide-[var(--border-tile)]/30">
                {group.items.map((cat) => {
                  const raw = activePlayer.sheetValues[cat.id];
                  const points = evaluateCategoryPoints(cat, raw);
                  const numericVal = Array.isArray(raw) ? 0 : Number(raw) || 0;
                  const showConversion = cat.rule.type !== 'direct' && cat.rule.type !== 'science_7w';

                  return (
                    <div key={cat.id} className="py-3 first:pt-1 last:pb-1">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-[var(--ink)]">{cat.label}</p>
                          {cat.description && (
                            <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                              {cat.description}
                            </p>
                          )}
                        </div>
                        {showConversion && (
                          <span
                            className={`shrink-0 rounded-md border border-[var(--border-tile)] px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                              points >= 0
                                ? 'bg-[var(--accent-primary)]/15 text-[var(--ink)]'
                                : 'bg-[var(--accent-warm)]/20 text-[var(--ink)]'
                            }`}
                          >
                            {points >= 0 ? `+${points}` : points} PV
                          </span>
                        )}
                      </div>

                      {cat.rule.type === 'science_7w' ? (
                        renderScienceInputs(activePlayer.id, cat, raw)
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateSheetValue(
                                activePlayer.id,
                                cat,
                                clampValue(cat, numericVal - 1),
                              )
                            }
                            aria-label={`Restar 1 a ${cat.label}`}
                            className="tile-btn flex min-h-12 min-w-14 items-center justify-center bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]"
                          >
                            <Minus className="h-5 w-5" strokeWidth={2.5} />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setKeypadTarget({
                                playerId: activePlayer.id,
                                playerName: activePlayer.name,
                                category: cat,
                                currentValue: numericVal,
                              })
                            }
                            className="tile-input flex min-h-12 flex-1 items-center justify-center text-xl font-extrabold tabular-nums"
                          >
                            {numericVal}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              updateSheetValue(
                                activePlayer.id,
                                cat,
                                clampValue(cat, numericVal + 1),
                              )
                            }
                            aria-label={`Sumar 1 a ${cat.label}`}
                            className="tile-btn flex min-h-12 min-w-14 items-center justify-center bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]"
                          >
                            <Plus className="h-5 w-5" strokeWidth={2.5} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TABLA AMPLIA ESTILO BLOC IMPRESO (SIEMPRE EN ESCRITORIO, OPCIONAL EN MÓVIL) */}
      <div
        className={`${
          mobileMode === 'compare' ? 'block' : 'hidden md:block'
        } tile-card overflow-hidden`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b-2 border-[var(--border-tile)] bg-[var(--bg-secondary)]">
                <th className="min-w-[200px] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-[var(--ink)]">
                  Categoría
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[140px] px-3 py-3 text-center">
                    <div className="inline-flex items-center gap-2">
                      <PlayerToken color={p.color} shape={p.tokenShape} size="sm" />
                      <span className="font-display text-sm font-bold text-[var(--ink)]">
                        {p.name}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {groupedCategories.map((group) => (
                <Fragment key={group.name}>
                  <tr className="border-y border-dashed border-[var(--border-tile)]/40 bg-[var(--bg-secondary)]/55">
                    <td
                      colSpan={match.players.length + 1}
                      className="font-display px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-primary)]"
                    >
                      {group.name}
                    </td>
                  </tr>
                  {group.items.map((cat) => (
                    <tr
                      key={cat.id}
                      className="border-b border-dashed border-[var(--border-tile)]/35 hover:bg-[var(--bg-secondary)]/25"
                    >
                      <td className="px-4 py-3 align-middle">
                        <p className="font-bold text-[var(--ink)]">{cat.label}</p>
                        {cat.description && (
                          <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {cat.description}
                          </p>
                        )}
                      </td>
                      {match.players.map((p) => {
                        const raw = p.sheetValues[cat.id];
                        const pts = evaluateCategoryPoints(cat, raw);
                        const numVal = Array.isArray(raw) ? 0 : Number(raw) || 0;
                        const showConv = cat.rule.type !== 'direct' && cat.rule.type !== 'science_7w';

                        return (
                          <td key={p.id} className="px-2.5 py-2.5 text-center align-middle">
                            {cat.rule.type === 'science_7w' ? (
                              renderScienceInputs(p.id, cat, raw)
                            ) : (
                              <div className="inline-flex flex-col items-center gap-1">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSheetValue(p.id, cat, clampValue(cat, numVal - 1))
                                    }
                                    aria-label={`Restar 1 a ${cat.label} para ${p.name}`}
                                    className="tile-btn-sm flex h-9 w-9 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
                                  >
                                    <Minus className="h-3.5 w-3.5" strokeWidth={2.25} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setKeypadTarget({
                                        playerId: p.id,
                                        playerName: p.name,
                                        category: cat,
                                        currentValue: numVal,
                                      })
                                    }
                                    className="tile-input min-w-[50px] px-2 py-1.5 text-base font-extrabold tabular-nums"
                                  >
                                    {numVal}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSheetValue(p.id, cat, clampValue(cat, numVal + 1))
                                    }
                                    aria-label={`Sumar 1 a ${cat.label} para ${p.name}`}
                                    className="tile-btn-sm flex h-9 w-9 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
                                  >
                                    <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                                  </button>
                                </div>
                                {showConv && (
                                  <span
                                    className={`text-[11px] font-extrabold tabular-nums ${
                                      pts >= 0
                                        ? 'text-[var(--accent-primary)]'
                                        : 'text-[var(--accent-warm)]'
                                    }`}
                                  >
                                    {pts >= 0 ? `+${pts}` : pts} PV
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-4 border-double border-[var(--border-tile)] bg-[#E2A832]/20 dark:bg-[#E9B949]/20">
                <td className="font-display px-4 py-3 text-xs font-bold uppercase tracking-wider text-[var(--ink)]">
                  Puntuación Total
                </td>
                {match.players.map((p) => {
                  const isLeader = ranked[0]?.player.score === p.score;
                  const isBouncing = Boolean(bouncingPlayers[p.id]);
                  return (
                    <td
                      key={p.id}
                      className="px-3 py-3 text-center text-xl font-extrabold text-[var(--ink)] tabular-nums"
                    >
                      <span
                        className={`inline-flex items-center gap-1 transition-transform duration-150 ${
                          isBouncing ? 'scale-110' : 'scale-100'
                        }`}
                      >
                        {p.score}
                        {isLeader && (
                          <Crown
                            className="h-4.5 w-4.5 text-[var(--accent-ochre)]"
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

      {/* Gráfica en vivo mientras la partida está en marcha */}
      <MatchChartsPanel match={match} />

      {/* Teclado numérico */}
      <NumericKeypadModal
        open={Boolean(keypadTarget)}
        title={keypadTarget ? `${keypadTarget.playerName} · ${keypadTarget.category.label}` : ''}
        subtitle={keypadTarget?.category.description}
        currentValue={keypadTarget?.currentValue ?? 0}
        allowNegative={Boolean(keypadTarget?.category.allowNegative)}
        defaultMode="set"
        onClose={() => setKeypadTarget(null)}
        onConfirm={(resultValue) => {
          if (!keypadTarget) return;
          updateSheetValue(
            keypadTarget.playerId,
            keypadTarget.category,
            clampValue(keypadTarget.category, resultValue),
          );
        }}
      />

      {/* Confirmar fin de partida */}
      {confirmFinish && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#24211E]/60 p-4 dark:bg-[#0E1114]/75"
          onClick={() => setConfirmFinish(false)}
        >
          <div className="tile-card w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display text-lg font-bold text-[var(--ink)]">
              ¿Guardar hoja y finalizar partida?
            </h3>
            <p className="mt-1 text-sm font-medium text-[var(--ink-muted)]">
              El desglose por categorías quedará guardado en tu historial.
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
                    {player.score} PV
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
                Seguir editando
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmFinish(false);
                  await onFinishMatch({ ...match, elapsedSeconds: elapsed });
                }}
                className="tile-btn min-h-12 bg-[var(--accent-primary)] py-2.5 text-sm font-extrabold text-[var(--accent-primary-ink)]"
              >
                Finalizar y guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const sheetUndoSnapshots = new Map<
  string,
  { categoryId: string; previousRaw: number | number[] }
>();
