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
    theme === 'system' ? 'Sistema' : theme === 'dark' ? 'Nocturno' : 'Taberna';

  return (
    <div className="wood-table-bg min-h-screen text-[var(--wood-surface-ink)] md:flex">
      {/* Barra lateral izquierda fija en escritorio — madera oscura con veta (.wood-nav-bg) */}
      <aside className="wood-nav-bg wood-nav-side relative z-20 hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:text-[#F1EAD9]">
        <div className="flex items-center gap-3 border-b border-[var(--nav-border)] px-4 py-4">
          <img
            src="/logo.png"
            alt="La Mesa"
            className="h-10.5 w-10.5 shrink-0 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
          />
          <div className="min-w-0">
            <h1 className="font-display text-xl leading-tight font-bold tracking-tight text-[#F1EAD9]">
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
                className={`wood-nav-tab flex w-full items-center justify-between px-3.5 py-2.5 text-sm font-bold ${
                  active
                    ? 'wood-nav-tab-active'
                    : 'border border-transparent text-[var(--nav-muted)] hover:bg-white/6 hover:text-[#FAF3E6]'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
                  {item.label}
                </span>
                {item.id === 'match' && activeMatch && (
                  <span
                    className="h-2.5 w-2.5 rounded-full bg-[var(--nav-active)] shadow-[0_0_6px_rgba(217,138,40,0.6)]"
                    title="Partida en curso"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-[var(--nav-border)] p-3">
          <button
            type="button"
            onClick={onCycleTheme}
            className="wood-btn flex w-full items-center justify-between px-3 py-2.5 text-xs font-bold"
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

      {/* Contenedor principal sobre la Mesa de tablones medievales */}
      <div className="relative z-10 flex min-h-screen min-w-0 flex-1 flex-col">
        {/* Cabecera móvil directamente sobre la mesa de madera oscura */}
        <header className="flex items-center justify-between gap-2 px-3.5 pt-3.5 pb-1.5 md:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <img
              src="/logo.png"
              alt="La Mesa"
              className="h-11 w-11 shrink-0 object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)]"
            />
            <div className="min-w-0">
              <span className="font-display block truncate text-[22px] leading-none font-bold text-[#F1EAD9]">
                La Mesa
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <button
              type="button"
              onClick={onToggleWakeLock}
              role="switch"
              aria-checked={keepScreenAwake}
              aria-label="Mantener pantalla activa (Vela)"
              className="flex items-center gap-2 text-right"
            >
              <span className="leading-tight">
                <span className="block text-[11px] font-bold text-[#F1EAD9]">Vela</span>
                <span
                  className={`block text-[9.5px] font-semibold ${
                    keepScreenAwake ? 'text-[var(--accent-gold)]' : 'text-[var(--wood-surface-muted)]'
                  }`}
                >
                  {keepScreenAwake ? (wakeLockActive ? 'Activa' : 'Espera') : '(Pantalla activa)'}
                </span>
              </span>
              <span
                className={`wood-btn flex h-9 w-9 shrink-0 items-center justify-center ${
                  keepScreenAwake ? 'ring-1 ring-[var(--accent-gold)]/70' : ''
                }`}
              >
                <CandleIcon
                  className={`h-4.5 w-4.5 ${
                    keepScreenAwake ? 'text-[var(--accent-gold)]' : 'text-[#F5EFE2]/80'
                  }`}
                  lit={keepScreenAwake}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              role="switch"
              aria-checked={soundEnabled}
              aria-label="Sonido de madera"
              className="flex items-center gap-2 text-right"
            >
              <span className="leading-tight">
                <span className="block text-[11px] font-bold text-[#F1EAD9]">Sonido</span>
                <span className="block text-[9.5px] font-semibold text-[var(--wood-surface-muted)]">
                  madera · {soundEnabled ? 'Sí' : 'No'}
                </span>
              </span>
              <span
                className={`wood-btn flex h-9 w-9 shrink-0 items-center justify-center ${
                  soundEnabled ? 'text-[#F5EFE2]' : 'text-[#F5EFE2]/60'
                }`}
              >
                {soundEnabled ? (
                  <Volume2 className="h-4.5 w-4.5 text-[var(--accent-gold)]" strokeWidth={2.1} />
                ) : (
                  <VolumeX className="h-4.5 w-4.5" strokeWidth={2.1} />
                )}
              </span>
            </button>
          </div>
        </header>

        {/* Cabecera escritorio directamente sobre la mesa de madera oscura */}
        <div className="hidden border-b border-white/8 px-6 py-3 md:flex md:items-center md:justify-between">
          <div className="text-xs font-semibold text-[var(--wood-surface-muted)]">
            {activeMatch ? (
              <span>
                Partida en curso:{' '}
                <strong className="font-display text-sm text-[var(--wood-surface-ink)]">
                  {activeMatch.title}
                </strong>
              </span>
            ) : (
              <span className="font-display text-sm text-[var(--wood-surface-ink)]">
                La Mesa
              </span>
            )}
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onToggleWakeLock}
              role="switch"
              aria-checked={keepScreenAwake}
              className="flex items-center gap-2.5 text-right transition hover:opacity-95"
            >
              <span className="leading-tight">
                <span className="block text-xs font-bold text-[#F1EAD9]">Vela</span>
                <span
                  className={`block text-[10px] font-semibold ${
                    keepScreenAwake ? 'text-[var(--accent-gold)]' : 'text-[var(--wood-surface-muted)]'
                  }`}
                >
                  {keepScreenAwake ? (wakeLockActive ? 'Activa' : 'Espera') : 'Pantalla activa'}
                </span>
              </span>
              <span
                className={`wood-btn flex h-9.5 w-9.5 items-center justify-center ${
                  keepScreenAwake ? 'ring-1 ring-[var(--accent-gold)]/75' : ''
                }`}
              >
                <CandleIcon
                  className={`h-4.5 w-4.5 ${
                    keepScreenAwake ? 'text-[var(--accent-gold)]' : 'text-[#F5EFE2]/80'
                  }`}
                  lit={keepScreenAwake}
                />
              </span>
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              role="switch"
              aria-checked={soundEnabled}
              className="flex items-center gap-2.5 text-right transition hover:opacity-95"
            >
              <span className="leading-tight">
                <span className="block text-xs font-bold text-[#F1EAD9]">Sonido</span>
                <span className="block text-[10px] font-semibold text-[var(--wood-surface-muted)]">
                  madera · {soundEnabled ? 'Sí' : 'No'}
                </span>
              </span>
              <span className="wood-btn flex h-9.5 w-9.5 items-center justify-center">
                {soundEnabled ? (
                  <Volume2 className="h-4.5 w-4.5 text-[var(--accent-gold)]" strokeWidth={2.1} />
                ) : (
                  <VolumeX className="h-4.5 w-4.5 text-[#F5EFE2]/60" strokeWidth={2.1} />
                )}
              </span>
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pt-3 pb-24 sm:px-6 md:py-5 md:pb-8">
          {bannerSlot && <div className="mb-4">{bannerSlot}</div>}
          {children}
        </main>
      </div>

      {/* Navegación inferior fija en móvil — madera oscura con veta (.wood-nav-bg) */}
      <nav
        aria-label="Navegación móvil"
        className="wood-nav-bg wood-nav-bottom fixed inset-x-0 bottom-0 z-30 px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))] md:hidden"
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
                    ? 'bg-[#D98A28]/14 text-[var(--nav-active)]'
                    : 'text-[var(--nav-muted)] hover:text-[#F1EAD9]'
                }`}
              >
                <Icon className="h-4.5 w-4.5" strokeWidth={2.1} />
                <span>{item.label}</span>
                {item.id === 'match' && activeMatch && (
                  <span
                    className="absolute top-1.5 right-2 h-2 w-2 rounded-full bg-[var(--nav-active)]"
                    title="Partida en curso"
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
