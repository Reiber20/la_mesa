export type WinCondition = 'highest' | 'lowest';

export interface TierBracket {
  min: number;
  max?: number;
  points: number;
}

export type CategoryRule =
  | { type: 'direct' }
  | { type: 'multiplier'; factor: number; unitLabel?: string }
  | { type: 'per_n'; step: number; points: number; unitLabel?: string }
  | { type: 'tiered'; brackets: TierBracket[]; unitLabel?: string }
  | { type: 'science_7w' };

export interface ScoringCategory {
  id: string;
  label: string;
  description?: string;
  group?: string;
  allowNegative?: boolean;
  min?: number;
  max?: number;
  inputLabels?: string[];
  rule: CategoryRule;
}

export interface GameTemplate {
  id: string;
  name: string;
  description: string;
  mode: 'sheet' | 'rounds';
  winCondition: WinCondition;
  minPlayers: number;
  maxPlayers: number;
  initialScore?: number;
  targetScore?: number;
  accentColor: string;
  categories: ScoringCategory[];
  isCustom: boolean;
  createdAt?: string;
  updatedAt?: string;
}
