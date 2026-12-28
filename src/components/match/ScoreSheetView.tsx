import { Fragment, useEffect, useMemo, useState } from 'react';
import {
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
import {
  computeSheetBreakdown,
  createId,
  evaluateCategoryPoints,
  formatDuration,
  rankPlayers,
} from '../../lib/scoring';
import type { Match, ScoreAction } from '../../types/models';
import type { GameTemplate, ScoringCategory } from '../../types/templates';
import { NumericKeypadModal } from '../common/NumericKeypadModal';

interface ScoreSheetViewProps {
  match: Match;
  template: GameTemplate;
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
  onUpdateMatch,
  onPauseMatch,
  onFinishMatch,
}: ScoreSheetViewProps) {
  const [elapsed, setElapsed] = useState(match.elapsedSeconds);
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(match.players[0]?.id ?? '');
  const [mobileMode, setMobileMode] = useState<'player' | 'compare'>('player');
  const [keypadTarget, setKeypadTarget] = useState<SheetKeypadTarget | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);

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

  // Agrupar categorías manteniendo orden de aparición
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

    // Guardamos snapshot previo en label/undo? Mejor guardamos la copia anterior de sheetValues en el estado simple:
    // Para que undo funcione exacto en hoja, almacenamos un valor previo serializado en label solo si hace falta,
    // o recalculamos delta directo sobre sheetValues con mapa simple.
    const updatedPlayers = match.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            sheetValues: nextSheetValues,
            score: breakdown.total,
          }
        : p,
    );

    // Guardamos también en sessionStorage/prop? No, mejor guardamos el valor anterior dentro de undoStack aprovechando `label` o recalculando:
    // Simplificación limpia: guardamos el estado previo de esa celda codificado en un mapa ligero por `action.id` en memoria o dentro de `notes`? No hace falta ensuciar `notes`.
    // Guardamos en undoStack con snapshot JSON en `label`? No, `label` se muestra al usuario si queremos. Usaremos un diccionario en memoria para undo de hoja + fallback seguro!
    sheetUndoSnapshots.set(action.id, {
      categoryId: category.id,
      previousRaw: targetPlayer.sheetValues[category.id] ?? (category.rule.type === 'science_7w' ? [0, 0, 0] : 0),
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

  const renderScienceInputs = (playerId: string, cat: ScoringCategory, raw: number | number[] | undefined) => {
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
                className="rounded-xl border border-slate-200 bg-slate-50 p-1.5 text-center dark:border-slate-700 dark:bg-slate-800/60"
              >
                <span className="block truncate text-[10px] font-bold text-slate-500 dark:text-slate-400">
                  {lbl}
                </span>
                <div className="mt-1 flex items-center justify-between gap-1">
                  <button
                    type="button"
                    onClick={() => updateIdx(-1)}
                    aria-label={`Restar ${lbl}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs hover:bg-slate-100 dark:bg-slate-700 dark:text-white"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="text-sm font-extrabold tabular-nums text-slate-900 dark:text-white">
                    {count}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateIdx(1)}
                    aria-label={`Sumar ${lbl}`}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-slate-700 shadow-xs hover:bg-slate-100 dark:bg-slate-700 dark:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-right text-xs font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
          Ciencia: +{totalPts} PV
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Barra superior */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="h-3.5 w-3.5 rounded-full shrink-0"
              style={{ backgroundColor: template.accentColor }}
            />
            <h2 className="truncate text-xl font-extrabold text-slate-900 dark:text-white">
              {match.title}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-3.5 w-3.5" />
              {formatDuration(elapsed)}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Hoja automática de puntuación · {template.categories.length} categorías
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={match.undoStack.length === 0 || !sheetUndoSnapshots.has(match.undoStack[match.undoStack.length - 1]?.id ?? '')}
            onClick={handleUndo}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Undo2 className="h-4 w-4" />
            Deshacer
          </button>
          <button
            type="button"
            onClick={() => onPauseMatch({ ...match, elapsedSeconds: elapsed })}
            className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Pause className="h-4 w-4" />
            Pausar
          </button>
          <button
            type="button"
            onClick={() => setConfirmFinish(true)}
            className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4" />
            Finalizar
          </button>
        </div>
      </div>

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
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                mobileMode === 'player' && activePlayer?.id === p.id
                  ? 'border-indigo-500 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full border border-white/50"
                style={{ backgroundColor: p.color }}
              />
              {p.name}
              <span className="tabular-nums opacity-85">({p.score})</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setMobileMode((prev) => (prev === 'player' ? 'compare' : 'player'))}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          {mobileMode === 'player' ? <Table2 className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
          {mobileMode === 'player' ? 'Tabla' : 'Ficha'}
        </button>
      </div>

      {/* VISTA MÓVIL POR JUGADOR */}
      {mobileMode === 'player' && activePlayer && (
        <div className="space-y-4 md:hidden">
          {groupedCategories.map((group) => (
            <div
              key={group.name}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                {group.name}
              </h3>

              <div className="space-y-3">
                {group.items.map((cat) => {
                  const raw = activePlayer.sheetValues[cat.id];
                  const points = evaluateCategoryPoints(cat, raw);
                  const numericVal = Array.isArray(raw) ? 0 : Number(raw) || 0;
                  const showConversion = cat.rule.type !== 'direct' && cat.rule.type !== 'science_7w';

                  return (
                    <div
                      key={cat.id}
                      className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900 dark:text-white">
                            {cat.label}
                          </p>
                          {cat.description && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              {cat.description}
                            </p>
                          )}
                        </div>
                        {showConversion && (
                          <span
                            className={`shrink-0 rounded-lg px-2 py-0.5 text-xs font-extrabold tabular-nums ${
                              points >= 0
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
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
                            className="flex h-11 w-14 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs active:scale-95 dark:bg-slate-800 dark:text-white"
                          >
                            <Minus className="h-5 w-5" />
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
                            className="flex h-11 flex-1 items-center justify-center rounded-xl bg-white text-xl font-black text-slate-900 tabular-nums shadow-xs dark:bg-slate-800 dark:text-white"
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
                            className="flex h-11 w-14 items-center justify-center rounded-xl bg-white text-slate-700 shadow-xs active:scale-95 dark:bg-slate-800 dark:text-white"
                          >
                            <Plus className="h-5 w-5" />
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

      {/* TABLA AMPLIA (SIEMPRE EN ESCRITORIO, OPCIONAL EN MÓVIL) */}
      <div
        className={`${
          mobileMode === 'compare' ? 'block' : 'hidden md:block'
        } overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/50">
                <th className="min-w-[200px] px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Categoría
                </th>
                {match.players.map((p) => (
                  <th key={p.id} className="min-w-[140px] px-3 py-3 text-center">
                    <div className="inline-flex items-center gap-2">
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                        {p.name}
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {groupedCategories.map((group) => (
                <Fragment key={group.name}>
                  <tr className="bg-slate-50/50 dark:bg-slate-950/30">
                    <td
                      colSpan={match.players.length + 1}
                      className="px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400"
                    >
                      {group.name}
                    </td>
                  </tr>
                  {group.items.map((cat) => (
                    <tr key={cat.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3 align-middle">
                        <p className="font-bold text-slate-900 dark:text-white">{cat.label}</p>
                        {cat.description && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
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
                                <div className="inline-flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSheetValue(p.id, cat, clampValue(cat, numVal - 1))
                                    }
                                    aria-label={`Restar 1 a ${cat.label} para ${p.name}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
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
                                    className="min-w-[48px] rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-base font-extrabold text-slate-900 tabular-nums hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white"
                                  >
                                    {numVal}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      updateSheetValue(p.id, cat, clampValue(cat, numVal + 1))
                                    }
                                    aria-label={`Sumar 1 a ${cat.label} para ${p.name}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                {showConv && (
                                  <span
                                    className={`text-[11px] font-bold tabular-nums ${
                                      pts >= 0
                                        ? 'text-emerald-600 dark:text-emerald-400'
                                        : 'text-rose-600 dark:text-rose-400'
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
              <tr className="border-t-2 border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950/60">
                <td className="px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Puntuación Total
                </td>
                {match.players.map((p) => {
                  const isLeader = ranked[0]?.player.score === p.score;
                  return (
                    <td
                      key={p.id}
                      className={`px-3 py-3 text-center text-xl font-black tabular-nums ${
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmFinish(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              ¿Guardar hoja y finalizar partida?
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              El desglose por categorías quedará guardado en tu historial.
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
                  <span className="text-base font-black tabular-nums">{player.score} PV</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className="rounded-2xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Seguir editando
              </button>
              <button
                type="button"
                onClick={async () => {
                  setConfirmFinish(false);
                  await onFinishMatch({ ...match, elapsedSeconds: elapsed });
                }}
                className="rounded-2xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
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
