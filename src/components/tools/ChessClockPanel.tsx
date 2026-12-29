import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Crown,
  FlipVertical2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import { hapticDice, hapticScore } from '../../lib/haptics';
import { playTimerFinishedSound, playWoodTap } from '../../lib/sound';

type ChessCategory = 'Bala' | 'Blitz' | 'Rápida' | 'Clásica';

interface ChessPreset {
  id: string;
  label: string;
  category: ChessCategory;
  minutes: number;
  incrementSec: number;
  badge?: string;
}

const CHESS_PRESETS: ChessPreset[] = [
  { id: '1+0', label: '1+0', category: 'Bala', minutes: 1, incrementSec: 0 },
  { id: '1+1', label: '1+1', category: 'Bala', minutes: 1, incrementSec: 1 },
  { id: '2+1', label: '2+1', category: 'Bala', minutes: 2, incrementSec: 1 },
  { id: '3+0', label: '3+0', category: 'Blitz', minutes: 3, incrementSec: 0 },
  { id: '3+2', label: '3+2', category: 'Blitz', minutes: 3, incrementSec: 2, badge: 'FIDE' },
  { id: '5+0', label: '5+0', category: 'Blitz', minutes: 5, incrementSec: 0 },
  { id: '5+3', label: '5+3', category: 'Blitz', minutes: 5, incrementSec: 3 },
  { id: '10+0', label: '10+0', category: 'Rápida', minutes: 10, incrementSec: 0 },
  { id: '10+5', label: '10+5', category: 'Rápida', minutes: 10, incrementSec: 5 },
  { id: '15+10', label: '15+10', category: 'Rápida', minutes: 15, incrementSec: 10, badge: 'FIDE' },
  { id: '30+0', label: '30+0', category: 'Clásica', minutes: 30, incrementSec: 0 },
  { id: '30+30', label: '30+30', category: 'Clásica', minutes: 30, incrementSec: 30 },
  { id: '90+30', label: '90+30', category: 'Clásica', minutes: 90, incrementSec: 30 },
];

const QUICK_INCREMENTS = [0, 1, 2, 3, 5, 10, 15, 30] as const;

interface SideConfig {
  baseMs: number;
  incrementMs: number;
}

interface ChessClockPanelProps {
  soundEnabled: boolean;
}

