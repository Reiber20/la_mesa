import type { ReactNode } from 'react';
import {
  Dices,
  History,
  LayoutGrid,
  Moon,
  Play,
  Settings,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Match, ThemePreference } from '../../types/models';
import { CandleIcon } from '../common/PlayerToken';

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
    theme === 'system' ? 'Sistema' : theme === 'dark' ? 'Oscuro' : 'Claro';

  return (
    <div className="min-h-screen bg-[var(--bg-table)] text-[var(--ink)] md:flex">
      {/* Textura sutil de pergamino 100% offline */}
      <div className="paper-grain-overlay" aria-hidden="true" />

      {/* Barra lateral izquierda fija en escritorio — madera oscura */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-[#24160E] md:bg-[var(--nav-bg)] md:text-[#FAF5EB]">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <img
            src="/logo.png"
            alt="La Mesa"
            className="h-11 w-11 shrink-0 object-contain"
          />
          <div className="min-w-0">
            <h1 className="font-display truncate text-xl font-bold tracking-tight text-[#FAF5EB]">
              La Mesa
            </h1>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 p-3" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${
                  active
                    ? 'bg-[var(--nav-active)] text-[var(--nav-active-ink)] shadow-[0_2px_0_rgba(0,0,0,0.35)]'
                    : 'text-[var(--nav-muted)] hover:bg-white/10 hover:text-[#FAF5EB]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
                  {item.label}
                </span>
                {item.id === 'match' && activeMatch && (
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      active ? 'bg-[#2A211B]' : 'bg-[var(--nav-active)]'
                    }`}
                    title="Partida en curso"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          <button
            type="button"
            onClick={onCycleTheme}
            className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-[var(--nav-muted)] transition hover:bg-white/10 hover:text-[#FAF5EB]"
          >
            <span className="flex items-center gap-2">
              {isDark ? (
                <Moon className="h-4 w-4 text-[var(--nav-active)]" strokeWidth={2.1} />
              ) : (
                <Sun className="h-4 w-4 text-[var(--nav-active)]" strokeWidth={2.1} />
              )}
              Tema: {themeLabel}
            </span>
          </button>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex min-h-screen flex-1 flex-col min-w-0">
        {/* Cabecera móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[#24160E] bg-[var(--nav-bg)] px-3.5 py-2 text-[#FAF5EB] md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="La Mesa"
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <span className="font-display block truncate text-base font-bold text-[#FAF5EB]">
                {activeMatch && activeTab === 'match' ? activeMatch.title : 'La Mesa'}
              </span>
              {activeMatch && (
                <span className="block truncate text-[11px] font-bold text-[var(--nav-active)]">
                  En juego · {activeMatch.players.length} jug.
                </span>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSound}
              aria-label="Sonido de madera"
              title="Sonido de madera"
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                soundEnabled
                  ? 'border-[var(--nav-active)]/70 bg-white/12 text-[var(--nav-active)]'
                  : 'border-white/15 bg-white/5 text-[var(--nav-muted)]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4.5 w-4.5" strokeWidth={2.1} />
              ) : (
                <VolumeX className="h-4.5 w-4.5" strokeWidth={2.1} />
              )}
            </button>
            <button
              type="button"
              onClick={onToggleWakeLock}
              aria-label="Mantener encendida"
              title="Mantener encendida"
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                keepScreenAwake
                  ? 'border-[var(--nav-active)] bg-[var(--nav-active)] text-[var(--nav-active-ink)]'
                  : 'border-white/15 bg-white/5 text-[var(--nav-muted)]'
              }`}
            >
              <CandleIcon className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={`Tema: ${themeLabel}`}
              title={`Tema: ${themeLabel}`}
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[var(--nav-muted)] hover:text-[#FAF5EB]"
            >
              {isDark ? (
                <Moon className="h-4.5 w-4.5" strokeWidth={2.1} />
              ) : (
                <Sun className="h-4.5 w-4.5" strokeWidth={2.1} />
              )}
            </button>
          </div>
        </header>

        {/* Cabecera discreta de controles rápidos en escritorio */}
        <div className="hidden border-b border-[var(--border-tile)] bg-[var(--bg-tile)]/80 px-6 py-2.5 md:flex md:items-center md:justify-between">
          <div className="text-xs font-semibold text-[var(--ink-muted)]">
            {activeMatch ? (
              <span>
                Partida en curso:{' '}
                <strong className="font-display text-sm text-[var(--ink)]">
                  {activeMatch.title}
                </strong>
              </span>
            ) : (
              <span className="font-display text-sm text-[var(--ink)]">La Mesa</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSound}
              role="switch"
              aria-checked={soundEnabled}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                soundEnabled
                  ? 'border-[var(--border-strong)] bg-[var(--bg-secondary)] text-[var(--ink)]'
                  : 'border-[var(--border-tile)] bg-transparent text-[var(--ink-muted)]'
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-3.5 w-3.5 text-[var(--accent-forest)] dark:text-[var(--accent-gold)]" strokeWidth={2.2} />
              ) : (
                <VolumeX className="h-3.5 w-3.5" strokeWidth={2.2} />
              )}
              <span>Sonido de madera</span>
              <span className="rounded px-1 text-[10px] font-extrabold uppercase opacity-75">
                {soundEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleWakeLock}
              role="switch"
              aria-checked={keepScreenAwake}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                keepScreenAwake
                  ? 'border-[#8A5F16] bg-[var(--accent-gold)]/25 text-[var(--ink)]'
                  : 'border-[var(--border-tile)] bg-transparent text-[var(--ink-muted)]'
              }`}
            >
              <CandleIcon className="h-3.5 w-3.5" />
              <span>Mantener encendida</span>
              <span className="rounded px-1 text-[10px] font-extrabold uppercase opacity-75">
                {keepScreenAwake ? (wakeLockActive ? 'On' : 'Espera') : 'Off'}
              </span>
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pt-4 pb-24 sm:px-6 md:py-6 md:pb-8">
          {bannerSlot && <div className="mb-4">{bannerSlot}</div>}
          {children}
        </main>
      </div>

      {/* Navegación inferior fija en móvil — madera oscura */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[#24160E] bg-[var(--nav-bg)] px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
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
                    ? 'bg-[var(--nav-active)] text-[var(--nav-active-ink)] shadow-[0_2px_0_rgba(0,0,0,0.35)]'
                    : 'text-[var(--nav-muted)] hover:text-[#FAF5EB]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
                <span>{item.label}</span>
                {item.id === 'match' && activeMatch && (
                  <span
                    className={`absolute top-1.5 right-2 h-2 w-2 rounded-full ${
                      active ? 'bg-[#2A211B]' : 'bg-[var(--nav-active)]'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
