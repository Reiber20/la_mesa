import { useMemo, useState } from 'react';
import {
  BarChart3,
  Clock,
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
import type { Match, PlayerProfile, PlayerTokenShape } from '../../types/models';
import type { GameTemplate } from '../../types/templates';
import { MatchChartsPanel } from '../common/MatchChartsPanel';
import { LeaderCrownBadge, PlayerToken } from '../common/PlayerToken';
import {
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

  const playerStats: PlayerStatRow[] = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        color: string;
        tokenShape?: PlayerTokenShape | string;
        games: number;
        wins: number;
        best: number;
        lowest: number;
      }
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
            tokenShape: mp.tokenShape,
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
        tokenShape: row.tokenShape,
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
        <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--wood-surface-ink)]">
          Historial y estadísticas
        </h2>
        <p className="text-sm font-medium text-[var(--wood-surface-muted)]">
          Consulta partidas guardadas, filtra por juego o jugador y analiza resultados.
        </p>
      </div>

      {/* Filtros */}
      <div className="tavern-card grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="mb-1 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
            <Filter className="h-3 w-3" strokeWidth={2.1} /> Juego
          </label>
          <select
            value={gameFilter}
            onChange={(e) => setGameFilter(e.target.value)}
            className="tavern-input w-full px-3 py-2 text-xs font-bold"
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
          <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
            Jugador
          </label>
          <select
            value={playerFilter}
            onChange={(e) => setPlayerFilter(e.target.value)}
            className="tavern-input w-full px-3 py-2 text-xs font-bold"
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
          <label className="mb-1 block text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
            Estado
          </label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'finished' | 'paused')}
            className="tavern-input w-full px-3 py-2 text-xs font-bold"
          >
            <option value="all">Todas las partidas</option>
            <option value="finished">Terminadas</option>
            <option value="paused">Pausadas</option>
          </select>
        </div>
      </div>

      {/* KPIs resumen */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="tavern-card p-4">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Partidas terminadas</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--ink)] tabular-nums">
            {finishedMatches.length}
          </p>
        </div>
        <div className="tavern-card p-4">
          <p className="text-xs font-bold text-[var(--ink-muted)]">En curso / pausadas</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--accent-crimson)] tabular-nums">
            {filteredMatches.filter((m) => m.status !== 'finished').length}
          </p>
        </div>
        <div className="tavern-card p-4">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Juego más jugado</p>
          <p className="font-display mt-1 truncate text-lg font-bold text-[var(--accent-forest)] dark:text-[var(--accent-gold)]">
            {favoriteGame}
          </p>
        </div>
        <div className="tavern-card p-4">
          <p className="text-xs font-bold text-[var(--ink-muted)]">Mejor puntuación</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--accent-gold)] tabular-nums">
            {playerStats.length > 0 ? Math.max(...playerStats.map((s) => s.bestScore)) : '—'}
          </p>
        </div>
      </div>

      {/* Gráfica de estadísticas */}
      {playerStats.length > 0 && (
        <section className="tavern-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3
              className="h-4.5 w-4.5 text-[var(--accent-forest)] dark:text-[var(--accent-gold)]"
              strokeWidth={2.1}
            />
            <h3 className="font-display text-base font-bold text-[var(--ink)]">
              Porcentaje de victorias y récords
            </h3>
          </div>
          <WinRateBarChart rows={playerStats} />
        </section>
      )}

      {/* Lista de partidas */}
      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--wood-surface-muted)]">
          Registro de partidas ({filteredMatches.length})
        </h3>

        {filteredMatches.length === 0 ? (
          <div className="tavern-card border-dashed p-8 text-center">
            <Trophy
              className="mx-auto h-9 w-9 text-[var(--ink-muted)] opacity-50"
              strokeWidth={2.1}
            />
            <p className="font-display mt-2 text-sm font-bold text-[var(--ink)]">
              No hay partidas registradas con estos filtros.
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
              Cuando termines o pauses una partida aparecerá aquí con su clasificación completa.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredMatches.map((m) => {
              const ranked = rankPlayers(m.players, m.winCondition);
              const winners = m.players.filter((p) => m.winnerIds.includes(p.id));
              return (
                <article
                  key={m.id}
                  className="tavern-card relative flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-display truncate text-base font-bold text-[var(--ink)]">
                          {m.title}
                        </h4>
                        <p className="text-xs font-medium text-[var(--ink-muted)]">
                          {formatShortDate(m.finishedAt ?? m.updatedAt)} ·{' '}
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Clock className="h-3 w-3" strokeWidth={2.1} />{' '}
                            {formatDuration(m.elapsedSeconds)}
                          </span>
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2.5 py-0.5 text-[11px] font-bold ${
                          m.status === 'finished'
                            ? 'border-[var(--accent-forest)]/45 bg-[var(--accent-forest)]/15 text-[var(--ink)]'
                            : 'border-[#8A5F16]/45 bg-[var(--accent-gold)]/20 text-[var(--ink)]'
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
                      <div className="mt-2.5">
                        <LeaderCrownBadge
                          label={`Ganador: ${winners.map((w) => w.name).join(' & ')}`}
                        />
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {ranked.map(({ player, rank, isLeader }) => (
                        <span
                          key={player.id}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-tile)] bg-[var(--bg-secondary)]/70 px-2.5 py-1 text-xs font-bold text-[var(--ink)] tabular-nums"
                        >
                          <span className="text-[var(--ink-muted)]">{rank}.º</span>
                          <PlayerToken
                            color={player.color}
                            shape={player.tokenShape}
                            isLeader={m.status === 'finished' && isLeader}
                            size="xs"
                          />
                          <span className="font-display">{player.name}:</span>
                          <strong>{player.score}</strong>
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-dashed border-[var(--border-strong)]/55 pt-3">
                    {m.status !== 'finished' && (
                      <button
                        type="button"
                        onClick={() => onResumeMatch(m)}
                        className="forest-btn inline-flex min-h-10 items-center gap-1 px-3 py-1.5 text-xs font-extrabold"
                      >
                        <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.1} />
                        Reanudar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setDetailMatch(m)}
                      className="parchment-btn inline-flex min-h-10 items-center gap-1 px-3 py-1.5 text-xs font-bold"
                    >
                      <Eye className="h-3.5 w-3.5" strokeWidth={2.1} />
                      Detalle y gráfica
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMatch(m.id)}
                      aria-label={`Eliminar ${m.title}`}
                      className="parchment-btn flex h-10 w-10 items-center justify-center text-[var(--accent-crimson)]"
                    >
                      <Trash2 className="h-4 w-4" strokeWidth={2.1} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal de detalle de partida */}
      {detailMatch && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18120E]/70 p-3 sm:p-5"
          onClick={() => setDetailMatch(null)}
        >
          <div
            className="tavern-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-4">
              <div>
                <h3 className="font-display text-lg font-bold text-[var(--ink)]">
                  {detailMatch.title}
                </h3>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  {formatShortDate(detailMatch.finishedAt ?? detailMatch.updatedAt)} · Duración{' '}
                  {formatDuration(detailMatch.elapsedSeconds)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailMatch(null)}
                aria-label="Cerrar detalle"
                className="parchment-btn flex h-10 w-10 items-center justify-center"
              >
                <X className="h-5 w-5" strokeWidth={2.1} />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {/* Clasificación final */}
              <div className="space-y-2">
                <h4 className="font-display text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                  Clasificación
                </h4>
                {rankPlayers(detailMatch.players, detailMatch.winCondition).map(
                  ({ player, rank, isLeader }) => (
                    <div
                      key={player.id}
                      className={`flex items-center justify-between rounded-xl border px-4 py-2.5 ${
                        isLeader
                          ? 'border-[#8A5F16]/60 bg-[var(--accent-gold)]/20'
                          : 'border-[var(--border-tile)] bg-[var(--bg-secondary)]/55'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 text-sm font-bold text-[var(--ink)]">
                        <span className="w-5 text-xs text-[var(--ink-muted)] tabular-nums">
                          {rank}.º
                        </span>
                        <PlayerToken
                          color={player.color}
                          shape={player.tokenShape}
                          isLeader={isLeader}
                          size="sm"
                        />
                        <span className="font-display">{player.name}</span>
                      </span>
                      <span className="text-lg font-extrabold text-[var(--ink)] tabular-nums">
                        {player.score}
                      </span>
                    </div>
                  ),
                )}
              </div>

              {/* Gráficas de la partida (4 tipos) */}
              <MatchChartsPanel
                match={detailMatch}
                title="Gráfica de la partida"
                collapsible={false}
              />

              {/* Desglose por categorías si es hoja dedicada */}
              {detailMatch.mode === 'sheet' && detailTemplate && (
                <div>
                  <h4 className="font-display mb-2 text-xs font-bold uppercase tracking-wider text-[var(--ink-muted)]">
                    Desglose por categorías
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-[var(--border-tile)]">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border-strong)] bg-[var(--bg-secondary)]">
                          <th className="px-3 py-2 font-extrabold text-[var(--ink)]">Categoría</th>
                          {detailMatch.players.map((p) => (
                            <th key={p.id} className="font-display px-3 py-2 text-center font-bold">
                              {p.name}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {detailTemplate.categories.map((cat) => (
                          <tr
                            key={cat.id}
                            className="border-b border-dashed border-[var(--border-strong)]/45"
                          >
                            <td className="px-3 py-2 font-bold text-[var(--ink)]">{cat.label}</td>
                            {detailMatch.players.map((p) => {
                              const breakdown = computeSheetBreakdown(
                                detailTemplate,
                                p.sheetValues,
                                detailMatch.initialScore,
                              );
                              return (
                                <td
                                  key={p.id}
                                  className="px-3 py-2 text-center font-extrabold text-[var(--ink)] tabular-nums"
                                >
                                  {breakdown.categoryPoints[cat.id] ?? 0}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="border-t-2 border-[var(--border-strong)] bg-[var(--accent-gold)]/18">
                          <td className="px-3 py-2 font-extrabold text-[var(--ink)]">Total</td>
                          {detailMatch.players.map((p) => (
                            <td
                              key={p.id}
                              className="px-3 py-2 text-center text-sm font-extrabold text-[var(--ink)] tabular-nums"
                            >
                              {p.score}
                            </td>
                          ))}
                        </tr>
                      </tfoot>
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
