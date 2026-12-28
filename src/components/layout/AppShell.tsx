import type { ReactNode } from 'react';
import {
  Dices,
  History,
  LayoutGrid,
  Moon,
  Play,
  Settings,
  Sun,
  SunMedium,
  Trophy,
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
  onCycleTheme: () => void;
  onToggleWakeLock: () => void;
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
  onCycleTheme,
  onToggleWakeLock,
  bannerSlot,
  children,
}: AppShellProps) {
  const themeLabel =
    theme === 'system' ? 'Tema: Sistema' : theme === 'dark' ? 'Tema: Oscuro' : 'Tema: Claro';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100 md:flex">
      {/* Barra lateral en escritorio */}
      <aside className="hidden md:sticky md:top-0 md:flex md:h-screen md:w-64 md:shrink-0 md:flex-col md:border-r md:border-slate-200 md:bg-white md:dark:border-slate-800/80 md:dark:bg-slate-900/70">
        <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <img src="/icon.svg" alt="MiContador" className="h-9 w-9 rounded-xl shadow-xs" />
          <div className="min-w-0">
            <h1 className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              MiContador
            </h1>
            <p className="truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Juegos de mesa y cartas
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Navegación principal">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`flex w-full items-center justify-between rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/80'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5" />
                  {item.label}
                </span>
                {item.id === 'match' && activeMatch && (
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      active ? 'bg-emerald-300' : 'bg-emerald-500'
                    }`}
                    title="Partida en curso"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
          <button
            type="button"
            onClick={onToggleWakeLock}
            className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
              keepScreenAwake
                ? 'bg-amber-50 text-amber-800 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-800/60'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
            }`}
          >
            <span className="flex items-center gap-2">
              <SunMedium className="h-4 w-4" />
              Pantalla encendida
            </span>
            <span>{keepScreenAwake ? (wakeLockActive ? 'Activa' : 'Espera') : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            className="flex w-full items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <span className="flex items-center gap-2">
              {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
              {themeLabel}
            </span>
          </button>
        </div>
      </aside>

      {/* Contenedor principal */}
      <div className="flex min-h-screen flex-1 flex-col min-w-0">
        {/* Cabecera móvil */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-2.5 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-900/90 md:hidden">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/icon.svg" alt="MiContador" className="h-8 w-8 rounded-xl shrink-0" />
            <div className="min-w-0">
              <span className="block truncate text-sm font-extrabold text-slate-900 dark:text-white">
                {activeMatch && activeTab === 'match' ? activeMatch.title : 'MiContador'}
              </span>
              {activeMatch && (
                <span className="block truncate text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                  En juego · {activeMatch.players.length} jugadores
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleWakeLock}
              aria-label="Mantener pantalla encendida"
              title="Mantener pantalla encendida"
              className={`rounded-xl p-2 transition ${
                keepScreenAwake
                  ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                  : 'text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800'
              }`}
            >
              <SunMedium className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={onCycleTheme}
              aria-label={themeLabel}
              title={themeLabel}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              {isDark ? <Moon className="h-4.5 w-4.5" /> : <Sun className="h-4.5 w-4.5" />}
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-3.5 pt-4 pb-24 sm:px-6 md:py-6 md:pb-8">
          {bannerSlot && <div className="mb-4">{bannerSlot}</div>}
          {children}
        </main>
      </div>

      {/* Navegación inferior en móvil */}
      <nav
        aria-label="Navegación móvil"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95 md:hidden"
      >
        <div className="grid grid-cols-5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative flex min-h-[58px] flex-col items-center justify-center gap-0.5 px-1 text-[11px] font-semibold transition ${
                  active
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'scale-105' : ''}`} />
                <span>{item.label}</span>
                {item.id === 'match' && activeMatch && (
                  <span className="absolute top-2 right-1/4 h-2 w-2 rounded-full bg-emerald-500" />
                )}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
