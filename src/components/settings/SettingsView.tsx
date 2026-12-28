import { useRef, useState } from 'react';
import {
  Check,
  Download,
  Lightbulb,
  Monitor,
  Moon,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  buildBackupPayload,
  downloadBackupJson,
  parseAndValidateBackup,
} from '../../lib/backup';
import {
  PLAYER_COLORS,
  PLAYER_TOKEN_SHAPES,
  type AppSettings,
  type BackupPayload,
  type Match,
  type PlayerProfile,
  type PlayerTokenShape,
  type ThemePreference,
} from '../../types/models';
import type { GameTemplate } from '../../types/templates';
import { PlayerToken } from '../common/PlayerToken';

interface SettingsViewProps {
  settings: AppSettings;
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: GameTemplate[];
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  canInstallPwa: boolean;
  isIos: boolean;
  isInstalledPwa: boolean;
  onUpdateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  onUpsertPlayer: (input: {
    id?: string;
    name: string;
    color: string;
    tokenShape?: PlayerTokenShape;
  }) => Promise<PlayerProfile>;
  onDeletePlayer: (id: string) => Promise<void>;
  onImportBackup: (payload: BackupPayload, mode: 'merge' | 'replace') => Promise<void>;
  onPromptInstall: () => Promise<boolean>;
}

