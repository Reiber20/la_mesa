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
  | 'dragon'
  | 'chalice'
  | 'pawn'
  | 'die'
  | 'bow'
  | 'axe'
  | 'raven'
  | 'key'
  | 'ship';

export const PLAYER_TOKEN_SHAPES: { id: PlayerTokenShape; label: string }[] = [
  { id: 'meeple', label: 'Meeple clásico' },
  { id: 'helmet', label: 'Yelmo de caballero' },
  { id: 'sword', label: 'Espada (Excalibur)' },
  { id: 'shield', label: 'Escudo heráldico' },
  { id: 'crown', label: 'Corona real' },
  { id: 'wizard', label: 'Sombrero de mago' },
  { id: 'tower', label: 'Torre de castillo' },
  { id: 'dragon', label: 'Dragón' },
  { id: 'chalice', label: 'Cáliz (Grial)' },
  { id: 'pawn', label: 'Peón de ajedrez' },
  { id: 'die', label: 'Dado' },
  { id: 'bow', label: 'Arco y flecha' },
  { id: 'axe', label: 'Hacha medieval' },
  { id: 'raven', label: 'Búho / Cuervo' },
  { id: 'key', label: 'Llave antigua' },
  { id: 'ship', label: 'Barco de vela' },
];

export interface PlayerColorOption {
  name: string;
  hex: string;
}

export const PLAYER_COLORS: PlayerColorOption[] = [
  { name: 'Verde bosque', hex: '#2F5D4A' },
  { name: 'Carmesí ladrillo', hex: '#B84A39' },
  { name: 'Azul pizarra', hex: '#3E5C76' },
  { name: 'Oro viejo', hex: '#C98E2B' },
  { name: 'Ciruela oscura', hex: '#6D466B' },
  { name: 'Turquesa musgo', hex: '#2E7873' },
  { name: 'Roble tostado', hex: '#9C5E35' },
  { name: 'Oliva campestre', hex: '#6F7D3B' },
  { name: 'Burdeos', hex: '#873242' },
  { name: 'Añil nocturno', hex: '#464E7A' },
  { name: 'Hierro mate', hex: '#5C6166' },
  { name: 'Rosa antiguo', hex: '#B56576' },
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
