import type { GameTemplate, WinCondition } from './templates';

export type MatchMode = 'free' | 'rounds' | 'sheet';
export type MatchStatus = 'in_progress' | 'paused' | 'finished';
export type ThemePreference = 'system' | 'light' | 'dark';
export type PlayerTokenShape = 'meeple' | 'pawn' | 'die' | 'shield' | 'star' | 'crown';

export const PLAYER_TOKEN_SHAPES: { id: PlayerTokenShape; label: string }[] = [
  { id: 'meeple', label: 'Meeple' },
  { id: 'pawn', label: 'Peón' },
  { id: 'die', label: 'Dado' },
  { id: 'shield', label: 'Escudo' },
  { id: 'star', label: 'Estrella' },
  { id: 'crown', label: 'Corona' },
];

export interface PlayerColorOption {
  name: string;
  hex: string;
}

export const PLAYER_COLORS: PlayerColorOption[] = [
  { name: 'Rojo lacado', hex: '#C84B31' },
  { name: 'Azul cobalto', hex: '#2D6A9F' },
  { name: 'Verde bosque', hex: '#3A7D5C' },
  { name: 'Mostaza', hex: '#D99B26' },
  { name: 'Ciruela', hex: '#7B4B8A' },
  { name: 'Turquesa', hex: '#2A8C82' },
  { name: 'Naranja arcilla', hex: '#C96F4B' },
  { name: 'Rosa palo', hex: '#C45B7A' },
  { name: 'Pizarra', hex: '#5C6670' },
  { name: 'Oliva', hex: '#7A8B3B' },
  { name: 'Índigo', hex: '#47528C' },
  { name: 'Cobre', hex: '#A65E3A' },
];

export interface PlayerProfile {
  id: string;
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape;
  createdAt: string;
  updatedAt: string;
}

export interface MatchPlayer {
  id: string;
  profileId?: string;
  name: string;
  color: string;
  tokenShape?: PlayerTokenShape;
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
  app: 'La Mesa' | 'MiContador';
  exportedAt: string;
  players: PlayerProfile[];
  matches: Match[];
  customTemplates: GameTemplate[];
  settings: AppSettings;
}
