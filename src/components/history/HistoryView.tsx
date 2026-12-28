import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
  Crown,
  Eye,
  Filter,
  RotateCcw,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { findTemplateById } from '../../data/templates';
import {
  computeSheetBreakdown,
  formatDuration,
  formatShortDate,
  rankPlayers,
} from '../../lib/scoring';
import type { Match, PlayerProfile } from '../../types/models';
import type { GameTemplate } from '../../types/templates';
import {
  RoundEvolutionChart,
  WinRateBarChart,
  type PlayerStatRow,
} from '../common/StatsCharts';

interface HistoryViewProps {
  matches: Match[];
  players: PlayerProfile[];
  customTemplates: GameTemplate[];
  onResumeMatch: (match: Match) => Promise<void>;
  onDeleteMatch: (id: string) => Promise<void>;
}

export function HistoryView({
  matches,
  players,
  customTemplates,
  onResumeMatch,
  onDeleteMatch,
}: HistoryViewProps) {
  const [gameFilter, setGameFilter] = useState<string>('all');
  const [playerFilter, setPlayerFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'finished' | 'paused'>('all');
  const [detailMatch, setDetailMatch] = useState<Match | null>(null);

  const uniqueGames = useMemo(() => {
    const names = new Set(matches.map((m) => m.title));
    return Array.from(names).sort((a, b) => a.localeCompare(b, 'es'));
  }, [matches]);

  const uniquePlayerNames = useMemo(() => {
    const set = new Set<string>();
    for (const p of players) set.add(p.name);
    for (const m of matches) {
      for (const mp of m.players) set.add(mp.name);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [matches, players]);

  const filteredMatches = useMemo(() => {
    return matches.filter((m) => {
      if (statusFilter === 'finished' && m.status !== 'finished') return false;
      if (statusFilter === 'paused' && m.status !== 'paused') return false;
      if (gameFilter !== 'all' && m.title !== gameFilter) return false;
      if (
        playerFilter !== 'all' &&
        !m.players.some((p) => p.name.toLowerCase() === playerFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [matches, statusFilter, gameFilter, playerFilter]);

  const finishedMatches = useMemo(
    () => filteredMatches.filter((m) => m.status === 'finished'),
    [filteredMatches],
  );

  // Estadísticas agregadas sobre las partidas terminadas filtradas
  const playerStats: PlayerStatRow[] = useMemo(() => {
    const map = new Map<
      string,
      { name: string; color: string; games: number; wins: number; best: number; lowest: number }
    >();

    for (const m of finishedMatches) {
      for (const mp of m.players) {
        const key = mp.name.trim().toLowerCase();
        const isWinner = m.winnerIds.includes(mp.id);
        const existing = map.get(key);
        if (!existing) {
          map.set(key, {
            name: mp.name,
            color: mp.color,
            games: 1,
            wins: isWinner ? 1 : 0,
            best: mp.score,
            lowest: mp.score,
          });
        } else {
          existing.games += 1;
          if (isWinner) existing.wins += 1;
          existing.best = Math.max(existing.best, mp.score);
          existing.lowest = Math.min(existing.lowest, mp.score);
        }
      }
    }

    return Array.from(map.values())
      .map((row) => ({
        name: row.name,
        color: row.color,
        games: row.games,
        wins: row.wins,
        winRate: Math.round((row.wins / row.games) * 100),
        bestScore: row.best,
        lowestScore: row.lowest,
      }))
      .sort((a, b) => b.wins - a.wins || b.winRate - a.winRate);
  }, [finishedMatches]);

  const favoriteGame = useMemo(() => {
    if (finishedMatches.length === 0) return '—';
    const counts = new Map<string, number>();
    for (const m of finishedMatches) {
      counts.set(m.title, (counts.get(m.title) ?? 0) + 1);
    }
    let bestName = '—';
    let bestCount = 0;
    for (const [name, cnt] of counts.entries()) {
      if (cnt > bestCount) {
        bestName = name;
        bestCount = cnt;
      }
    }
    return bestName;
  }, [finishedMatches]);

  const detailTemplate = detailMatch
    ? findTemplateById(detailMatch.templateId, customTemplates)
    : undefined;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          Historial y estadísticas
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Consulta partidas guardadas, filtra por juego o jugador y analiza resultados.
        </p>
      </div>

      {/* Filtros */}
      <div className="grid gap-2.5 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <Filter className="h-3 w-3" /> Juego
          </label>
          <select
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Todos los juegos</option>
            {uniqueGames.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Jugador
          </label>
          <select
            value={playerFilter}
            onChange={(e) => setPlayerFilter(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Todos los jugadores</option>
            {uniquePlayerNames.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Estado
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'finished' | 'paused')}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          >
            <option value="all">Todas las partidas</option>
            <option value="finished">Terminadas</option>
            <option value="paused">Pausadas</option>
          </select>
        </div>
      </div>

      {/* KPIs resumen */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Partidas terminadas
          </p>
          <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums dark:text-white">
            {finishedMatches.length}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            En curso / pausadas
          </p>
          <p className="mt-1 text-2xl font-black text-amber-600 tabular-nums dark:text-amber-400">
            {filteredMatches.filter((m) => m.status !== 'finished').length}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Juego más jugado
          </p>
          <p className="mt-1 truncate text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
            {favoriteGame}
          </p>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Mejor puntuación
          </p>
          <p className="mt-1 text-2xl font-black text-emerald-600 tabular-nums dark:text-emerald-400">
            {playerStats.length > 0 ? Math.max(...playerStats.map((s) => s.bestScore)) : '—'}
          </p>
        </div>
      </div>

      {/* Gráfica de estadísticas */}
      {playerStats.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              Porcentaje de victorias y récords
            </h3>
          </div>
          <WinRateBarChart rows={playerStats} />
        </section>
      )}

      {/* Lista de partidas */}
      <section className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Registro de partidas ({filteredMatches.length})
        </h3>

        {filteredMatches.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-8 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <Trophy className="mx-auto h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="mt-2 text-sm font-bold text-slate-600 dark:text-slate-300">
              No hay partidas registradas con estos filtros.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Cuando termines o pauses una partida aparecerá aquí con su clasificación completa.
            </p>
          </div>
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {filteredMatches.map((m) => {
              const ranked = rankPlayers(m.players, m.winCondition);
              const winners = m.players.filter((p) => m.winnerIds.includes(p.id));
              return (
                <article
                  key={m.id}
                  className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                          {m.title}
                        </h4>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {formatShortDate(m.finishedAt ?? m.updatedAt)} ·{' '}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3" /> {formatDuration(m.elapsedSeconds)}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          m.status === 'finished'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {m.status === 'finished'
                          ? 'Terminada'
                          : m.status === 'paused'
                            ? 'Pausada'
                            : 'En curso'}
                      </span>
                    </div>

                    {m.status === 'finished' && winners.length > 0 && (
                      <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                        <Crown className="h-3.5 w-3.5 text-amber-500" />
                        Ganador: {winners.map((w) => w.name).join(' & ')}
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ranked.map(({ player, rank }) => (
                        <span
                          key={player.id}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 tabular-nums dark:bg-slate-800/70 dark:text-slate-200"
                        >
                          <span className="text-slate-400">{rank}.º</span>
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: player.color }}
                          />
                          {player.name}: <strong>{player.score}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                    {m.status !== 'finished' && (
                      <button
                        type="button"
                        onClick={() => onResumeMatch(m)}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Reanudar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailMatch(m)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Detalle y gráfica
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMatch(m.id)}
                      aria-label={`Eliminar ${m.title}`}
                      className="rounded-xl p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de detalle de partida y evolución por rondas */}
      {detailMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5"
          onClick={() => setDetailMatch(null)}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  {detailMatch.title}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatShortDate(detailMatch.finishedAt ?? detailMatch.updatedAt)} · Duración{' '}
                  {formatDuration(detailMatch.elapsedSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailMatch(null)}
                aria-label="Cerrar detalle"
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Clasificación final */}
              <div className="space-y-2">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  Clasificación
                </h4>
                {rankPlayers(detailMatch.players, detailMatch.winCondition).map(
                  ({ player, rank, isLeader }) => (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between rounded-2xl px-4 py-2.5 ${
                        isLeader
                          ? 'bg-amber-50 text-amber-950 dark:bg-amber-950/40 dark:text-amber-200'
                          : 'bg-slate-50 dark:bg-slate-800/60'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-bold">
                        <span className="w-5 text-xs text-slate-400 tabular-nums">{rank}.º</span>
                        <span
                          className="h-3.5 w-3.5 rounded-full"
                          style={{ backgroundColor: player.color }}
                        />
                        {player.name}
                        {isLeader && <Crown className="h-4 w-4 text-amber-500" />}
                      </span>
                      <span className="text-lg font-black tabular-nums">{player.score}</span>
                    </div>
                  ),
                )}
              </div>

              {/* Gráfica por rondas / acciones */}
              {detailMatch.mode !== 'sheet' && (
                <div>
                  <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Evolución de puntuación por rondas
                  </h4>
                  <RoundEvolutionChart match={detailMatch} />
                </div>
              )}

              {/* Desglose por categorías si es hoja dedicada */}
              {detailMatch.mode === 'sheet' && detailTemplate && (
                <div>
                  <h4 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Desglose por categorías
                  </h4>
                  <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950/50">
                          <th className="px-3 py-2 font-bold text-slate-500">Categoría</th>
                          {detailMatch.players.map((p) => (
                            <th key={p.id} className="px-3 py-2 text-center font-bold">
                              {p.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {detailTemplate.categories.map((cat) => (
                          <tr key={cat.id}>
                            <td className="px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">
                              {cat.label}
                            </td>
                            {detailMatch.players.map((p) => {
                              const breakdown = computeSheetBreakdown(
                                detailTemplate,
                                p.sheetValues,
                                detailMatch.initialScore,
                              );
                              return (
                                <td
                                  key={p.id}
                                  className="px-3 py-2 text-center font-bold tabular-nums"
                                >
                                  {breakdown.categoryPoints[cat.id] ?? 0}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
