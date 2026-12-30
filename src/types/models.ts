import type { GameTemplate, WinCondition } from './templates';

export type MatchMode = 'free' | 'rounds' | 'sheet';
export type MatchStatus = 'in_progress' | 'paused' | 'finished';
export type ThemePreference = 'system' | 'light' | 'dark';

export type PlayerTokenShape =
  | 'meeple'
  | 'helmet'
  | 'sword'
  | 'shield'
  | 'crown'
  | 'wizard'
  | 'tower'
  | 'cat'
  | 'chalice'
  | 'pawn'
  | 'die'
  | 'bow'
  | 'axe'
  | 'raven'
  | 'key'
  | 'ship';

export const PLAYER_TOKEN_SHAPES: { id: PlayerTokenShape; label: string }[] = [
  { id: 'meeple', label: 'Meeple' },
  { id: 'helmet', label: 'Yelmo' },
  { id: 'sword', label: 'Espada' },
  { id: 'shield', label: 'Escudo' },
  { id: 'crown', label: 'Corona' },
  { id: 'wizard', label: 'Mago' },
  { id: 'tower', label: 'Torre' },
  { id: 'cat', label: 'Gato' },
  { id: 'chalice', label: 'Cáliz' },
  { id: 'pawn', label: 'Peón' },
  { id: 'die', label: 'Dado' },
  { id: 'bow', label: 'Arco' },
  { id: 'axe', label: 'Hacha' },
  { id: 'raven', label: 'Búho' },
  { id: 'key', label: 'Llave' },
  { id: 'ship', label: 'Barco' },
];

export interface PlayerColorOption {
  name: string;
  hex: string;
}

export const PLAYER_COLORS: PlayerColorOption[] = [
  { name: 'Verde Bosque', hex: '#2E543A' },
  { name: 'Arcilla', hex: '#A64532' },
  { name: 'Lapis', hex: '#3E576F' },
  { name: 'Mostaza', hex: '#C98E2A' },
  { name: 'Ciruela', hex: '#6D466B' },
  { name: 'Turquesa Antiguo', hex: '#2E7873' },
  { name: 'Bronce', hex: '#9C5E35' },
  { name: 'Oliva', hex: '#6F7D3B' },
  { name: 'Borgoña', hex: '#873242' },
  { name: 'Índigo', hex: '#464E7A' },
  { name: 'Pizarra', hex: '#5C6166' },
  { name: 'Rosa Arcilla', hex: '#B56576' },
];

export interface PlayerProfile {
  id: string;
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape | string;
  createdAt: string;
  updatedAt: string;
}

export interface MatchPlayer {
  id: string;
  profileId?: string;
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape | string;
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
  theme: 'light',
  keepScreenAwake: false,
  soundEnabled: true,
};

export interface BackupPayload {
  schemaVersion: 1;
  app: 'La Mesa' | 'MiContador';
  exportedAt: string;
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: GameTemplate[];
  settings: AppSettings;
}
