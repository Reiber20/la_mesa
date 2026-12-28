import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type BackupPayload,
  type Match,
  type PlayerProfile,
} from '../types/models';
import type { GameTemplate } from '../types/templates';

interface MiContadorDB extends DBSchema {
  players: {
    key: string;
    value: PlayerProfile;
  };
  matches: {
    key: string;
    value: Match;
  };
  customTemplates: {
    key: string;
    value: GameTemplate;
  };
  settings: {
    key: string;
    value: AppSettings;
  };
}

const DB_NAME = 'micontador-db';
const DB_VERSION = 1;
const SETTINGS_KEY = 'app';
const THEME_LOCAL_KEY = 'micontador-theme';

let dbPromise: Promise<IDBPDatabase<MiContadorDB>> | null = null;

function getDB(): Promise<IDBPDatabase<MiContadorDB>> {
  if (!dbPromise) {
    dbPromise = openDB<MiContadorDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('players')) {
          db.createObjectStore('players', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('matches')) {
          db.createObjectStore('matches', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('customTemplates')) {
          db.createObjectStore('customTemplates', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings');
        }
      },
    });
  }
  return dbPromise;
}

export interface LoadedAppData {
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: GameTemplate[];
  settings: AppSettings;
}

export async function loadAllData(): Promise<LoadedAppData> {
  const db = await getDB();
  const [players, matches, customTemplates, storedSettings] = await Promise.all([
    db.getAll('players'),
    db.getAll('matches'),
    db.getAll('customTemplates'),
    db.get('settings', SETTINGS_KEY),
  ]);

  players.sort((a, b) => a.name.localeCompare(b.name, 'es'));
  matches.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  customTemplates.sort((a, b) => a.name.localeCompare(b.name, 'es'));

  const settings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...(storedSettings ?? {}),
  };

  return { players, matches, customTemplates, settings };
}

export async function savePlayer(player: PlayerProfile): Promise<void> {
  const db = await getDB();
  await db.put('players', player);
}

export async function deletePlayerById(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('players', id);
}

export async function saveMatch(match: Match): Promise<void> {
  const db = await getDB();
  await db.put('matches', match);
}

export async function deleteMatchById(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('matches', id);
}

export async function saveCustomTemplate(template: GameTemplate): Promise<void> {
  const db = await getDB();
  await db.put('customTemplates', template);
}

export async function deleteCustomTemplateById(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('customTemplates', id);
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const db = await getDB();
  await db.put('settings', settings, SETTINGS_KEY);
  try {
    localStorage.setItem(THEME_LOCAL_KEY, settings.theme);
  } catch {
    // Ignorar errores de almacenamiento restringido
  }
}

export async function replaceAllData(payload: BackupPayload): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['players', 'matches', 'customTemplates', 'settings'], 'readwrite');
  await Promise.all([
    tx.objectStore('players').clear(),
    tx.objectStore('matches').clear(),
    tx.objectStore('customTemplates').clear(),
  ]);

  for (const player of payload.players) {
    await tx.objectStore('players').put(player);
  }
  for (const match of payload.matches) {
    await tx.objectStore('matches').put(match);
  }
  for (const tpl of payload.customTemplates) {
    await tx.objectStore('customTemplates').put({ ...tpl, isCustom: true });
  }
  await tx.objectStore('settings').put(
    { ...DEFAULT_SETTINGS, ...payload.settings },
    SETTINGS_KEY,
  );
  await tx.done;
}

export async function mergeBackupData(payload: BackupPayload): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(['players', 'matches', 'customTemplates'], 'readwrite');

  const existingPlayers = new Set(await tx.objectStore('players').getAllKeys());
  const existingMatches = new Set(await tx.objectStore('matches').getAllKeys());
  const existingTemplates = new Set(await tx.objectStore('customTemplates').getAllKeys());

  for (const player of payload.players) {
    if (!existingPlayers.has(player.id)) {
      await tx.objectStore('players').put(player);
    }
  }
  for (const match of payload.matches) {
    if (!existingMatches.has(match.id)) {
      await tx.objectStore('matches').put(match);
    }
  }
  for (const tpl of payload.customTemplates) {
    if (!existingTemplates.has(tpl.id)) {
      await tx.objectStore('customTemplates').put({ ...tpl, isCustom: true });
    }
  }
  await tx.done;
}
