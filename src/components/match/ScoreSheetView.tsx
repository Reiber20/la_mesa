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
  UserPlus,
} from 'lucide-react';
import { hapticScore } from '../../lib/haptics';
import {
  computeSheetBreakdown,
  createEmptySheetValues,
  createId,
  evaluateCategoryPoints,
  formatDuration,
  rankPlayers,
} from '../../lib/scoring';
import { playWoodTap } from '../../lib/sound';
import type { Match, PlayerProfile, ScoreAction } from '../../types/models';
import type { GameTemplate, ScoringCategory } from '../../types/templates';
import { MatchChartsPanel } from '../common/MatchChartsPanel';
import { NumericKeypadModal } from '../common/NumericKeypadModal';
import { LeaderCrownBadge, PlayerToken } from '../common/PlayerToken';
import {
  buildJoinedMatchPlayer,
  QuickAddPlayerModal,
  TableToolsStrip,
  type QuickToolAction,
} from './MatchQuickActions';

interface ScoreSheetViewProps {
  match: Match;
  template: GameTemplate;
  soundEnabled: boolean;
  savedPlayers: PlayerProfile[];
  onUpdateMatch: (updated: Match) => Promise<void>;
  onPauseMatch: (match: Match) => Promise<void>;
  onFinishMatch: (match: Match) => Promise<void>;
  onQuickTool: (tool: QuickToolAction) => void;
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
  savedPlayers,
  onUpdateMatch,
  onPauseMatch,
  onFinishMatch,
  onQuickTool,
}: ScoreSheetViewProps) {
  const [elapsed, setElapsed] = useState(match.elapsedSeconds);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(match.players[0]?.id ?? '');
  const [mobileMode, setMobileMode] = useState<'player' | 'compare'>('player');
  const [keypadTarget, setKeypadTarget] = useState<SheetKeypadTarget | null>(null);
  const [addPlayerOpen, setAddPlayerOpen] = useState(false);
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
  const rankMap = new Map(ranked.map((r) => [r.player.id, r]));
  const activePlayer =
    match.players.find((p) => p.id === selectedPlayerId) ?? match.players[0];
  const targetReachedPlayers =
    match.targetScore !== undefined
      ? match.players.filter((p) => p.score >= match.targetScore!)
      : [];

  const triggerSheetFeedback = (playerId: string, pointDelta: number) => {
    hapticScore();
    playWoodTap(soundEnabled, pointDelta >= 0 ? 1.12 : 0.82);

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
    playWoodTap(soundEnabled, 0.78);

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
                className="tavern-panel p-1.5 text-center"
              >
                <span className="block truncate text-[10px] font-bold text-[var(--ink-muted)]">
                  {lbl}
                </span>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => updateIdx(-1)}
                    aria-label={`Restar ${lbl}`}
                    className="wood-btn flex h-8 w-8 items-center justify-center"
                  >
                    <Minus className="h-3.5 w-3.5" strokeWidth={2.1} />
                  </button>
                  <span className="text-sm font-extrabold text-[var(--ink)] tabular-nums">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateIdx(1)}
                    aria-label={`Sumar ${lbl}`}
                    className="wood-btn flex h-8 w-8 items-center justify-center"
                  >
                    <Plus className="h-3.5 w-3.5" strokeWidth={2.1} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-right text-xs font-extrabold text-[var(--accent-forest)] tabular-nums dark:text-[var(--accent-gold)]">
          Ciencia: +{totalPts} PV
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Barra superior */}
      <div className="tavern-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[#2B221B]/50"
              style={{ backgroundColor: template.accentColor }}
            />
            <h2 className="font-display truncate text-xl font-bold text-[var(--ink)]">
              {match.title}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums">
              <Clock className="h-3.5 w-3.5" strokeWidth={2.1} />
              {formatDuration(elapsed)}
            </span>
            {match.targetScore !== undefined && (
              <span className="rounded-md border border-[#8A5F16]/50 bg-[var(--accent-gold)]/25 px-2.5 py-0.5 text-xs font-bold text-[var(--ink)] tabular-nums">
                Meta: {match.targetScore} PV
              </span>
            )}
          </div>
          <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
            Hoja de puntuación · {template.categories.length} categorías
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
            className="parchment-btn inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
          >
            <Undo2 className="h-4 w-4" strokeWidth={2.1} />
            Deshacer
          </button>
          <button
            type="button"
            onClick={() => onPauseMatch({ ...match, elapsedSeconds: elapsed })}
            className="parchment-btn inline-flex min-h-11 items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
          >
            <Pause className="h-4 w-4" strokeWidth={2.1} />
            Pausar
          </button>
            <button
              type="button"
              disabled={match.players.length >= template.maxPlayers}
              onClick={() => setAddPlayerOpen(true)}
              className="wood-btn inline-flex min-h-11 items-center gap-1.5 px-3 py-2 text-xs font-extrabold"
            >
              <UserPlus className="h-4 w-4" strokeWidth={2.1} />
              + Jugador
            </button>
            <button
              type="button"
              onClick={() => setConfirmFinish(true)}
              className="forest-btn inline-flex min-h-11 items-center gap-1.5 px-4 py-2 text-xs font-extrabold"
            >
              <CheckCircle2 className="h-4 w-4" strokeWidth={2.1} />
              Finalizar
            </button>
          </div>
        </div>

      {/* Aviso de meta alcanzada */}
      {targetReachedPlayers.length > 0 && (
        <div className="tavern-card flex flex-wrap items-center justify-between gap-3 border-[var(--accent-gold)] px-4 py-3 text-sm text-[var(--ink)]">
          <div className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[var(--accent-crimson)]" strokeWidth={2.1} />
            <span>
              <strong className="font-display">
                {targetReachedPlayers.map((p) => p.name).join(', ')}
              </strong>{' '}
              alcanzó la meta de{' '}
              <strong className="tabular-nums">{match.targetScore} puntos</strong>.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="gold-btn px-3.5 py-2 text-xs font-extrabold"
          >
            Cerrar partida
          </button>
        </div>
      )}

      {/* Clasificación en tiempo real */}
      <div className="flex gap-2 overflow-x-auto pt-2.5 pb-1.5">
        {ranked.map(({ player, rank, isLeader }) => {
          const isBouncing = Boolean(bouncingPlayers[player.id]);
          const floatItem = floatingDeltas[player.id];
          return (
            <div
              key={player.id}
              className={`relative flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 shadow-xs ${
                isLeader
                  ? 'border-[#8A5F16]/70 bg-[var(--accent-gold)]/20'
                  : 'border-[var(--border-tile)] bg-[var(--bg-tile)]'
              }`}
            >
              <span className="text-xs font-extrabold text-[var(--ink-muted)] tabular-nums">
                {rank}.º
              </span>
              <PlayerToken
                color={player.color}
                shape={player.tokenShape}
                isLeader={isLeader}
                size="xs"
              />
              <span className="font-display text-xs font-bold text-[var(--ink)]">
                {player.name}
              </span>
              <span
                className={`inline-block text-sm font-extrabold text-[var(--ink)] tabular-nums transition-transform duration-150 ${
                  isBouncing ? 'scale-110' : 'scale-100'
                }`}
              >
                {player.score}
              </span>
              {floatItem && (
                <span
                  key={floatItem.key}
                  className={`animate-score-float pointer-events-none absolute -top-3 right-1 rounded border px-1 text-[10px] font-extrabold tabular-nums ${
                    floatItem.delta >= 0
                      ? 'border-[#1E3E31] bg-[var(--accent-forest)] text-[var(--accent-forest-ink)]'
                      : 'border-[#752B20] bg-[var(--accent-crimson)] text-[var(--accent-crimson-ink)]'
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
              className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
                mobileMode === 'player' && activePlayer?.id === p.id
                  ? 'wood-btn'
                  : 'parchment-btn'
              }`}
            >
              <PlayerToken
                color={p.color}
                shape={p.tokenShape}
                isLeader={Boolean(rankMap.get(p.id)?.isLeader)}
                size="xs"
              />
              <span className="font-display">{p.name}</span>
              <span className="tabular-nums opacity-90">({p.score})</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMobileMode((prev) => (prev === 'player' ? 'compare' : 'player'))}
          className="parchment-btn inline-flex min-h-11 shrink-0 items-center gap-1 px-3 py-1.5 text-xs font-bold"
        >
          {mobileMode === 'player' ? (
            <Table2 className="h-3.5 w-3.5" strokeWidth={2.1} />
          ) : (
            <UserCheck className="h-3.5 w-3.5" strokeWidth={2.1} />
          )}
          {mobileMode === 'player' ? 'Tabla' : 'Ficha'}
        </button>
      </div>

      {/* VISTA MÓVIL POR JUGADOR */}
      {mobileMode === 'player' && activePlayer && (
        <div className="space-y-4 md:hidden">
          {groupedCategories.map((group, groupIdx) => (
            <div key={group.name} className="tavern-card relative p-4">
              {groupIdx === 0 && ranked[0]?.player.score === activePlayer.score && (
                <div className="mb-2 flex justify-end">
                  <LeaderCrownBadge />
                </div>
              )}

              <h3 className="font-display mb-3 border-b border-dashed border-[var(--border-strong)] pb-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-forest)] dark:text-[var(--accent-gold)]">
                {group.name}
              </h3>

              <div className="divide-y divide-dashed divide-[var(--border-strong)]/45">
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
                            className={`shrink-0 rounded-md border px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                              points >= 0
                                ? 'border-[var(--accent-forest)]/40 bg-[var(--accent-forest)]/15 text-[var(--ink)]'
                                : 'border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/15 text-[var(--ink)]'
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
                            className="wood-btn flex min-h-12 min-w-14 items-center justify-center"
                          >
                            <Minus className="h-5 w-5" strokeWidth={2.2} />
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
                            className="tavern-input flex min-h-12 flex-1 items-center justify-center text-xl font-extrabold tabular-nums"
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
                            className="wood-btn flex min-h-12 min-w-14 items-center justify-center"
                          >
                            <Plus className="h-5 w-5" strokeWidth={2.2} />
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

      {/* TABLA AMPLIA (ESCRITORIO / COMPARATIVA) */}
      <div
        className={`${
          mobileMode === 'compare' ? 'block' : 'hidden md:block'
        } tavern-card overflow-hidden`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-secondary)]">
                <th className="min-w-[200px] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  Categoría
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[140px] px-3 py-3 text-center">
                    <div className="inline-flex items-center gap-2 pt-1">
                      <PlayerToken
                        color={p.color}
                        shape={p.tokenShape}
                        isLeader={Boolean(rankMap.get(p.id)?.isLeader)}
                        size="sm"
                      />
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
                  <tr className="border-y border-dashed border-[var(--border-strong)]/60 bg-[var(--bg-secondary)]/55">
                    <td
                      colSpan={match.players.length + 1}
                      className="font-display px-4 py-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-forest)] dark:text-[var(--accent-gold)]"
                    >
                      {group.name}
                    </td>
                  </tr>
                  {group.items.map((cat) => (
                    <tr
                      key={cat.id}
                      className="border-b border-dashed border-[var(--border-strong)]/40 hover:bg-[var(--bg-secondary)]/25"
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
                                    className="wood-btn flex h-9 w-9 items-center justify-center"
                                  >
                                    <Minus className="h-3.5 w-3.5" strokeWidth={2.1} />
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
                                    className="tavern-input min-w-[50px] px-2 py-1.5 text-base font-extrabold tabular-nums"
                                  >
                                    {numVal}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSheetValue(p.id, cat, clampValue(cat, numVal + 1))
                                    }
                                    aria-label={`Sumar 1 a ${cat.label} para ${p.name}`}
                                    className="wood-btn flex h-9 w-9 items-center justify-center"
                                  >
                                    <Plus className="h-3.5 w-3.5" strokeWidth={2.1} />
                                  </button>
                                </div>
                                {showConv && (
                                  <span
                                    className={`text-[11px] font-extrabold tabular-nums ${
                                      pts >= 0
                                        ? 'text-[var(--accent-forest)] dark:text-[var(--accent-gold)]'
                                        : 'text-[var(--accent-crimson)]'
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
              <tr className="border-t-2 border-[var(--border-strong)] bg-[var(--accent-gold)]/18">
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
                            className="h-4.5 w-4.5 text-[var(--accent-gold)]"
                            strokeWidth={2.2}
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

      {/* Franja de 4 herramientas de mesa sobre madera oscura */}
      <TableToolsStrip onSelectTool={onQuickTool} />

      {/* Gráfica en vivo mientras la partida está en marcha */}
      <MatchChartsPanel match={match} />

      {/* Modal añadir jugador en curso */}
      <QuickAddPlayerModal
        open={addPlayerOpen}
        savedPlayers={savedPlayers}
        existingPlayers={match.players}
        maxPlayers={template.maxPlayers}
        onClose={() => setAddPlayerOpen(false)}
        onAddPlayer={async (input) => {
          const emptySheet = createEmptySheetValues(template);
          const startScore = computeSheetBreakdown(template, emptySheet, match.initialScore).total;
          const joined = buildJoinedMatchPlayer({
            ...input,
            initialScore: startScore,
            roundCount: 0,
            mode: 'sheet',
            sheetValues: emptySheet,
          });
          await onUpdateMatch({
            ...match,
            elapsedSeconds: elapsed,
            players: [...match.players, joined],
          });
        }}
      />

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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18120E]/70 p-4"
          onClick={() => setConfirmFinish(false)}
        >
          <div className="tavern-card w-full max-w-md p-5" onClick={(e) => e.stopPropagation()}>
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
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
                    isLeader
                      ? 'border-[#8A5F16]/60 bg-[var(--accent-gold)]/20'
                      : 'border-[var(--border-tile)] bg-[var(--bg-secondary)]/60'
                  }`}
                >
                  <span className="flex items-center gap-2 text-sm font-bold text-[var(--ink)]">
                    <span className="w-5 text-xs text-[var(--ink-muted)] tabular-nums">{rank}.º</span>
                    <PlayerToken
                      color={player.color}
                      shape={player.tokenShape}
                      isLeader={isLeader}
                      size="sm"
                    />
                    <span className="font-display">{player.name}</span>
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
                className="parchment-btn min-h-12 py-2.5 text-sm font-bold"
              >
                Seguir editando
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmFinish(false);
                  await onFinishMatch({ ...match, elapsedSeconds: elapsed });
                }}
                className="forest-btn min-h-12 py-2.5 text-sm font-extrabold"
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
