import { useEffect, useState } from 'react';
import { Calculator, Check, RotateCcw, Sparkles, X } from 'lucide-react';

interface Flip7RoundModalProps {
  open: boolean;
  playerName: string;
  roundNumber: number;
  initialTotal: number;
  onClose: () => void;
  onApply: (roundTotal: number) => void;
}

const MODIFIER_CHIPS = [-10, -8, -6, -4, -2, 2, 4, 6, 8, 10] as const;

export function Flip7RoundModal({
  open,
  playerName,
  roundNumber,
  initialTotal,
  onClose,
  onApply,
}: Flip7RoundModalProps) {
  const [numbersSum, setNumbersSum] = useState<number>(0);
  const [scaleMode, setScaleMode] = useState<'none' | 'half' | 'double'>('none');
  const [flatModifiers, setFlatModifiers] = useState<number>(0);
  const [hasFlip7Bonus, setHasFlip7Bonus] = useState<boolean>(false);
  const [brutalPenalty, setBrutalPenalty] = useState<boolean>(false);
  const [busted, setBusted] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setNumbersSum(Math.max(0, initialTotal));
      setScaleMode('none');
      setFlatModifiers(0);
      setHasFlip7Bonus(false);
      setBrutalPenalty(false);
      setBusted(false);
    }
  }, [open, initialTotal]);

  if (!open) return null;

  const afterScale =
    scaleMode === 'half'
      ? Math.floor(numbersSum / 2)
      : scaleMode === 'double'
        ? numbersSum * 2
        : numbersSum;

  const flip7Delta = (hasFlip7Bonus ? 15 : 0) + (brutalPenalty ? -15 : 0);
  const computedTotal = busted ? 0 : afterScale + flatModifiers + flip7Delta;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#24211E]/60 p-0 sm:items-center sm:p-4 dark:bg-[#0E1114]/75"
      onClick={onClose}
    >
      <div
        className="tile-card flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-b-none sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Calculator className="h-4.5 w-4.5 text-[var(--accent-warm)]" strokeWidth={2.25} />
            <div>
              <h3 className="font-display text-base font-bold text-[var(--ink)]">
                {playerName} · Ronda {roundNumber}
              </h3>
              <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                Orden oficial: Números → ÷2/×2 → Modif. (+/−) → Flip 7
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar asistente de ronda"
            className="tile-btn-sm flex h-10 w-10 items-center justify-center bg-[var(--bg-tile)] text-[var(--ink)]"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* 1. Suma de cartas numéricas */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                1. Suma de cartas numéricas (0–13)
              </label>
              <button
                type="button"
                onClick={() => setBusted((b) => !b)}
                className={`tile-btn-sm px-2.5 py-1 text-[11px] font-extrabold ${
                  busted
                    ? 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
                    : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                }`}
              >
                {busted ? 'Eliminado (Bust = 0)' : '¿Bust? (0 pts)'}
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setBusted(false);
                  setNumbersSum((v) => Math.max(0, v - 1));
                }}
                className="tile-btn-sm flex h-11 w-12 items-center justify-center bg-[var(--bg-secondary)] text-lg font-extrabold"
              >
                -
              </button>
              <input
                type="number"
                min={0}
                value={numbersSum}
                onChange={(e) => {
                  setBusted(false);
                  setNumbersSum(Math.max(0, parseInt(e.target.value, 10) || 0));
                }}
                className="tile-input h-11 flex-1 text-center text-xl font-extrabold tabular-nums"
              />
              <button
                type="button"
                onClick={() => {
                  setBusted(false);
                  setNumbersSum((v) => v + 1);
                }}
                className="tile-btn-sm flex h-11 w-12 items-center justify-center bg-[var(--bg-secondary)] text-lg font-extrabold"
              >
                +
              </button>
            </div>
          </div>

          {/* 2. Multiplicador / Divisor */}
          <div>
            <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
              2. Carta ÷2 / ×2 (solo sobre números)
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'none', label: 'Sin cambio' },
                  { id: 'half', label: '÷2 (abajo)' },
                  { id: 'double', label: '×2 (clásico)' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setBusted(false);
                    setScaleMode(opt.id);
                  }}
                  className={`tile-btn-sm min-h-10 px-2 py-2 text-xs font-bold ${
                    scaleMode === opt.id
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                      : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3. Modificadores + / - */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                3. Modificadores (+ / −)
              </span>
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-[var(--ink)] tabular-nums">
                  {flatModifiers > 0 ? `+${flatModifiers}` : flatModifiers}
                </span>
                {flatModifiers !== 0 && (
                  <button
                    type="button"
                    onClick={() => setFlatModifiers(0)}
                    aria-label="Reiniciar modificadores"
                    className="text-[11px] font-bold text-[var(--accent-warm)] hover:underline"
                  >
                    <RotateCcw className="inline h-3 w-3" strokeWidth={2.25} />
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {MODIFIER_CHIPS.map((mod) => (
                <button
                  key={mod}
                  type="button"
                  onClick={() => {
                    setBusted(false);
                    setFlatModifiers((prev) => prev + mod);
                  }}
                  className={`tile-btn-sm min-h-10 text-xs font-extrabold tabular-nums ${
                    mod > 0
                      ? 'bg-[var(--accent-primary)]/20 text-[var(--ink)]'
                      : 'bg-[var(--accent-warm)]/20 text-[var(--ink)]'
                  }`}
                >
                  {mod > 0 ? `+${mod}` : mod}
                </button>
              ))}
            </div>
          </div>

          {/* 4. Bonificación Flip 7 / Modo Brutal */}
          <div>
            <span className="mb-1.5 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
              4. Bonificación Flip 7 / Modo Brutal
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setBusted(false);
                  setHasFlip7Bonus((v) => !v);
                }}
                className={`tile-btn-sm flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold ${
                  hasFlip7Bonus
                    ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                    : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" strokeWidth={2.25} />
                Flip 7 (+15)
              </button>
              <button
                type="button"
                onClick={() => {
                  setBusted(false);
                  setBrutalPenalty((v) => !v);
                }}
                className={`tile-btn-sm flex min-h-11 items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold ${
                  brutalPenalty
                    ? 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
                    : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                }`}
              >
                Ataque Brutal (−15)
              </button>
            </div>
          </div>

          {/* Resumen del cálculo */}
          <div className="tile-panel px-4 py-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[var(--ink-muted)]">
                {busted
                  ? 'Jugador eliminado en la ronda'
                  : `${numbersSum}${
                      scaleMode === 'half'
                        ? ` → ÷2 (${afterScale})`
                        : scaleMode === 'double'
                          ? ` → ×2 (${afterScale})`
                          : ''
                    }${flatModifiers !== 0 ? ` ${flatModifiers > 0 ? `+ ${flatModifiers}` : `− ${Math.abs(flatModifiers)}`}` : ''}${
                      hasFlip7Bonus ? ' + 15' : ''
                    }${brutalPenalty ? ' − 15' : ''}`}
              </span>
              <span className="text-2xl font-extrabold text-[var(--ink)] tabular-nums">
                {computedTotal} pts
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-t-2 border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="tile-btn min-h-12 bg-[var(--bg-tile)] text-sm font-bold text-[var(--ink)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => {
              onApply(computedTotal);
              onClose();
            }}
            className="tile-btn flex min-h-12 items-center justify-center gap-1.5 bg-[var(--accent-primary)] text-sm font-extrabold text-[var(--accent-primary-ink)]"
          >
            <Check className="h-4 w-4" strokeWidth={2.25} />
            Aplicar ({computedTotal})
          </button>
        </div>
      </div>
    </div>
  );
}
