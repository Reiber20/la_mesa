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
  type Match,
  type MatchMode,
  type MatchPlayer,
  type PlayerProfile,
} from '../../types/models';
import type { GameTemplate, WinCondition } from '../../types/templates';

interface MatchSetupProps {
  players: PlayerProfile[];
  customTemplates: GameTemplate[];
  pausedMatches: Match[];
  preselectedTemplateId?: string | null;
  onClearPreselectedTemplate?: () => void;
  onUpsertPlayer: (input: { name: string; color: string }) => Promise<PlayerProfile>;
  onStartMatch: (match: Match) => Promise<void>;
  onResumeMatch: (match: Match) => Promise<void>;
  onDeleteMatch: (id: string) => Promise<void>;
}

interface DraftRosterPlayer {
  draftId: string;
  profileId?: string;
  name: string;
  color: string;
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
      return players.slice(0, 2).map((p) => ({
        draftId: createId('dr'),
        profileId: p.id,
        name: p.name,
        color: p.color,
      }));
    }
    return [
      { draftId: createId('dr'), name: 'Jugador 1', color: PLAYER_COLORS[0].hex },
      { draftId: createId('dr'), name: 'Jugador 2', color: PLAYER_COLORS[1].hex },
    ];
  });

  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(PLAYER_COLORS[2].hex);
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
      const saved = await onUpsertPlayer({ name: cleanName, color: newColor });
      profileId = saved.id;
    }
    setRoster((prev) => [
      ...prev,
      {
        draftId: createId('dr'),
        profileId,
        name: cleanName,
        color: newColor,
      },
    ]);
    setNewName('');
    const nextColorIdx = (roster.length + 3) % PLAYER_COLORS.length;
    setNewColor(PLAYER_COLORS[nextColorIdx].hex);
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
      },
    ]);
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
        <section className="rounded-3xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
          <div className="mb-3 flex items-center gap-2">
            <Clock className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
            <h2 className="text-sm font-bold text-amber-950 dark:text-amber-200">
              Partidas pausadas ({pausedMatches.length})
            </h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {pausedMatches.map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                    {m.title}
                  </p>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {m.players.map((p) => `${p.name} (${p.score})`).join(' · ')}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-400">{formatShortDate(m.updatedAt)}</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onResumeMatch(m)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reanudar
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMatch(m.id)}
                    aria-label="Eliminar partida pausada"
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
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
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Nueva partida
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Elige un contador flexible rápido o una hoja de puntuación dedicada.
          </p>
        </div>

        <div className="inline-grid grid-cols-2 rounded-2xl bg-slate-200/70 p-1 dark:bg-slate-800">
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
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              setupType === 'flexible'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <Flame className="h-4 w-4" />
            Contador flexible
          </button>
          <button
            type="button"
            onClick={() => {
              const tpl = allTemplates.find((t) => t.id === selectedTemplateId) ?? allTemplates[0];
              handleSelectTemplate(tpl);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition sm:text-sm ${
              setupType === 'template'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            Hoja de juego
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Columna izquierda: Configuración de modo / plantilla */}
        <div className="space-y-4 lg:col-span-5">
          {setupType === 'template' ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Selecciona juego o plantilla
              </label>
              <div className="grid max-h-72 gap-2 overflow-y-auto pr-1">
                {allTemplates.map((tpl) => {
                  const selected = tpl.id === activeTemplate?.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`flex items-start justify-between gap-3 rounded-2xl border p-3 text-left transition ${
                        selected
                          ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-500 dark:bg-indigo-950/40'
                          : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: tpl.accentColor }}
                          />
                          <span className="truncate text-sm font-bold text-slate-900 dark:text-white">
                            {tpl.name}
                          </span>
                          {tpl.isCustom && (
                            <span className="rounded-md bg-violet-100 px-1.5 py-0.5 text-[10px] font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                              Propia
                            </span>
                          )}
                        </div>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                          {tpl.description}
                        </p>
                      </div>
                      {selected && <Check className="h-4.5 w-4.5 shrink-0 text-indigo-600 dark:text-indigo-400" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Nombre de la partida (opcional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Catan, Uno, Carcassonne..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:focus:bg-slate-900"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Modo de marcador
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFlexMode('free')}
                    className={`rounded-2xl border p-3 text-left transition ${
                      flexMode === 'free'
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-white">
                      Marcador libre
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Suma y resta en tiempo real
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setFlexMode('rounds')}
                    className={`rounded-2xl border p-3 text-left transition ${
                      flexMode === 'rounds'
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <span className="block text-sm font-bold text-slate-900 dark:text-white">
                      Por rondas
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      Tabla ronda a ronda
                    </span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Puntuación inicial
                  </label>
                  <input
                    type="number"
                    value={initialScore}
                    onChange={(e) => setInitialScore(parseInt(e.target.value, 10) || 0)}
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="mt-1.5 flex gap-1.5">
                    {[0, 20, 50].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setInitialScore(preset)}
                        className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Meta de puntos (opc.)
                  </label>
                  <input
                    type="number"
                    value={targetScoreText}
                    onChange={(e) => setTargetScoreText(e.target.value)}
                    placeholder="Ej. 100"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Regla de victoria
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setWinCondition('highest')}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      winCondition === 'highest'
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Mayor puntuación
                  </button>
                  <button
                    type="button"
                    onClick={() => setWinCondition('lowest')}
                    className={`flex items-center justify-center gap-1.5 rounded-2xl border px-3 py-2.5 text-xs font-bold transition ${
                      winCondition === 'lowest'
                        ? 'border-sky-500 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300'
                        : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                    }`}
                  >
                    <Crown className="h-3.5 w-3.5" />
                    Menor puntuación
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTemplate && (
            <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Reglas de la plantilla
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {activeTemplate.minPlayers}–{activeTemplate.maxPlayers} jug.
                </span>
              </div>
              <div className="mt-2 flex flex-wrap gap-2 text-xs">
                <span className="rounded-xl bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300">
                  {activeTemplate.mode === 'rounds' ? 'Por rondas' : `${activeTemplate.categories.length} categorías`}
                </span>
                <span className="rounded-xl bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  {activeTemplate.winCondition === 'lowest' ? 'Gana menor puntuación' : 'Gana mayor puntuación'}
                </span>
                {activeTemplate.targetScore && (
                  <span className="rounded-xl bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 dark:bg-amber-950/50 dark:text-amber-300">
                    Meta: {activeTemplate.targetScore} pts
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Columna derecha: Selección de jugadores */}
        <div className="space-y-4 lg:col-span-7">
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  Jugadores en la mesa ({roster.length}/{maxPlayers})
                </h3>
              </div>
              <button
                type="button"
                onClick={handleAddQuickGuest}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Invitado rápido
              </button>
            </div>

            {/* Perfiles reutilizables */}
            {players.length > 0 && (
              <div className="mb-4">
                <p className="mb-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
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
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          selected
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span
                          className="h-3 w-3 rounded-full"
                          style={{ backgroundColor: profile.color }}
                        />
                        {profile.name}
                        {selected && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Añadir nuevo jugador */}
            <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/40">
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
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleAddInlinePlayer}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  <UserPlus className="h-4 w-4" />
                  Añadir
                </button>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {PLAYER_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setNewColor(c.hex)}
                      title={c.name}
                      aria-label={`Color ${c.name}`}
                      className={`h-6 w-6 rounded-full transition ${
                        newColor === c.hex
                          ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                          : 'opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>

                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={saveAsProfile}
                    onChange={(e) => setSaveAsProfile(e.target.checked)}
                    className="h-4 w-4 rounded accent-indigo-600"
                  />
                  Guardar en perfiles
                </label>
              </div>
            </div>

            {/* Lista de orden en la mesa */}
            <div className="space-y-2">
              {roster.map((player, index) => (
                <div
                  key={player.draftId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950/30"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 text-center text-xs font-bold text-slate-400 tabular-nums">
                      {index + 1}
                    </span>
                    <span
                      className="h-4 w-4 shrink-0 rounded-full"
                      style={{ backgroundColor: player.color }}
                    />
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
                      className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none dark:text-white"
                    />
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => moveRosterPlayer(index, -1)}
                      aria-label="Subir posición"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === roster.length - 1}
                      onClick={() => moveRosterPlayer(index, 1)}
                      aria-label="Bajar posición"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setRoster((prev) => prev.filter((item) => item.draftId !== player.draftId))
                      }
                      aria-label="Quitar jugador"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleStart}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-base font-extrabold text-white shadow-lg shadow-indigo-600/25 transition active:scale-99 hover:bg-indigo-700"
            >
              <Play className="h-5 w-5 fill-current" />
              Comenzar partida
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
