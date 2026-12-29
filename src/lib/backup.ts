import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type BackupPayload,
  type Match,
  type PlayerProfile,
} from '../types/models';
import type { GameTemplate } from '../types/templates';

export function buildBackupPayload(data: {
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: GameTemplate[];
  settings: AppSettings;
}): BackupPayload {
  return {
    schemaVersion: 1,
    app: 'La Mesa',
    exportedAt: new Date().toISOString(),
    players: data.players,
    matches: data.matches,
    customTemplates: data.customTemplates,
    settings: data.settings,
  };
}

export function downloadBackupJson(payload: BackupPayload): void {
  const datePart = new Date().toISOString().slice(0, 10);
  const filename = `lamesa-copia-${datePart}.json`;
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseAndValidateBackup(rawText: string): BackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('El archivo seleccionado no contiene un JSON válido.');
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Formato de copia de seguridad inválido.');
  }

  const record = parsed as Record<string, unknown>;
  const validApp = record.app === 'La Mesa' || record.app === 'MiContador';
  if (!validApp || record.schemaVersion !== 1) {
    throw new Error('Este archivo no corresponde a una copia de seguridad compatible de La Mesa.');
  }

  if (!Array.isArray(record.players) || !Array.isArray(record.matches) || !Array.isArray(record.customTemplates)) {
    throw new Error('La copia de seguridad no contiene las colecciones esperadas.');
  }

  const rawSettings =
    typeof record.settings === 'object' && record.settings !== null
      ? (record.settings as Partial<AppSettings>)
      : {};

  return {
    schemaVersion: 1,
    app: 'La Mesa',
    exportedAt: typeof record.exportedAt === 'string' ? record.exportedAt : new Date().toISOString(),
    players: record.players as PlayerProfile[],
    matches: record.matches as Match[],
    customTemplates: record.customTemplates as GameTemplate[],
    settings: {
      ...DEFAULT_SETTINGS,
      theme:
        rawSettings.theme === 'light' || rawSettings.theme === 'dark' || rawSettings.theme === 'system'
          ? rawSettings.theme
          : DEFAULT_SETTINGS.theme,
      keepScreenAwake: Boolean(rawSettings.keepScreenAwake),
      soundEnabled: rawSettings.soundEnabled === undefined ? true : Boolean(rawSettings.soundEnabled),
    },
  };
}
