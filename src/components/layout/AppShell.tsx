import type { ReactNode } from 'react';
import {
  Dices,
  History,
  LayoutGrid,
  Lightbulb,
  Moon,
  Play,
  Settings,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Match, ThemePreference } from '../../types/models';

export type NavTab = 'match' | 'templates' | 'tools' | 'history' | 'settings';

interface AppShellProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  activeMatch: Match | null;
  theme: ThemePreference;
  isDark: boolean;
  wakeLockActive: boolean;
  keepScreenAwake: boolean;
  soundEnabled: boolean;
  onCycleTheme: () => void;
  onToggleWakeLock: () => void;
  onToggleSound: () => void;
  bannerSlot?: ReactNode;
  children: ReactNode;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof Trophy }[] = [
  { id: 'match', label: 'Partida', icon: Play },
  { id: 'templates', label: 'Juegos', icon: LayoutGrid },
  { id: 'tools', label: 'Mesa', icon: Dices },
  { id: 'history', label: 'Historial', icon: History },
  { id: 'settings', label: 'Ajustes', icon: Settings },
];

export function AppShell({
  activeTab,
  onSelectTab,
  activeMatch,
  theme,
  isDark,
  wakeLockActive,
  keepScreenAwake,
  soundEnabled,
  onCycleTheme,
  onToggleWakeLock,
  onToggleSound,
  bannerSlot,
  children,
}: AppShellProps) {
  const themeLabel =
    theme === 'system' ? 'Tema: Sistema' : theme === 'dark' ? 'Tema: Oscuro' : 'Tema: Claro';

  return (
    <div className="min-h-screen bg-[var(--bg-table)] text-[var(--ink)] md:flex">
      {/* Textura de cartón/papel troquelado 100% offline */}
      <div className="paper-grain-overlay" aria-hidden="true" />

      {/* Barra lateral izquierda fija en escritorio */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r-2 md:border-[var(--border-tile)] md:bg-[var(--bg-tile)]">
        <div className="flex items-center gap-3 border-b-2 border-dashed border-[var(--border-tile)]/35 px-5 py-4">
          <img
            src="/icon.svg"
            alt="MiContador"
            className="h-10 w-10 rounded-lg border-2 border-[var(--border-tile)] shadow-[0_2px_0_var(--shadow-tile)]"
          />
          <div className="min-w-0">
            <h1 className="font-display text-lg font-bold tracking-tight text-[var(--ink)]">
              MiContador
            </h1>
            <p className="truncate text-[11px] font-semibold text-[var(--ink-muted)]">
              Losetas y marcadores
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-2 p-3" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'tile-btn bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                    : 'rounded-lg border-2 border-transparent text-[var(--ink-muted)] hover:border-[var(--border-tile)]/40 hover:bg-[var(--bg-secondary)] hover:text-[var(--ink)]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" strokeWidth={2.25} />
                  {item.label}
                </span>
                {item.id === 'match' && activeMatch && (
                  <span
                    className="h-2.5 w-2.5 rounded-full border border-[var(--border-tile)] bg-[var(--accent-ochre)]"
                    title="Partida en curso"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t-2 border-dashed border-[var(--border-tile)]/35 p-3">
          <button
            type="button"
            onClick={onToggleWakeLock}
            className={`tile-btn-sm flex w-full items-center justify-between px-3 py-2 text-xs font-bold ${
              keepScreenAwake
                ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
            }`}
          >
            <span className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4" strokeWidth={2.25} />
              Pantalla activa
            </span>
            <span>{keepScreenAwake ? (wakeLockActive ? 'On' : 'Espera') : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className={`tile-btn-sm flex w-full items-center justify-between px-3 py-2 text-xs font-bold ${
              soundEnabled
                ? 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                : 'bg-[var(--bg-table)] text-[var(--ink-muted)]'
            }`}
          >
            <span className="flex items-center gap-2">
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-[var(--accent-primary)]" strokeWidth={2.25} />
              ) : (
                <VolumeX className="h-4 w-4" strokeWidth={2.25} />
              )}
              Sonido madera
            </span>
            <span>{soundEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            className="tile-btn-sm flex w-full items-center justify-between bg-[var(--bg-secondary)] px-3 py-2 text-xs font-bold text-[var(--ink)]"
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Moon className="h-4 w-4" strokeWidth={2.25} />
              ) : (
                <Sun className="h-4 w-4" strokeWidth={2.25} />
              )}
              {themeLabel}
            </span>
          </button>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex min-h-screen flex-1 flex-col min-w-0">
        {/* Cabecera móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b-2 border-[var(--border-tile)] bg-[var(--bg-tile)] px-3.5 py-2 md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/icon.svg"
              alt="MiContador"
              className="h-9 w-9 shrink-0 rounded-lg border-2 border-[var(--border-tile)] shadow-[0_2px_0_var(--shadow-tile)]"
            />
            <div className="min-w-0">
              <span className="font-display block truncate text-sm font-bold text-[var(--ink)]">
                {activeMatch && activeTab === 'match' ? activeMatch.title : 'MiContador'}
              </span>
              {activeMatch ? (
                <span className="block truncate text-[11px] font-bold text-[var(--accent-primary)]">
                  En juego · {activeMatch.players.length} jug.
                </span>
              ) : (
                <span className="block truncate text-[11px] font-medium text-[var(--ink-muted)]">
                  Mesa de puntuaciones
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label={soundEnabled ? 'Silenciar sonido de madera' : 'Activar sonido de madera'}
              title={soundEnabled ? 'Sonido activado' : 'Sonido desactivado'}
              className={`tile-btn-sm flex h-11 w-11 items-center justify-center ${
                soundEnabled
                  ? 'bg-[var(--bg-secondary)] text-[var(--accent-primary)]'
                  : 'bg-[var(--bg-table)] text-[var(--ink-muted)]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4.5 w-4.5" strokeWidth={2.25} />
              ) : (
                <VolumeX className="h-4.5 w-4.5" strokeWidth={2.25} />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleWakeLock}
              aria-label="Mantener pantalla encendida"
              title="Mantener pantalla encendida"
              className={`tile-btn-sm flex h-11 w-11 items-center justify-center ${
                keepScreenAwake
                  ? 'bg-[var(--accent-ochre)] text-[var(--accent-ochre-ink)]'
                  : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
              }`}
            >
              <Lightbulb className="h-4.5 w-4.5" strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="tile-btn-sm flex h-11 w-11 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
            >
              {isDark ? (
                <Moon className="h-4.5 w-4.5" strokeWidth={2.25} />
              ) : (
                <Sun className="h-4.5 w-4.5" strokeWidth={2.25} />
              )}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pt-4 pb-24 sm:px-6 md:py-6 md:pb-8">
          {bannerSlot && <div className="mb-4">{bannerSlot}</div>}
          {children}
        </main>
      </div>

      {/* Navegación inferior fija estilo pestañas troqueladas en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-[var(--border-tile)] bg-[var(--bg-tile)] px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
      >
        <div className="grid grid-cols-5 gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-lg px-1 text-[11px] font-bold transition ${
                  active
                    ? 'border-2 border-[var(--border-tile)] bg-[var(--accent-primary)] text-[var(--accent-primary-ink)] shadow-[0_2px_0_var(--shadow-tile)]'
                    : 'border-2 border-transparent text-[var(--ink-muted)]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={2.25} />
                <span>{item.label}</span>
                {item.id === 'match' && activeMatch && (
                  <span className="absolute top-1.5 right-2 h-2.5 w-2.5 rounded-full border border-[var(--border-tile)] bg-[var(--accent-ochre)]" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
