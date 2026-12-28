import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Clock,
  Crown,
  Flame,
  LayoutGrid,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { BUILTIN_TEMPLATES } from '../../data/templates';
import {
  computeSheetBreakdown,
  createEmptySheetValues,
  createId,
  formatShortDate,
} from '../../lib/scoring';
import {
  PLAYER_COLORS,
  PLAYER_TOKEN_SHAPES,
  type Match,
  type MatchMode,
  type MatchPlayer,
  type PlayerProfile,
  type PlayerTokenShape,
} from '../../types/models';
import type { GameTemplate, WinCondition } from '../../types/templates';
import { PlayerToken } from '../common/PlayerToken';

interface MatchSetupProps {
  players: PlayerProfile[];
  customTemplates: GameTemplate[];
  pausedMatches: Match[];
  preselectedTemplateId?: string | null;
  onClearPreselectedTemplate?: () => void;
  onUpsertPlayer: (input: {
    name: string;
    color: string;
    tokenShape?: PlayerTokenShape;
  }) => Promise<PlayerProfile>;
  onStartMatch: (match: Match) => Promise<void>;
  onResumeMatch: (match: Match) => Promise<void>;
  onDeleteMatch: (id: string) => Promise<void>;
}

interface DraftRosterPlayer {
  draftId: string;
  profileId?: string;
  name: string;
  color: string;
  tokenShape: PlayerTokenShape;
}

