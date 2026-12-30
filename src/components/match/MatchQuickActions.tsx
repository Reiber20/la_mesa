import { useState } from 'react';
import {
  Check,
  Dices,
  Hourglass,
  PlusCircle,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  PLAYER_COLORS,
  PLAYER_TOKEN_SHAPES,
  type MatchPlayer,
  type PlayerProfile,
  type PlayerTokenShape,
} from '../../types/models';
import { createId } from '../../lib/scoring';
import { PlayerToken } from '../common/PlayerToken';

export type QuickToolAction = 'dice' | 'starter' | 'timer' | 'new_match';

interface TableToolsStripProps {
  onSelectTool: (tool: QuickToolAction) => void;
}

export function TableToolsStrip({ onSelectTool }: TableToolsStripProps) {
  const buttons: { id: QuickToolAction; labelLine1: string; labelLine2: string; icon: typeof Dices }[] = [
    { id: 'dice', labelLine1: 'Lanzar', labelLine2: 'Dado', icon: Dices },
    { id: 'starter', labelLine1: 'Jugador', labelLine2: 'Inicial', icon: Users },
    { id: 'timer', labelLine1: 'Reloj de', labelLine2: 'Arena', icon: Hourglass },
    { id: 'new_match', labelLine1: 'Nueva', labelLine2: 'Partida', icon: PlusCircle },
  ];

  return (
    <div className="grid grid-cols-4 gap-2.5 sm:gap-3">
      {buttons.map((btn) => {
        const Icon = btn.icon;
        return (
          <button
            key={btn.id}
            type="button"
            onClick={() => onSelectTool(btn.id)}
            className="wood-btn-tool flex min-h-[72px] flex-col items-center justify-center gap-1.5 px-1.5 py-2.5 text-center"
          >
            <Icon className="h-5 w-5 text-[#FAF3E6]" strokeWidth={2.1} />
            <span className="text-[11px] leading-tight font-bold text-[#FAF3E6]">
              <span className="block">{btn.labelLine1}</span>
              <span className="block">{btn.labelLine2}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface QuickAddPlayerModalProps {
  open: boolean;
  savedPlayers: PlayerProfile[];
  existingPlayers: MatchPlayer[];
  maxPlayers?: number;
  onClose: () => void;
  onAddPlayer: (input: {
    profileId?: string;
    name: string;
    color: string;
    tokenShape: PlayerTokenShape | string;
  }) => Promise<void>;
}

export function QuickAddPlayerModal({
  open,
  savedPlayers,
  existingPlayers,
  maxPlayers = 12,
  onClose,
  onAddPlayer,
}: QuickAddPlayerModalProps) {
  const idx = existingPlayers.length;
  const [name, setName] = useState('');
  const [color, setColor] = useState(PLAYER_COLORS[idx % PLAYER_COLORS.length].hex);
  const [shape, setShape] = useState<PlayerTokenShape>(
    PLAYER_TOKEN_SHAPES[idx % PLAYER_TOKEN_SHAPES.length].id,
  );
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const availableSaved = savedPlayers.filter(
    (sp) => !existingPlayers.some((ep) => ep.profileId === sp.id),
  );

  const reachedMax = existingPlayers.length >= maxPlayers;

  const handleSubmit = async () => {
    if (reachedMax) {
      setError(`Esta partida ya alcanzó el máximo de ${maxPlayers} jugadores.`);
      return;
    }
    const clean = name.trim() || `Jugador ${existingPlayers.length + 1}`;
    await onAddPlayer({ name: clean, color, tokenShape: shape });
    setName('');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#18120E]/70 p-0 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="tavern-card flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-b-none sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4.5 w-4.5 text-[var(--accent-forest)]" strokeWidth={2.1} />
            <h3 className="font-display text-base font-bold text-[var(--ink)]">
              Añadir jugador a la partida
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar añadir jugador"
            className="parchment-btn flex h-9 w-9 items-center justify-center"
          >
            <X className="h-4.5 w-4.5" strokeWidth={2.1} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {reachedMax ? (
            <p className="rounded-lg border border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/15 px-3 py-2 text-xs font-bold text-[var(--ink)]">
              Ya hay {existingPlayers.length}/{maxPlayers} jugadores en la mesa.
            </p>
          ) : (
            <>
              {availableSaved.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                    Tus fichas guardadas
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {availableSaved.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={async () => {
                          await onAddPlayer({
                            profileId: sp.id,
                            name: sp.name,
                            color: sp.color,
                            tokenShape: sp.tokenShape ?? 'meeple',
                          });
                          onClose();
                        }}
                        className="parchment-btn inline-flex min-h-10 items-center gap-2 px-3 py-1.5 text-xs font-bold"
                      >
                        <PlayerToken color={sp.color} shape={sp.tokenShape} size="xs" />
                        <span className="font-display">{sp.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                    Nuevo jugador
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={`Ej. Jugador ${existingPlayers.length + 1}`}
                    className="tavern-input w-full px-3.5 py-2.5 text-sm font-bold"
                  />
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-bold text-[var(--ink-muted)]">
                    Color de ficha
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {PLAYER_COLORS.map((c) => (
                      <button
                        key={c.hex}
                        type="button"
                        onClick={() => setColor(c.hex)}
                        title={c.name}
                        aria-label={c.name}
                        className={`h-7 w-7 rounded-md border border-[#2B221B]/70 transition ${
                          color === c.hex
                            ? 'scale-110 ring-2 ring-[var(--accent-gold)]'
                            : 'opacity-85 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-[11px] font-bold text-[var(--ink-muted)]">
                    Figura ({PLAYER_TOKEN_SHAPES.find((s) => s.id === shape)?.label})
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                    {PLAYER_TOKEN_SHAPES.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setShape(s.id)}
                        title={s.label}
                        aria-label={s.label}
                        className={`flex h-10 items-center justify-center rounded-lg transition ${
                          shape === s.id
                            ? 'gold-btn'
                            : 'parchment-btn opacity-85 hover:opacity-100'
                        }`}
                      >
                        <PlayerToken color={color} shape={s.id} size="sm" />
                      </button>
                    ))}
                  </div>
                </div>

                {error && (
                  <p className="rounded-lg border border-[var(--accent-crimson)]/40 bg-[var(--accent-crimson)]/15 px-3 py-2 text-xs font-bold text-[var(--ink)]">
                    {error}
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="parchment-btn min-h-11 text-sm font-bold"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={reachedMax}
            onClick={handleSubmit}
            className="forest-btn flex min-h-11 items-center justify-center gap-1.5 text-sm font-extrabold"
          >
            <Check className="h-4 w-4" strokeWidth={2.2} />
            Añadir
          </button>
        </div>
      </div>
    </div>
  );
}

export function buildJoinedMatchPlayer(input: {
  profileId?: string;
  name: string;
  color: string;
  tokenShape: PlayerTokenShape | string;
  initialScore: number;
  roundCount: number;
  mode: 'free' | 'rounds' | 'sheet';
  sheetValues?: Record<string, number | number[]>;
}): MatchPlayer {
  return {
    id: createId('mp'),
    profileId: input.profileId,
    name: input.name,
    color: input.color,
    tokenShape: input.tokenShape,
    score: input.initialScore,
    roundScores: input.mode === 'rounds' ? Array.from({ length: input.roundCount }, () => 0) : [],
    sheetValues: input.sheetValues ?? {},
  };
}
