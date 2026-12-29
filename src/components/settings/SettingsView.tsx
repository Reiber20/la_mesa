import { useRef, useState } from 'react';
import {
  Check,
  Download,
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
import { CandleIcon, PlayerToken } from '../common/PlayerToken';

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
        <section className="tavern-card space-y-4 p-5">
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
                  { id: 'light', label: 'Pergamino', icon: Sun },
                  { id: 'dark', label: 'Nocturna', icon: Moon },
                ] as { id: ThemePreference; label: string; icon: typeof Sun }[]
              ).map((item) => {
                const Icon = item.icon;
                const active = settings.theme === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onUpdateSettings({ theme: item.id })}
                    className={`flex min-h-11 items-center justify-center gap-1.5 py-2 text-xs font-bold ${
                      active ? 'wood-btn' : 'parchment-btn'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.1} />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="tavern-panel flex items-center justify-between gap-3 p-3.5">
            <div className="flex items-start gap-3">
              <CandleIcon className="mt-0.5 h-5 w-5 text-[var(--accent-gold)]" />
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">
                  Mantener encendida
                </p>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  {wakeLockSupported
                    ? wakeLockActive
                      ? 'Vela encendida (Screen Wake Lock activo).'
                      : 'Evita que el móvil se apague durante la partida.'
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
              className={`relative h-8 w-14 shrink-0 rounded-lg border border-[var(--border-strong)] transition disabled:opacity-40 ${
                settings.keepScreenAwake ? 'bg-[var(--accent-forest)]' : 'bg-[var(--bg-tile)]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5.5 w-5.5 rounded-md border border-[#2A211B]/50 bg-[var(--accent-gold)] transition-transform ${
                  settings.keepScreenAwake ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          <div className="tavern-panel flex items-center justify-between gap-3 p-3.5">
            <div className="flex items-start gap-3">
              {settings.soundEnabled ? (
                <Volume2
                  className="mt-0.5 h-5 w-5 text-[var(--accent-forest)] dark:text-[var(--accent-gold)]"
                  strokeWidth={2.1}
                />
              ) : (
                <VolumeX
                  className="mt-0.5 h-5 w-5 text-[var(--ink-muted)]"
                  strokeWidth={2.1}
                />
              )}
              <div>
                <p className="text-sm font-bold text-[var(--ink)]">
                  Sonido de madera
                </p>
                <p className="text-xs font-medium text-[var(--ink-muted)]">
                  Toc orgánico de roble al puntuar, traqueteo de dados y aviso de reloj.
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.soundEnabled}
              onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
              className={`relative h-8 w-14 shrink-0 rounded-lg border border-[var(--border-strong)] transition ${
                settings.soundEnabled ? 'bg-[var(--accent-forest)]' : 'bg-[var(--bg-tile)]'
              }`}
            >
              <span
                className={`absolute top-1 left-1 h-5.5 w-5.5 rounded-md border border-[#2A211B]/50 bg-[var(--accent-gold)] transition-transform ${
                  settings.soundEnabled ? 'translate-x-6' : ''
                }`}
              />
            </button>
          </div>

          {/* Instalación PWA */}
          <div className="tavern-panel p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone
                  className="h-5 w-5 text-[var(--accent-forest)] dark:text-[var(--accent-gold)]"
                  strokeWidth={2.1}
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
                  className="forest-btn shrink-0 px-3 py-1.5 text-xs font-extrabold"
                >
                  Instalar
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Copia de seguridad JSON */}
        <section className="tavern-card space-y-4 p-5">
          <h3 className="font-display text-base font-bold text-[var(--ink)]">
            Copia de seguridad y sincronización (.json)
          </h3>
          <p className="text-xs leading-relaxed font-medium text-[var(--ink-muted)]">
            Todos tus datos viven localmente en tu navegador (IndexedDB). Exporta un archivo{' '}
            <code className="font-bold text-[var(--ink)]">.json</code> para mover o combinar tu
            historial entre el móvil y el ordenador.
          </p>

          <div className="tavern-panel grid grid-cols-3 gap-2 p-3 text-center">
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
              className="forest-btn inline-flex min-h-12 items-center justify-center gap-2 px-4 py-3 text-xs font-extrabold"
            >
              <Download className="h-4 w-4" strokeWidth={2.1} />
              Exportar copia (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="parchment-btn inline-flex min-h-12 items-center justify-center gap-2 px-4 py-3 text-xs font-extrabold"
            >
              <Upload className="h-4 w-4" strokeWidth={2.1} />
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
              className={`rounded-lg border px-3 py-2 text-xs font-bold text-[var(--ink)] ${
                backupMessage.type === 'ok'
                  ? 'border-[var(--accent-forest)]/50 bg-[var(--accent-forest)]/15'
                  : 'border-[var(--accent-crimson)]/50 bg-[var(--accent-crimson)]/15'
              }`}
            >
              {backupMessage.text}
            </p>
          )}

          {pendingBackup && (
            <div className="tavern-panel p-4">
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
                  className="forest-btn inline-flex items-center gap-1 px-3 py-1.5 text-xs font-extrabold"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={2.1} />
                  Combinar sin borrar
                </button>
                <button
                  type="button"
                  onClick={() => confirmImport('replace')}
                  className="crimson-btn px-3 py-1.5 text-xs font-extrabold"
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
      <section className="tavern-card p-5">
        <h3 className="font-display mb-3 text-base font-bold text-[var(--ink)]">
          Fichas guardadas de jugadores ({players.length})
        </h3>

        <div className="tavern-panel mb-4 space-y-3 p-3.5">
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
              className="tavern-input flex-1 bg-[var(--bg-tile)] px-3.5 py-2.5 text-sm font-bold"
            />
            <button
              type="button"
              onClick={handleAddPlayer}
              className="wood-btn inline-flex min-h-12 items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-extrabold"
            >
              <UserPlus className="h-4 w-4" strokeWidth={2.1} />
              Guardar ficha
            </button>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {PLAYER_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  onClick={() => setNewPlayerColor(c.hex)}
                  aria-label={c.name}
                  title={c.name}
                  className={`h-7 w-7 rounded-md border border-[#2A211B]/70 transition ${
                    newPlayerColor === c.hex
                      ? 'scale-110 ring-2 ring-[var(--accent-gold)] ring-offset-1 ring-offset-[var(--bg-secondary)]'
                      : 'opacity-85 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-bold text-[var(--ink-muted)]">
                Figura ({PLAYER_TOKEN_SHAPES.find((s) => s.id === newPlayerShape)?.label}):
              </span>
              <div className="grid grid-cols-4 gap-1.5 sm:max-w-md sm:grid-cols-8">
                {PLAYER_TOKEN_SHAPES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setNewPlayerShape(s.id)}
                    title={s.label}
                    aria-label={s.label}
                    className={`flex h-10 items-center justify-center rounded-lg border transition ${
                      newPlayerShape === s.id
                        ? 'border-[#8A5F16] bg-[var(--accent-gold)]/25 ring-2 ring-[var(--accent-gold)] shadow-xs'
                        : 'border-[var(--border-tile)] bg-[var(--bg-tile)]/55 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <PlayerToken color={newPlayerColor} shape={s.id} size="sm" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {players.length === 0 ? (
          <p className="tavern-panel border-dashed p-4 text-center text-xs font-medium text-[var(--ink-muted)]">
            No tienes perfiles guardados todavía. Crea los de tu grupo habitual para no escribirlos en cada partida.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {players.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border-tile)] bg-[var(--bg-secondary)]/55 px-3 py-2"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <PlayerToken color={p.color} shape={p.tokenShape} size="sm" />
                  <span className="font-display truncate text-sm font-bold text-[var(--ink)]">
                    {p.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onDeletePlayer(p.id)}
                  aria-label={`Eliminar perfil ${p.name}`}
                  className="rounded-lg p-2 text-[var(--accent-crimson)] hover:bg-[var(--bg-tile)]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={2.1} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
