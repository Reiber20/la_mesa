import type { GameTemplate, WinCondition } from './templates';

export type MatchMode = 'free' | 'rounds' | 'sheet';
export type MatchStatus = 'in_progress' | 'paused' | 'finished';
export type ThemePreference = 'system' | 'light' | 'dark';

export interface PlayerColorOption {
  name: string;
  hex: string;
}

export const PLAYER_COLORS: PlayerColorOption[] = [
  { name: 'Índigo', hex: '#4f46e5' },
  { name: 'Esmeralda', hex: '#10b981' },
  { name: 'Rosa', hex: '#f43f5e' },
  { name: 'Ámbar', hex: '#f59e0b' },
  { name: 'Cian', hex: '#06b6d4' },
  { name: 'Violeta', hex: '#8b5cf6' },
  { name: 'Naranja', hex: '#f97316' },
  { name: 'Lima', hex: '#84cc16' },
  { name: 'Azul', hex: '#3b82f6' },
  { name: 'Fucsia', hex: '#d946ef' },
  { name: 'Turquesa', hex: '#14b8a6' },
  { name: 'Carmesí', hex: '#dc2626' },
];

export interface PlayerProfile {
  id: string;
  name: string;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchPlayer {
  id: string;
  profileId?: string;
  name: string;
  color: string;
  score: number;
  roundScores: number[];
  sheetValues: Record<string, number | number[]>;
}

export interface ScoreAction {
  id: string;
  timestamp: string;
  playerId: string;
  roundIndex?: number;
  delta: number;
  previousScore: number;
  newScore: number;
  label?: string;
}

export interface Match {
  id: string;
  title: string;
  templateId?: string;
  mode: MatchMode;
  winCondition: WinCondition;
  initialScore: number;
  targetScore?: number;
  status: MatchStatus;
  currentRound: number;
  players: MatchPlayer[];
  winnerIds: string[];
  undoStack: ScoreAction[];
  elapsedSeconds: number;
  startedAt: string;
  updatedAt: string;
  finishedAt?: string;
  notes?: string;
}

export interface AppSettings {
  theme: ThemePreference;
  keepScreenAwake: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  keepScreenAwake: false,
  soundEnabled: true,
};

export interface BackupPayload {
  schemaVersion: 1;
  app: 'MiContador';
  exportedAt: string;
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: GameTemplate[];
  settings: AppSettings;
}