export function SettingsView({
  settings,
  players,
  matches,
  customTemplates,
  wakeLockSupported,
  wakeLockActive,
  canInstallPwa,
  isIos,
  isInstalledPwa,
  onUpdateSettings,
  onUpsertPlayer,
  onDeletePlayer,
  onImportBackup,
  onPromptInstall,
}: SettingsViewProps) {
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerColor, setNewPlayerColor] = useState(PLAYER_COLORS[0].hex);
  const [newPlayerShape, setNewPlayerShape] = useState<PlayerTokenShape>('meeple');
  const [pendingBackup, setPendingBackup] = useState<BackupPayload | null>(null);
  const [backupMessage, setBackupMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleAddPlayer = async () => {
    const clean = newPlayerName.trim();
    if (!clean) return;
    await onUpsertPlayer({
      name: clean,
      color: newPlayerColor,
      tokenShape: newPlayerShape,
    });
    setNewPlayerName('');
    const nextIdx = players.length + 1;
    setNewPlayerColor(PLAYER_COLORS[nextIdx % PLAYER_COLORS.length].hex);
    setNewPlayerShape(PLAYER_TOKEN_SHAPES[nextIdx % PLAYER_TOKEN_SHAPES.length].id);
  };

  const handleExport = () => {
    const payload = buildBackupPayload({
      players,
      matches,
      customTemplates,
      settings,
    });
    downloadBackupJson(payload);
    setBackupMessage({
      type: 'ok',
      text: 'Copia de seguridad descargada correctamente (.json).',
    });
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setBackupMessage(null);
    try {
      const text = await file.text();
      const parsed = parseAndValidateBackup(text);
      setPendingBackup(parsed);
    } catch (err) {
      setBackupMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'No se pudo leer el archivo JSON.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const confirmImport = async (mode: 'merge' | 'replace') => {
    if (!pendingBackup) return;
    await onImportBackup(pendingBackup, mode);
    setPendingBackup(null);
    setBackupMessage({
      type: 'ok',
      text:
        mode === 'replace'
          ? 'Datos restaurados reemplazando el historial anterior.'
          : 'Copia combinada correctamente con tus datos actuales.',
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
          Ajustes y copias de seguridad
        </h2>
        <p className="text-sm font-medium text-[var(--ink-muted)]">
          Personaliza la experiencia en mesa, gestiona fichas y sincroniza tus datos.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Aspecto y Comodidad */}
        <section className="tile-card space-y-4 p-5">
          <h3 className="font-display text-base font-bold text-[var(--ink)]">
            Comodidad en partida
          </h3>

          <div>
            <span className="mb-2 block text-xs font-extrabold uppercase tracking-wider text-[var(--ink-muted)]">
              Tema de interfaz
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'system', label: 'Sistema', icon: Monitor },
                  { id: 'light', label: 'Claro', icon: Sun },
                  { id: 'dark', label: 'Oscuro', icon: Moon },
                ] as { id: ThemePreference; label: string; icon: typeof Sun }[]
              ).map((item) => {
                const Icon = item.icon;
                const active = settings.theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: item.id })}
                    className={`tile-btn-sm flex min-h-11 items-center justify-center gap-1.5 py-2 text-xs font-bold ${
                      active
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-primary-ink)]'
                        : 'bg-[var(--bg-secondary)] text-[var(--ink)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.25} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="tile-panel flex items-center justify-between gap-3 p-3.5">
            <div className="flex items-start gap-3">
              <Lightbulb className="mt-0.5 h-5 w-5 text-[var(--accent-ochre)]" strokeWidth={2.25} />
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">
                  Mantener pantalla encendida
                </p>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  {wakeLockSupported
                    ? wakeLockActive
                      ? 'Activa ahora mediante Screen Wake Lock API.'
                      : 'Evita que el móvil se bloquee durante la partida.'
                    : 'Este navegador no soporta Screen Wake Lock API.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.keepScreenAwake}
              disabled={!wakeLockSupported}
              onClick={() => onUpdateSettings({ keepScreenAwake: !settings.keepScreenAwake })}
              className={`relative h-8 w-14 shrink-0 rounded-lg border-2 border-[var(--border-tile)] transition disabled:opacity-40 ${
                settings.keepScreenAwake ? 'bg-[var(--accent-primary)]' : 'bg-[var(--bg-tile)]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-sm border border-[var(--border-tile)] bg-[var(--accent-ochre)] transition-transform ${
                  settings.keepScreenAwake ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          <div className="tile-panel flex items-center justify-between gap-3 p-3.5">
            <div className="flex items-start gap-3">
              {settings.soundEnabled ? (
                <Volume2
                  className="mt-0.5 h-5 w-5 text-[var(--accent-primary)]"
                  strokeWidth={2.25}
                />
              ) : (
                <VolumeX
                  className="mt-0.5 h-5 w-5 text-[var(--ink-muted)]"
                  strokeWidth={2.25}
                />
              )}
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">
                  Sonido de madera offline
                </p>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Toc seco de madera al puntuar, chasquido al lanzar dados y aviso de reloj.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`relative h-8 w-14 shrink-0 rounded-lg border-2 border-[var(--border-tile)] transition ${
                settings.soundEnabled ? 'bg-[var(--accent-primary)]' : 'bg-[var(--bg-tile)]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5 w-5 rounded-sm border border-[var(--border-tile)] bg-[var(--accent-ochre)] transition-transform ${
                  settings.soundEnabled ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          {/* Instalación PWA */}
          <div className="tile-panel p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone
                  className="h-5 w-5 text-[var(--accent-primary)]"
                  strokeWidth={2.25}
                />
                <div>
                  <p className="text-sm font-bold text-[var(--ink)]">
                    Aplicación web instalable (PWA)
                  </p>
                  <p className="text-xs font-medium text-[var(--ink-muted)]">
                    {isInstalledPwa
                      ? 'Ejecutándose como aplicación instalada.'
                      : canInstallPwa
                        ? 'Lista para instalar en este dispositivo.'
                        : isIos
                          ? 'En Safari pulsa Compartir → «Añadir a pantalla de inicio».'
                          : 'Disponible 100 % sin conexión tras la primera carga.'}
                  </p>
                </div>
              </div>
              {canInstallPwa && (
                <button
                  type="button"
                  onClick={onPromptInstall}
                  className="tile-btn-sm shrink-0 bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-primary-ink)]"
                >
                  Instalar
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Copia de seguridad JSON */}
        <section className="tile-card space-y-4 p-5">
          <h3 className="font-display text-base font-bold text-[var(--ink)]">
            Copia de seguridad y sincronización (.json)
          </h3>
          <p className="text-xs leading-relaxed font-medium text-[var(--ink-muted)]">
            Todos tus datos viven localmente en tu navegador (IndexedDB). Exporta un archivo{' '}
            <code className="font-bold text-[var(--ink)]">.json</code> para mover o combinar tu
            historial entre el móvil y el ordenador.
          </p>

          <div className="tile-panel grid grid-cols-3 gap-2 p-3 text-center">
            <div>
              <p className="text-lg font-extrabold text-[var(--ink)] tabular-nums">
                {players.length}
              </p>
              <p className="text-[11px] font-bold text-[var(--ink-muted)]">Perfiles</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[var(--ink)] tabular-nums">
                {matches.length}
              </p>
              <p className="text-[11px] font-bold text-[var(--ink-muted)]">Partidas</p>
            </div>
            <div>
              <p className="text-lg font-extrabold text-[var(--ink)] tabular-nums">
                {customTemplates.length}
              </p>
              <p className="text-[11px] font-bold text-[var(--ink-muted)]">Plantillas</p>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExport}
              className="tile-btn inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--accent-primary)] px-4 py-3 text-xs font-extrabold text-[var(--accent-primary-ink)]"
            >
              <Download className="h-4 w-4" strokeWidth={2.25} />
              Exportar copia (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="tile-btn inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--bg-secondary)] px-4 py-3 text-xs font-extrabold text-[var(--ink)]"
            >
              <Upload className="h-4 w-4" strokeWidth={2.25} />
              Importar copia (.json)
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={(e) => handleFileSelected(e.target.files?.[0])}
              className="hidden"
            />
          </div>

          {backupMessage && (
            <p
              className={`rounded-lg border-2 border-[var(--border-tile)] px-3 py-2 text-xs font-bold text-[var(--ink)] ${
                backupMessage.type === 'ok'
                  ? 'bg-[var(--accent-primary)]/20'
                  : 'bg-[var(--accent-warm)]/25'
              }`}
            >
              {backupMessage.text}
            </p>
          )}

          {pendingBackup && (
            <div className="tile-panel p-4">
              <p className="font-display text-sm font-bold text-[var(--ink)]">
                Archivo listo para importar
              </p>
              <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
                Contiene {pendingBackup.players.length} perfiles, {pendingBackup.matches.length}{' '}
                partidas y {pendingBackup.customTemplates.length} plantillas personalizadas.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => confirmImport('merge')}
                  className="tile-btn-sm inline-flex items-center gap-1 bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-primary-ink)]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.25} />
                  Combinar sin borrar
                </button>
                <button
                  type="button"
                  onClick={() => confirmImport('replace')}
                  className="tile-btn-sm bg-[var(--accent-warm)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-warm-ink)]"
                >
                  Reemplazar todo
                </button>
                <button
                  type="button"
                  onClick={() => setPendingBackup(null)}
                  className="px-3 py-1.5 text-xs font-bold text-[var(--ink-muted)]"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Gestión de perfiles reutilizables */}
      <section className="tile-card p-5">
        <h3 className="font-display mb-3 text-base font-bold text-[var(--ink)]">
          Fichas guardadas de jugadores ({players.length})
        </h3>

        <div className="tile-panel mb-4 space-y-3 p-3.5">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <input
              type="text"
              value={newPlayerName}
              onChange={(e) => setNewPlayerName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddPlayer();
                }
              }}
              placeholder="Añadir jugador habitual..."
              className="tile-input flex-1 bg-[var(--bg-tile)] px-3.5 py-2.5 text-sm font-bold"
            />
            <button
              type="button"
              onClick={handleAddPlayer}
              className="tile-btn inline-flex min-h-12 items-center justify-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2.5 text-xs font-extrabold text-[var(--accent-primary-ink)]"
            >
              <UserPlus className="h-4 w-4" strokeWidth={2.25} />
              Guardar ficha
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setNewPlayerColor(c.hex)}
                  aria-label={c.name}
                  title={c.name}
                  className={`h-7 w-7 rounded-md border-2 border-[var(--border-tile)] transition ${
                    newPlayerColor === c.hex
                      ? 'scale-110 shadow-[0_2px_0_var(--shadow-tile)] ring-2 ring-[var(--accent-ochre)]'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {PLAYER_TOKEN_SHAPES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setNewPlayerShape(s.id)}
                  title={s.label}
                  aria-label={`Silueta ${s.label}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 transition ${
                    newPlayerShape === s.id
                      ? 'border-[var(--border-tile)] bg-[var(--bg-tile)] shadow-[0_2px_0_var(--shadow-tile)]'
                      : 'border-transparent bg-[var(--bg-tile)]/45 opacity-75 hover:opacity-100'
                  }`}
                >
                  <PlayerToken color={newPlayerColor} shape={s.id} size="sm" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {players.length === 0 ? (
          <p className="tile-panel border-dashed p-4 text-center text-xs font-medium text-[var(--ink-muted)]">
            No tienes perfiles guardados todavía. Crea los de tu grupo habitual para no escribirlos en cada partida.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-lg border-2 border-[var(--border-tile)] bg-[var(--bg-secondary)]/55 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlayerToken color={p.color} shape={p.tokenShape} size="sm" />
                  <span className="truncate text-sm font-bold text-[var(--ink)]">{p.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePlayer(p.id)}
                  aria-label={`Eliminar perfil ${p.name}`}
                  className="rounded-lg p-2 text-[var(--accent-warm)] hover:bg-[var(--bg-tile)]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.25} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
