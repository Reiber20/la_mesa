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
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-t-3xl border border-slate-200 bg-white p-5 shadow-2xl sm:rounded-3xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
            {subtitle && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar teclado"
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Selector de modo */}
        <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => {
              setMode('delta');
              setRaw('');
              setNegative(false);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'delta'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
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
            className={`rounded-lg py-2 text-xs font-semibold transition ${
              mode === 'set'
                ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Valor exacto (=)
          </button>
        </div>

        {/* Pantalla de cálculo */}
        <div className="mb-4 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Actual: {currentValue}</span>
            <span>
              Resultado:{' '}
              <strong className="text-slate-900 dark:text-white tabular-nums">
                {!allowNegative && previewResult < 0 ? 0 : previewResult}
              </strong>
            </span>
          </div>
          <div className="mt-1 text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums dark:text-white">
            {mode === 'delta' ? (negative ? '-' : '+') : negative ? '-' : ''}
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
              className="flex h-13 items-center justify-center rounded-2xl bg-slate-100 text-xl font-bold text-slate-900 transition active:scale-95 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={!allowNegative && mode === 'set'}
            onClick={() => setNegative((prev) => !prev)}
            className="flex h-13 items-center justify-center rounded-2xl bg-amber-50 text-base font-bold text-amber-700 transition active:scale-95 disabled:opacity-40 dark:bg-amber-950/40 dark:text-amber-300"
            aria-label="Cambiar signo"
          >
            <span className="text-lg font-extrabold">+/−</span>
          </button>

          <button
            type="button"
            onClick={() => appendDigit('0')}
            className="flex h-13 items-center justify-center rounded-2xl bg-slate-100 text-xl font-bold text-slate-900 transition active:scale-95 hover:bg-slate-200 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Borrar dígito"
            className="flex h-13 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 transition active:scale-95 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setRaw('');
              setNegative(false);
            }}
            className="h-12 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Limpiar
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-sm font-bold text-white shadow-md shadow-indigo-600/20 transition active:scale-98 hover:bg-indigo-700"
          >
            <Check className="h-4 w-4" />
            Aplicar
          </button>
        </div>
      </div>
    </div>
  );
}
