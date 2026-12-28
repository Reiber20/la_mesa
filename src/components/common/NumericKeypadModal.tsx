import { useEffect, useState } from 'react';
import { Check, Delete, X } from 'lucide-react';

interface NumericKeypadModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  currentValue: number;
  allowNegative?: boolean;
  defaultMode?: 'set' | 'delta';
  onClose: () => void;
  onConfirm: (resultValue: number, mode: 'set' | 'delta', numericInput: number) => void;
}

export function NumericKeypadModal({
  open,
  title,
  subtitle,
  currentValue,
  allowNegative = true,
  defaultMode = 'delta',
  onClose,
  onConfirm,
}: NumericKeypadModalProps) {
  const [mode, setMode] = useState<'set' | 'delta'>(defaultMode);
  const [raw, setRaw] = useState<string>('');
  const [negative, setNegative] = useState<boolean>(false);

  useEffect(() => {
    if (open) {
      setMode(defaultMode);
      setRaw(defaultMode === 'set' ? String(Math.abs(currentValue)) : '');
      setNegative(defaultMode === 'set' ? currentValue < 0 : false);
    }
  }, [open, defaultMode, currentValue]);

  if (!open) return null;

  const parsedAbs = raw === '' ? 0 : parseInt(raw, 10) || 0;
  const signedInput = negative ? -parsedAbs : parsedAbs;
  const previewResult = mode === 'set' ? signedInput : currentValue + signedInput;

  const appendDigit = (digit: string) => {
    setRaw((prev) => {
      if (prev === '0') return digit;
      if (prev.length >= 6) return prev;
      return prev + digit;
    });
  };

  const handleBackspace = () => {
    setRaw((prev) => prev.slice(0, -1));
  };

  const handleConfirm = () => {
    const finalVal = !allowNegative && previewResult < 0 ? 0 : previewResult;
    onConfirm(finalVal, mode, signedInput);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#24211E]/60 p-0 sm:items-center sm:p-4 dark:bg-[#0E1114]/75"
      onClick={onClose}
    >
      <div
        className="tile-card w-full max-w-sm rounded-b-none p-5 sm:rounded-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--ink)]">{title}</h3>
            {subtitle && (
              <p className="text-xs font-medium text-[var(--ink-muted)]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar teclado"
            className="tile-btn-sm flex h-10 w-10 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        {/* Selector de modo */}
        <div className="tile-panel mb-3 grid grid-cols-2 gap-1.5 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('delta');
              setRaw('');
              setNegative(false);
            }}
            className={`rounded-md py-2 text-xs font-bold transition ${
              mode === 'delta'
                ? 'border-2 border-[var(--border-tile)] bg-[var(--bg-tile)] text-[var(--ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            Sumar / Restar (±)
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('set');
              setRaw(String(Math.abs(currentValue)));
              setNegative(currentValue < 0);
            }}
            className={`rounded-md py-2 text-xs font-bold transition ${
              mode === 'set'
                ? 'border-2 border-[var(--border-tile)] bg-[var(--bg-tile)] text-[var(--ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                : 'text-[var(--ink-muted)]'
            }`}
          >
            Valor exacto (=)
          </button>
        </div>

        {/* Pantalla de cálculo */}
        <div className="tile-panel mb-4 px-4 py-3 text-right">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--ink-muted)]">
            <span className="tabular-nums">Actual: {currentValue}</span>
            <span>
              Resultado:{' '}
              <strong className="font-extrabold text-[var(--ink)] tabular-nums">
                {!allowNegative && previewResult < 0 ? 0 : previewResult}
              </strong>
            </span>
          </div>
          <div className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--ink)] tabular-nums">
            {mode === 'delta' ? (negative ? '−' : '+') : negative ? '−' : ''}
            {raw === '' ? '0' : raw}
          </div>
        </div>

        {/* Teclado numérico */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => appendDigit(digit)}
              className="tile-btn flex h-13 items-center justify-center bg-[var(--bg-secondary)] text-xl font-extrabold text-[var(--ink)] tabular-nums"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={!allowNegative && mode === 'set'}
            onClick={() => setNegative((prev) => !prev)}
            className="tile-btn flex h-13 items-center justify-center bg-[var(--accent-ochre)] text-lg font-extrabold text-[var(--accent-ochre-ink)]"
            aria-label="Cambiar signo"
          >
            +/−
          </button>

          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="tile-btn flex h-13 items-center justify-center bg-[var(--bg-secondary)] text-xl font-extrabold text-[var(--ink)] tabular-nums"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Borrar dígito"
            className="tile-btn flex h-13 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
          >
            <Delete className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setRaw('');
              setNegative(false);
            }}
            className="tile-btn h-12 bg-[var(--bg-tile)] text-sm font-bold text-[var(--ink)]"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="tile-btn flex h-12 items-center justify-center gap-2 bg-[var(--accent-primary)] text-sm font-extrabold text-[var(--accent-primary-ink)]"
          >
            <Check className="h-4 w-4" strokeWidth={2.25} />
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );
}