export function MatchSetup({
  players,
  customTemplates,
  pausedMatches,
  preselectedTemplateId,
  onClearPreselectedTemplate,
  onUpsertPlayer,
  onStartMatch,
  onResumeMatch,
  onDeleteMatch,
}: MatchSetupProps) {
  const allTemplates = useMemo(
    () => [...BUILTIN_TEMPLATES, ...customTemplates],
    [customTemplates],
  );

  const initialTemplate = preselectedTemplateId
    ? allTemplates.find((t) => t.id === preselectedTemplateId) ?? null
    : null;

  const [setupType, setSetupType] = useState<'flexible' | 'template'>(
    initialTemplate ? 'template' : 'flexible',
  );
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(
    initialTemplate?.id ?? allTemplates[0].id,
  );
  const [title, setTitle] = useState<string>(initialTemplate?.name ?? '');
  const [flexMode, setFlexMode] = useState<'free' | 'rounds'>('free');
  const [winCondition, setWinCondition] = useState<WinCondition>(
    initialTemplate?.winCondition ?? 'highest',
  );
  const [initialScore, setInitialScore] = useState<number>(
    initialTemplate?.initialScore ?? 0,
  );
  const [targetScoreText, setTargetScoreText] = useState<string>(
    initialTemplate?.targetScore ? String(initialTemplate.targetScore) : '',
  );

  const [roster, setRoster] = useState<DraftRosterPlayer[]>(() => {
    if (players.length >= 2) {
      return players.slice(0, 2).map((p, idx) => ({
        draftId: createId('dr'),
        profileId: p.id,
        name: p.name,
        color: p.color,
        tokenShape: p.tokenShape ?? PLAYER_TOKEN_SHAPES[idx % PLAYER_TOKEN_SHAPES.length].id,
      }));
    }
    return [
      {
        draftId: createId('dr'),
        name: 'Jugador 1',
        color: PLAYER_COLORS[0].hex,
        tokenShape: 'meeple',
      },
      {
        draftId: createId('dr'),
        name: 'Jugador 2',
        color: PLAYER_COLORS[1].hex,
        tokenShape: 'pawn',
      },
    ];
  });

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PLAYER_COLORS[2].hex);
  const [newShape, setNewShape] = useState<PlayerTokenShape>('die');
  const [saveAsProfile, setSaveAsProfile] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeTemplate =
    setupType === 'template'
      ? allTemplates.find((t) => t.id === selectedTemplateId) ?? allTemplates[0]
      : null;

  const minPlayers = activeTemplate ? activeTemplate.minPlayers : 2;
  const maxPlayers = Math.min(12, activeTemplate ? activeTemplate.maxPlayers : 12);

  const handleSelectTemplate = (tpl: GameTemplate) => {
    setSetupType('template');
    setSelectedTemplateId(tpl.id);
    setWinCondition(tpl.winCondition);
    setInitialScore(tpl.initialScore ?? 0);
    setTargetScoreText(tpl.targetScore ? String(tpl.targetScore) : '');
    setTitle(tpl.name);
    onClearPreselectedTemplate?.();
  };

  const handleToggleProfile = (profile: PlayerProfile) => {
    setError(null);
    const exists = roster.some((r) => r.profileId === profile.id);
    if (exists) {
      setRoster((prev) => prev.filter((r) => r.profileId !== profile.id));
      return;
    }
    if (roster.length >= maxPlayers) {
      setError(`Este modo admite un máximo de ${maxPlayers} jugadores.`);
      return;
    }
    setRoster((prev) => [
      ...prev,
      {
        draftId: createId('dr'),
        profileId: profile.id,
        name: profile.name,
        color: profile.color,
        tokenShape: profile.tokenShape ?? 'meeple',
      },
    ]);
  };

  const handleAddInlinePlayer = async () => {
    const cleanName = newName.trim();
    if (!cleanName) {
      setError('Escribe un nombre para añadir al jugador.');
      return;
    }
    if (roster.length >= maxPlayers) {
      setError(`Máximo ${maxPlayers} jugadores en esta configuración.`);
      return;
    }
    setError(null);
    let profileId: string | undefined;
    if (saveAsProfile) {
      const saved = await onUpsertPlayer({
        name: cleanName,
        color: newColor,
        tokenShape: newShape,
      });
      profileId = saved.id;
    }
    setRoster((prev) => [
      ...prev,
      {
        draftId: createId('dr'),
        profileId,
        name: cleanName,
        color: newColor,
        tokenShape: newShape,
      },
    ]);
    setNewName('');
    const nextIdx = roster.length + 3;
    setNewColor(PLAYER_COLORS[nextIdx % PLAYER_COLORS.length].hex);
    setNewShape(PLAYER_TOKEN_SHAPES[nextIdx % PLAYER_TOKEN_SHAPES.length].id);
  };

  const handleAddQuickGuest = () => {
    if (roster.length >= maxPlayers) {
      setError(`Máximo ${maxPlayers} jugadores.`);
      return;
    }
    setError(null);
    const idx = roster.length;
    setRoster((prev) => [
      ...prev,
      {
        draftId: createId('dr'),
        name: `Jugador ${idx + 1}`,
        color: PLAYER_COLORS[idx % PLAYER_COLORS.length].hex,
        tokenShape: PLAYER_TOKEN_SHAPES[idx % PLAYER_TOKEN_SHAPES.length].id,
      },
    ]);
  };

  const cycleRosterToken = (draftId: string) => {
    setRoster((prev) =>
      prev.map((item) => {
        if (item.draftId !== draftId) return item;
        const currIdx = PLAYER_TOKEN_SHAPES.findIndex((s) => s.id === item.tokenShape);
        const nextShape = PLAYER_TOKEN_SHAPES[(currIdx + 1) % PLAYER_TOKEN_SHAPES.length].id;
        return { ...item, tokenShape: nextShape };
      }),
    );
  };

  const moveRosterPlayer = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= roster.length) return;
    setRoster((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(index, 1);
      copy.splice(target, 0, item);
      return copy;
    });
  };

  const handleStart = async () => {
    if (roster.length < minPlayers) {
      setError(`Selecciona al menos ${minPlayers} jugador${minPlayers > 1 ? 'es' : ''}.`);
      return;
    }
    if (roster.length > maxPlayers) {
      setError(`Este juego admite como máximo ${maxPlayers} jugadores.`);
      return;
    }

    const now = new Date().toISOString();
    const effectiveMode: MatchMode = activeTemplate ? activeTemplate.mode : flexMode;
    const effectiveWin: WinCondition = activeTemplate ? activeTemplate.winCondition : winCondition;
    const effectiveInitial = activeTemplate ? (activeTemplate.initialScore ?? 0) : initialScore;
    const parsedTarget =
      targetScoreText.trim() !== '' && !Number.isNaN(Number(targetScoreText))
        ? Number(targetScoreText)
        : activeTemplate?.targetScore;

    const matchPlayers: MatchPlayer[] = roster.map((r) => {
      const sheetValues = activeTemplate?.mode === 'sheet' ? createEmptySheetValues(activeTemplate) : {};
      const startScore =
        activeTemplate?.mode === 'sheet'
          ? computeSheetBreakdown(activeTemplate, sheetValues, effectiveInitial).total
          : effectiveInitial;
      return {
        id: createId('mp'),
        profileId: r.profileId,
        name: r.name,
        color: r.color,
        tokenShape: r.tokenShape,
        score: startScore,
        roundScores: effectiveMode === 'rounds' ? [0] : [],
        sheetValues,
      };
    });

    const matchTitle =
      title.trim() ||
      (activeTemplate
        ? activeTemplate.name
        : flexMode === 'rounds'
          ? 'Partida por rondas'
          : 'Contador rápido');

    const match: Match = {
      id: createId('m'),
      title: matchTitle,
      templateId: activeTemplate?.id,
      mode: effectiveMode,
      winCondition: effectiveWin,
      initialScore: effectiveInitial,
      targetScore: parsedTarget,
      status: 'in_progress',
      currentRound: 1,
      players: matchPlayers,
      winnerIds: [],
      undoStack: [],
      elapsedSeconds: 0,
      startedAt: now,
      updatedAt: now,
    };

    await onStartMatch(match);
  };

  return (
    <div className="space-y-6">
      {/* Partidas pausadas */}
      {pausedMatches.length > 0 && (
        <section className="tile-card bg-[var(--accent-ochre)]/15 p-4">
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4.5 w-4.5 text-[var(--accent-warm)]" strokeWidth={2.25} />
            <h2 className="font-display text-base font-bold text-[var(--ink)]">
              Partidas pausadas ({pausedMatches.length})
            </h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {pausedMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-xl border-2 border-[var(--border-tile)] bg-[var(--bg-tile)] p-3 shadow-[0_3px_0_var(--shadow-tile)]"
              >
                <div className="min-w-0">
                  <p className="font-display truncate text-sm font-bold text-[var(--ink)]">
                    {m.title}
                  </p>
                  <p className="truncate text-xs font-medium text-[var(--ink-muted)]">
                    {m.players.map((p) => `${p.name} (${p.score})`).join(' · ')}
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-[var(--ink-muted)]">
                    {formatShortDate(m.updatedAt)}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onResumeMatch(m)}
                    className="tile-btn-sm inline-flex min-h-11 items-center gap-1.5 bg-[var(--accent-primary)] px-3 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.25} />
                    Reanudar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMatch(m.id)}
                    aria-label="Eliminar partida pausada"
                    className="tile-btn-sm flex h-11 w-11 items-center justify-center bg-[var(--bg-secondary)] text-[var(--accent-warm)]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={2.25} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Cabecera Nueva Partida */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
            Preparar mesa
          </h2>
          <p className="text-sm font-medium text-[var(--ink-muted)]">
            Elige un contador flexible rápido o una hoja de juego troquelada.
          </p>
        </div>

        <div className="tile-panel inline-grid grid-cols-2 gap-1.5 p-1">
          <button
            type="button"
            onClick={() => {
              setSetupType('flexible');
              setTitle('');
              setWinCondition('highest');
              setInitialScore(0);
              setTargetScoreText('');
              onClearPreselectedTemplate?.();
            }}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
              setupType === 'flexible'
                ? 'border-2 border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Flame className="h-4 w-4" strokeWidth={2.25} />
            Contador flexible
          </button>
          <button
            type="button"
            onClick={() => {
              const tpl = allTemplates.find((t) => t.id === selectedTemplateId) ?? allTemplates[0];
              handleSelectTemplate(tpl);
            }}
            className={`flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition sm:text-sm ${
              setupType === 'template'
                ? 'border-2 border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <LayoutGrid className="h-4 w-4" strokeWidth={2.25} />
            Hoja de juego
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Columna izquierda: Configuración de modo / plantilla */}
        <div className="space-y-4 lg:col-span-5">
          {setupType === 'template' ? (
            <div className="tile-card p-4">
              <label className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                Selecciona juego o plantilla
              </label>
              <div className="grid max-h-72 gap-2.5 overflow-y-auto pr-1">
                {allTemplates.map((tpl) => {
                  const selected = tpl.id === activeTemplate?.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`flex items-start justify-between gap-3 rounded-lg border-2 p-3 text-left transition ${
                        selected
                          ? 'border-[var(--border-tile)] bg-[var(--accent-ochre)]/20 shadow-[0_3px_0_var(--shadow-tile)]'
                          : 'border-[var(--border-tile)]/35 bg-[var(--bg-secondary)]/55 hover:border-[var(--border-tile)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-sm border border-[var(--border-tile)]"
                            style={{ backgroundColor: tpl.accentColor }}
                          />
                          <span className="font-display truncate text-sm font-bold text-[var(--ink)]">
                            {tpl.name}
                          </span>
                          {tpl.isCustom && (
                            <span className="rounded-md border border-[var(--border-tile)] bg-[var(--bg-tile)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                              Propia
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs font-medium text-[var(--ink-muted)]">
                          {tpl.description}
                        </p>
                      </div>
                      {selected && (
                        <Check className="h-4.5 w-4.5 shrink-0 text-[var(--accent-primary)]" strokeWidth={2.5} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="tile-card space-y-4 p-4">
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  Nombre de la partida (opcional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Catan, Root, Scout..."
                  className="tile-input w-full px-3.5 py-2.5 text-sm font-semibold"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  Modo de marcador
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setFlexMode('free')}
                    className={`rounded-lg border-2 p-3 text-left transition ${
                      flexMode === 'free'
                        ? 'border-[var(--border-tile)] bg-[var(--accent-ochre)]/25 shadow-[0_3px_0_var(--shadow-tile)]'
                        : 'border-[var(--border-tile)]/35 bg-[var(--bg-secondary)]/50'
                    }`}
                  >
                    <span className="font-display block text-sm font-bold text-[var(--ink)]">
                      Marcador libre
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Suma y resta en tiempo real
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlexMode('rounds')}
                    className={`rounded-lg border-2 p-3 text-left transition ${
                      flexMode === 'rounds'
                        ? 'border-[var(--border-tile)] bg-[var(--accent-ochre)]/25 shadow-[0_3px_0_var(--shadow-tile)]'
                        : 'border-[var(--border-tile)]/35 bg-[var(--bg-secondary)]/50'
                    }`}
                  >
                    <span className="font-display block text-sm font-bold text-[var(--ink)]">
                      Por rondas
                    </span>
                    <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                      Tabla ronda a ronda
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                    Puntuación inicial
                  </label>
                  <input
                    type="number"
                    value={initialScore}
                    onChange={(e) => setInitialScore(parseInt(e.target.value, 10) || 0)}
                    className="tile-input w-full px-3 py-2 text-sm font-bold tabular-nums"
                  />
                  <div className="mt-1.5 flex gap-1.5">
                    {[0, 20, 50].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setInitialScore(preset)}
                        className="tile-btn-sm bg-[var(--bg-secondary)] px-2.5 py-1 text-[11px] font-bold text-[var(--ink)] tabular-nums"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                    Meta de puntos (opc.)
                  </label>
                  <input
                    type="number"
                    value={targetScoreText}
                    onChange={(e) => setTargetScoreText(e.target.value)}
                    placeholder="Ej. 100"
                    className="tile-input w-full px-3 py-2 text-sm font-bold tabular-nums"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  Regla de victoria
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setWinCondition('highest')}
                    className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2 text-xs font-bold transition ${
                      winCondition === 'highest'
                        ? 'border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                        : 'border-[var(--border-tile)]/35 bg-[var(--bg-secondary)]/50 text-[var(--ink-muted)]'
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5" strokeWidth={2.25} />
                    Mayor puntuación
                  </button>
                  <button
                    type="button"
                    onClick={() => setWinCondition('lowest')}
                    className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg border-2 px-3 py-2 text-xs font-bold transition ${
                      winCondition === 'lowest'
                        ? 'border-[var(--border-tile)] bg-[var(--accent-warm)] text-[var(--accent-warm-ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                        : 'border-[var(--border-tile)]/35 bg-[var(--bg-secondary)]/50 text-[var(--ink-muted)]'
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5" strokeWidth={2.25} />
                    Menor puntuación
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTemplate && (
            <div className="tile-card p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  Reglas de la loseta
                </span>
                <span className="rounded-md border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink)] tabular-nums">
                  {activeTemplate.minPlayers}–{activeTemplate.maxPlayers} jug.
                </span>
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                <span className="rounded-lg border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2.5 py-1 font-bold text-[var(--ink)]">
                  {activeTemplate.mode === 'rounds'
                    ? 'Por rondas'
                    : `${activeTemplate.categories.length} categorías`}
                </span>
                <span className="rounded-lg border border-[var(--border-tile)] bg-[var(--accent-primary)]/15 px-2.5 py-1 font-bold text-[var(--ink)]">
                  {activeTemplate.winCondition === 'lowest'
                    ? 'Gana menor puntuación'
                    : 'Gana mayor puntuación'}
                </span>
                {activeTemplate.targetScore && (
                  <span className="rounded-lg border border-[var(--border-tile)] bg-[var(--accent-ochre)]/30 px-2.5 py-1 font-bold text-[var(--ink)] tabular-nums">
                    Meta: {activeTemplate.targetScore} pts
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Columna derecha: Selección de jugadores */}
        <div className="space-y-4 lg:col-span-7">
          <div className="tile-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-[var(--accent-primary)]" strokeWidth={2.25} />
                <h3 className="font-display text-base font-bold text-[var(--ink)]">
                  Fichas en la mesa ({roster.length}/{maxPlayers})
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddQuickGuest}
                className="tile-btn-sm inline-flex min-h-10 items-center gap-1 bg-[var(--bg-secondary)] px-3 py-1.5 text-xs font-bold text-[var(--ink)]"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                Invitado rápido
              </button>
            </div>

            {/* Perfiles reutilizables */}
            {players.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-bold text-[var(--ink-muted)]">
                  Tus perfiles guardados (pulsa para añadir o quitar):
                </p>
                <div className="flex flex-wrap gap-2">
                  {players.map((profile) => {
                    const selected = roster.some((r) => r.profileId === profile.id);
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        onClick={() => handleToggleProfile(profile)}
                        className={`tile-btn-sm inline-flex min-h-10 items-center gap-2 px-3 py-1.5 text-xs font-bold ${
                          selected
                            ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                            : 'bg-[var(--bg-tile)] text-[var(--ink)]'
                        }`}
                      >
                        <PlayerToken
                          color={profile.color}
                          shape={profile.tokenShape}
                          size="xs"
                        />
                        {profile.name}
                        {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Añadir nuevo jugador */}
            <div className="tile-panel mb-4 p-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddInlinePlayer();
                    }
                  }}
                  placeholder="Nombre del jugador..."
                  className="tile-input flex-1 bg-[var(--bg-tile)] px-3 py-2.5 text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={handleAddInlinePlayer}
                  className="tile-btn inline-flex min-h-12 items-center justify-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
                >
                  <UserPlus className="h-4 w-4" strokeWidth={2.25} />
                  Añadir ficha
                </button>
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {PLAYER_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setNewColor(c.hex)}
                      title={c.name}
                      aria-label={`Color ${c.name}`}
                      className={`h-7 w-7 rounded-md border-2 border-[var(--border-tile)] transition ${
                        newColor === c.hex
                          ? 'scale-110 shadow-[0_2px_0_var(--shadow-tile)] ring-2 ring-[var(--accent-ochre)]'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {PLAYER_TOKEN_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setNewShape(s.id)}
                        title={s.label}
                        aria-label={`Ficha ${s.label}`}
                        className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 transition ${
                          newShape === s.id
                            ? 'border-[var(--border-tile)] bg-[var(--bg-tile)] shadow-[0_2px_0_var(--shadow-tile)]'
                            : 'border-transparent bg-[var(--bg-tile)]/45 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <PlayerToken color={newColor} shape={s.id} size="sm" />
                      </button>
                    ))}
                  </div>

                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                    <input
                      type="checkbox"
                      checked={saveAsProfile}
                      onChange={(e) => setSaveAsProfile(e.target.checked)}
                      className="h-4 w-4 rounded accent-[var(--accent-primary)]"
                    />
                    Guardar en perfiles
                  </label>
                </div>
              </div>
            </div>

            {/* Lista de orden en la mesa */}
            <div className="space-y-2">
              {roster.map((player, index) => (
                <div
                  key={player.draftId}
                  className="flex items-center justify-between gap-2 rounded-lg border-2 border-[var(--border-tile)] bg-[var(--bg-secondary)]/45 px-3 py-2"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="w-5 text-center text-xs font-extrabold text-[var(--ink-muted)] tabular-nums">
                      {index + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => cycleRosterToken(player.draftId)}
                      title="Pulsa para cambiar la silueta de la ficha"
                      aria-label={`Cambiar ficha de ${player.name}`}
                      className="rounded-md p-0.5 transition hover:scale-105"
                    >
                      <PlayerToken
                        color={player.color}
                        shape={player.tokenShape}
                        size="sm"
                      />
                    </button>
                    <input
                      type="text"
                      value={player.name}
                      onChange={(e) =>
                        setRoster((prev) =>
                          prev.map((item) =>
                            item.draftId === player.draftId ? { ...item, name: e.target.value } : item,
                          ),
                        )
                      }
                      aria-label={`Nombre del jugador ${index + 1}`}
                      className="min-w-0 flex-1 bg-transparent text-sm font-bold text-[var(--ink)] outline-none"
                    />
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveRosterPlayer(index, -1)}
                      aria-label="Subir posición"
                      className="rounded-lg p-2 text-[var(--ink-muted)] hover:bg-[var(--bg-tile)] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </button>
                    <button
                      type="button"
                      disabled={index === roster.length - 1}
                      onClick={() => moveRosterPlayer(index, 1)}
                      aria-label="Bajar posición"
                      className="rounded-lg p-2 text-[var(--ink-muted)] hover:bg-[var(--bg-tile)] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.25} />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRoster((prev) => prev.filter((item) => item.draftId !== player.draftId))
                      }
                      aria-label="Quitar jugador"
                      className="rounded-lg p-2 text-[var(--accent-warm)] hover:bg-[var(--bg-tile)]"
                    >
                      <X className="h-4 w-4" strokeWidth={2.25} />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <p className="mt-3 rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-warm)]/20 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleStart}
              className="tile-btn mt-5 flex min-h-[52px] w-full items-center justify-center gap-2 bg-[var(--accent-primary)] px-5 py-3.5 text-base font-extrabold text-[var(--accent-primary-ink)]"
            >
              <Play className="h-5 w-5 fill-current" strokeWidth={2.25} />
              Comenzar partida
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