function formatChessTime(ms: number): string {
  const clamped = Math.max(0, ms);
  if (clamped < 10_000) {
    const totalTenths = Math.ceil(clamped / 100);
    const secs = Math.floor(totalTenths / 10);
    const tenths = totalTenths % 10;
    return `00:${secs.toString().padStart(2, '0')}.${tenths}`;
  }

  const totalSecs = Math.ceil(clamped / 1000);
  const hrs = Math.floor(totalSecs / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function ChessClockPanel({ soundEnabled }: ChessClockPanelProps) {
  const [selectedModeId, setSelectedModeId] = useState<string>('5+3');
  const [showCustomForm, setShowCustomForm] = useState<boolean>(false);

  // Configuración personalizable
  const [customMinutes, setCustomMinutes] = useState<number>(5);
  const [customSeconds, setCustomSeconds] = useState<number>(0);
  const [customIncrement, setCustomIncrement] = useState<number>(3);
  const [asymmetric, setAsymmetric] = useState<boolean>(false);
  const [blackMinutes, setBlackMinutes] = useState<number>(3);
  const [blackSeconds, setBlackSeconds] = useState<number>(0);
  const [blackIncrement, setBlackIncrement] = useState<number>(2);

  // Configuración activa aplicada al reloj
  const [whiteCfg, setWhiteCfg] = useState<SideConfig>({ baseMs: 5 * 60_000, incrementMs: 3_000 });
  const [blackCfg, setBlackCfg] = useState<SideConfig>({ baseMs: 5 * 60_000, incrementMs: 3_000 });

  // Estado del reloj en vivo
  const [whiteMs, setWhiteMs] = useState<number>(5 * 60_000);
  const [blackMs, setBlackMs] = useState<number>(5 * 60_000);
  const [whiteMoves, setWhiteMoves] = useState<number>(0);
  const [blackMoves, setBlackMoves] = useState<number>(0);
  const [activeTurn, setActiveTurn] = useState<'white' | 'black' | null>(null);
  const [status, setStatus] = useState<'idle' | 'running' | 'paused' | 'flagged'>('idle');
  const [flaggedSide, setFlaggedSide] = useState<'white' | 'black' | null>(null);

  // Opciones ergonómicas en mesa
  const [swapSides, setSwapSides] = useState<boolean>(false);
  const [flipTopPad, setFlipTopPad] = useState<boolean>(false);
  const [fullscreen, setFullscreen] = useState<boolean>(false);

  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (status !== 'running' || !activeTurn) {
      lastTickRef.current = null;
      return;
    }

    lastTickRef.current = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.max(0, now - (lastTickRef.current ?? now));
      lastTickRef.current = now;

      if (activeTurn === 'white') {
        setWhiteMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0) {
            setStatus('flagged');
            setFlaggedSide('white');
            setActiveTurn(null);
            hapticDice();
            playTimerFinishedSound(soundEnabled);
          }
          return next;
        });
      } else {
        setBlackMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0) {
            setStatus('flagged');
            setFlaggedSide('black');
            setActiveTurn(null);
            hapticDice();
            playTimerFinishedSound(soundEnabled);
          }
          return next;
        });
      }
    }, 50);

    return () => window.clearInterval(intervalId);
  }, [status, activeTurn, soundEnabled]);

  const resetWithConfigs = (w: SideConfig, b: SideConfig) => {
    setStatus('idle');
    setActiveTurn(null);
    setFlaggedSide(null);
    setWhiteCfg(w);
    setBlackCfg(b);
    setWhiteMs(w.baseMs);
    setBlackMs(b.baseMs);
    setWhiteMoves(0);
    setBlackMoves(0);
  };

  const handleSelectPreset = (preset: ChessPreset) => {
    setSelectedModeId(preset.id);
    setShowCustomForm(false);
    const cfg: SideConfig = {
      baseMs: preset.minutes * 60_000,
      incrementMs: preset.incrementSec * 1_000,
    };
    resetWithConfigs(cfg, cfg);
  };

  const handleApplyCustom = () => {
    const wTotalSec = Math.max(5, customMinutes * 60 + customSeconds);
    const wCfg: SideConfig = {
      baseMs: wTotalSec * 1_000,
      incrementMs: Math.max(0, customIncrement) * 1_000,
    };
    const bTotalSec = asymmetric
      ? Math.max(5, blackMinutes * 60 + blackSeconds)
      : wTotalSec;
    const bCfg: SideConfig = asymmetric
      ? {
          baseMs: bTotalSec * 1_000,
          incrementMs: Math.max(0, blackIncrement) * 1_000,
        }
      : wCfg;

    setSelectedModeId('custom');
    resetWithConfigs(wCfg, bCfg);
    setShowCustomForm(false);
    playWoodTap(soundEnabled, 1.15);
  };

  const handlePadPress = (side: 'white' | 'black') => {
    if (status === 'flagged') return;

    if (status === 'idle') {
      // En un reloj físico, Negras pulsa para iniciar el reloj de Blancas;
      // si pulsan Blancas primero también arranca directamente el turno contrario.
      hapticScore();
      playWoodTap(soundEnabled, 1.05);
      setActiveTurn(side === 'black' ? 'white' : 'black');
      setStatus('running');
      return;
    }

    if (status === 'paused') {
      // Si estaba en pausa, reanuda el turno activo (o pasa al lado contrario si pulsó el activo)
      hapticScore();
      playWoodTap(soundEnabled, 1.05);
      setActiveTurn((prev) => prev ?? (side === 'black' ? 'white' : 'black'));
      setStatus('running');
      return;
    }

    // En marcha: solo el jugador cuyo reloj corre puede pulsar su reloj para terminar su turno
    if (activeTurn !== side) return;

    hapticScore();
    if (side === 'white') {
      playWoodTap(soundEnabled, 1.1);
      setWhiteMs((prev) => prev + whiteCfg.incrementMs);
      setWhiteMoves((m) => m + 1);
      setActiveTurn('black');
    } else {
      playWoodTap(soundEnabled, 0.92);
      setBlackMs((prev) => prev + blackCfg.incrementMs);
      setBlackMoves((m) => m + 1);
      setActiveTurn('white');
    }
  };

  const handleStartWhite = () => {
    hapticScore();
    playWoodTap(soundEnabled, 1.05);
    setActiveTurn('white');
    setStatus('running');
  };

  const togglePause = () => {
    if (status === 'running') {
      setStatus('paused');
    } else if (status === 'paused') {
      setStatus('running');
    } else if (status === 'idle') {
      handleStartWhite();
    }
  };

  const handleReset = () => {
    playWoodTap(soundEnabled, 0.85);
    resetWithConfigs(whiteCfg, blackCfg);
  };

  const firstSide: 'white' | 'black' = swapSides ? 'black' : 'white';
  const secondSide: 'white' | 'black' = swapSides ? 'white' : 'black';

  const renderClockPad = (side: 'white' | 'black', isTopOrFirst: boolean) => {
    const isWhite = side === 'white';
    const ms = isWhite ? whiteMs : blackMs;
    const moves = isWhite ? whiteMoves : blackMoves;
    const incSec = Math.round((isWhite ? whiteCfg.incrementMs : blackCfg.incrementMs) / 1000);
    const isActive = status === 'running' && activeTurn === side;
    const isFlagged = flaggedSide === side;
    const isLow = ms < 20_000 && ms > 0;
    const rotated = flipTopPad && isTopOrFirst;

    const surfaceClasses = isFlagged
      ? 'bg-[var(--accent-warm)] text-[var(--accent-warm-ink)]'
      : isWhite
        ? isActive
          ? 'bg-[#FFFDF9] text-[#24211E] ring-4 ring-[var(--accent-primary)]/40'
          : 'bg-[#EAE2D3] text-[#24211E] dark:bg-[#F4EFE6] dark:text-[#24211E]'
        : isActive
          ? 'bg-[#24211E] text-[#FFFDF9] ring-4 ring-[var(--accent-ochre)]/50'
          : 'bg-[#313842] text-[#F3EDE2]';

    return (
      <button
        key={side}
        type="button"
        onClick={() => handlePadPress(side)}
        disabled={status === 'running' && activeTurn !== side}
        className={`tile-btn relative flex flex-col items-center justify-between p-5 text-center transition ${
          fullscreen ? 'min-h-[34vh] flex-1' : 'min-h-[168px]'
        } ${surfaceClasses} ${rotated ? 'rotate-180' : ''}`}
      >
        <div className="flex w-full items-center justify-between gap-2 text-xs font-extrabold uppercase tracking-wider">
          <span className="inline-flex items-center gap-1.5">
            <span
              className={`h-3 w-3 rounded-sm border border-[#24211E] ${
                isWhite ? 'bg-[#FFFDF9]' : 'bg-[#1B1F23]'
              }`}
            />
            {isWhite ? 'Blancas' : 'Negras'}
          </span>
          <span className="tabular-nums opacity-80">
            Jugadas: {moves} {incSec > 0 ? `· +${incSec}s` : ''}
          </span>
        </div>

        <div
          className={`my-3 text-5xl font-extrabold tracking-tight tabular-nums sm:text-6xl ${
            isLow && !isFlagged ? 'text-[#D95D39]' : ''
          }`}
        >
          {formatChessTime(ms)}
        </div>

        <div className="text-xs font-bold opacity-80">
          {isFlagged
            ? '¡Tiempo agotado!'
            : isActive
              ? 'Tu turno — Pulsa al mover'
              : status === 'idle'
                ? side === 'black'
                  ? 'Pulsa para iniciar Blancas'
                  : 'En espera'
                : status === 'paused'
                  ? 'En pausa'
                  : 'Esperando al rival'}
        </div>
      </button>
    );
  };

  const activeModeLabel =
    selectedModeId === 'custom'
      ? `Personalizado (${Math.round(whiteCfg.baseMs / 60_000)}m+${Math.round(whiteCfg.incrementMs / 1000)}s${
          asymmetric
            ? ` / ${Math.round(blackCfg.baseMs / 60_000)}m+${Math.round(blackCfg.incrementMs / 1000)}s`
            : ''
        })`
      : CHESS_PRESETS.find((p) => p.id === selectedModeId)?.label ?? selectedModeId;

  const clockBody = (
    <div className="space-y-4">
      {/* Cabecera y controles rápidos */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]">
            <Crown className="h-4.5 w-4.5" strokeWidth={2.25} />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[var(--ink)]">
              Reloj de ajedrez
            </h3>
            <p className="text-xs font-bold text-[var(--ink-muted)] tabular-nums">
              Control activo: <strong className="text-[var(--ink)]">{activeModeLabel}</strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFlipTopPad((v) => !v)}
            title="Girar reloj superior 180° para jugar cara a cara"
            aria-label="Modo cara a cara (girar reloj superior)"
            className={`tile-btn-sm inline-flex min-h-10 items-center gap-1 px-2.5 py-1.5 text-xs font-bold ${
              flipTopPad
                ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
            }`}
          >
            <FlipVertical2 className="h-3.5 w-3.5" strokeWidth={2.25} />
            180°
          </button>

          <button
            type="button"
            onClick={() => setSwapSides((v) => !v)}
            title="Invertir posición de Blancas y Negras"
            aria-label="Invertir lados"
            className="tile-btn-sm inline-flex min-h-10 items-center gap-1 bg-[var(--bg-secondary)] px-2.5 py-1.5 text-xs font-bold text-[var(--ink)]"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" strokeWidth={2.25} />
            Lados
          </button>

          <button
            type="button"
            onClick={() => setShowCustomForm((v) => !v)}
            className={`tile-btn-sm inline-flex min-h-10 items-center gap-1 px-2.5 py-1.5 text-xs font-bold ${
              showCustomForm || selectedModeId === 'custom'
                ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2.25} />
            Personalizar
          </button>

          <button
            type="button"
            onClick={() => setFullscreen((f) => !f)}
            aria-label={fullscreen ? 'Salir de pantalla completa' : 'Ampliar reloj de ajedrez'}
            className="tile-btn-sm flex h-10 w-10 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
          >
            {fullscreen ? (
              <Minimize2 className="h-4 w-4" strokeWidth={2.25} />
            ) : (
              <Maximize2 className="h-4 w-4" strokeWidth={2.25} />
            )}
          </button>
        </div>
      </div>

      {/* Selector de ritmos preconfigurados */}
      {!fullscreen && (
        <div className="space-y-2">
          {(['Bala', 'Blitz', 'Rápida', 'Clásica'] as ChessCategory[]).map((cat) => {
            const items = CHESS_PRESETS.filter((p) => p.category === cat);
            return (
              <div key={cat} className="flex flex-wrap items-center gap-1.5">
                <span className="w-14 shrink-0 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
                  {cat}
                </span>
                {items.map((preset) => {
                  const active = selectedModeId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className={`tile-btn-sm inline-flex min-h-9 items-center gap-1 px-2.5 py-1 text-xs font-extrabold tabular-nums ${
                        active
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                          : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                      }`}
                    >
                      <span>{preset.label}</span>
                      {preset.badge && (
                        <span className="rounded bg-[var(--accent-ochre)] px-1 text-[9px] font-extrabold text-[var(--accent-ochre-ink)]">
                          {preset.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}

      {/* Configurador personalizable con incremento por jugada */}
      {showCustomForm && !fullscreen && (
        <div className="tile-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-display text-sm font-bold text-[var(--ink)]">
              Configuración personalizada
            </h4>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
              <input
                type="checkbox"
                checked={asymmetric}
                onChange={(e) => setAsymmetric(e.target.checked)}
                className="h-4 w-4 rounded accent-[var(--accent-primary)]"
              />
              Tiempos distintos (hándicap)
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase text-[var(--ink-muted)]">
                {asymmetric ? 'Minutos Blancas' : 'Minutos'}
              </label>
              <input
                type="number"
                min={0}
                max={180}
                value={customMinutes}
                onChange={(e) => setCustomMinutes(Math.max(0, Math.min(180, Number(e.target.value) || 0)))}
                className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-sm font-extrabold tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase text-[var(--ink-muted)]">
                {asymmetric ? 'Segundos Blancas' : 'Segundos'}
              </label>
              <input
                type="number"
                min={0}
                max={59}
                value={customSeconds}
                onChange={(e) => setCustomSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-sm font-extrabold tabular-nums"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-extrabold uppercase text-[var(--ink-muted)]">
                {asymmetric ? 'Incremento Blancas (s)' : 'Incremento / jugada (s)'}
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={customIncrement}
                onChange={(e) => setCustomIncrement(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
                className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-sm font-extrabold tabular-nums"
              />
            </div>
          </div>

          {!asymmetric && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[var(--ink-muted)]">Incremento rápido:</span>
              {QUICK_INCREMENTS.map((inc) => (
                <button
                  key={inc}
                  type="button"
                  onClick={() => setCustomIncrement(inc)}
                  className={`tile-btn-sm px-2.5 py-1 text-[11px] font-extrabold tabular-nums ${
                    customIncrement === inc
                      ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                      : 'bg-[var(--bg-tile)] text-[var(--ink)]'
                  }`}
                >
                  +{inc}s
                </button>
              ))}
            </div>
          )}

          {asymmetric && (
            <div className="grid gap-3 border-t border-dashed border-[var(--border-tile)]/40 pt-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[var(--ink-muted)]">
                  Minutos Negras
                </label>
                <input
                  type="number"
                  min={0}
                  max={180}
                  value={blackMinutes}
                  onChange={(e) => setBlackMinutes(Math.max(0, Math.min(180, Number(e.target.value) || 0)))}
                  className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-sm font-extrabold tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[var(--ink-muted)]">
                  Segundos Negras
                </label>
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={blackSeconds}
                  onChange={(e) => setBlackSeconds(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                  className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-sm font-extrabold tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-extrabold uppercase text-[var(--ink-muted)]">
                  Incremento Negras (s)
                </label>
                <input
                  type="number"
                  min={0}
                  max={120}
                  value={blackIncrement}
                  onChange={(e) => setBlackIncrement(Math.max(0, Math.min(120, Number(e.target.value) || 0)))}
                  className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-sm font-extrabold tabular-nums"
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCustomForm(false)}
              className="tile-btn-sm bg-[var(--bg-tile)] px-3.5 py-2 text-xs font-bold text-[var(--ink)]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleApplyCustom}
              className="tile-btn-sm bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
            >
              Aplicar reloj personalizado
            </button>
          </div>
        </div>
      )}

      {/* Aviso de bandera caída */}
      {status === 'flagged' && flaggedSide && (
        <div className="tile-panel bg-[var(--accent-ochre)]/30 px-4 py-2.5 text-center text-sm font-extrabold text-[var(--ink)]">
          ¡Bandera caída! Ganan {flaggedSide === 'white' ? 'Negras' : 'Blancas'} por tiempo.
        </div>
      )}

      {/* Relojes Blancas / Negras */}
      <div
        className={`grid gap-3 ${
          fullscreen ? 'flex-1 grid-cols-1 md:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'
        }`}
      >
        {renderClockPad(firstSide, true)}
        {renderClockPad(secondSide, false)}
      </div>

      {/* Barra inferior de control */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={togglePause}
          disabled={status === 'flagged'}
          className={`tile-btn flex min-h-12 items-center justify-center gap-2 text-sm font-extrabold ${
            status === 'running'
              ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
              : 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
          }`}
        >
          {status === 'running' ? (
            <>
              <Pause className="h-4 w-4" strokeWidth={2.25} />
              Pausar reloj
            </>
          ) : status === 'paused' ? (
            <>
              <Play className="h-4 w-4" strokeWidth={2.25} />
              Reanudar
            </>
          ) : (
            <>
              <Play className="h-4 w-4" strokeWidth={2.25} />
              Iniciar Blancas
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="tile-btn flex min-h-12 items-center justify-center gap-2 bg-[var(--bg-secondary)] text-sm font-bold text-[var(--ink)]"
        >
          <RotateCcw className="h-4 w-4" strokeWidth={2.25} />
          Reiniciar
        </button>
      </div>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-table)] p-4">
        <div className="tile-card flex flex-1 flex-col justify-between p-4 sm:p-6">
          {clockBody}
        </div>
      </div>
    );
  }

  return <section className="tile-card p-5">{clockBody}</section>;
}
