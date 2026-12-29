import type { Match, MatchPlayer } from '../types/models';
import type { GameTemplate, ScoringCategory, WinCondition } from '../types/templates';

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function evaluateCategoryPoints(
  category: ScoringCategory,
  rawValue: number | number[] | undefined,
): number {
  const rule = category.rule;

  if (rule.type === 'science_7w') {
    const arr = Array.isArray(rawValue) ? rawValue : [0, 0, 0];
    const a = Math.max(0, Math.trunc(Number(arr[0]) || 0));
    const b = Math.max(0, Math.trunc(Number(arr[1]) || 0));
    const c = Math.max(0, Math.trunc(Number(arr[2]) || 0));
    const sets = Math.min(a, b, c);
    return a * a + b * b + c * c + sets * 7;
  }

  const num = Array.isArray(rawValue) ? Number(rawValue[0]) || 0 : Number(rawValue) || 0;

  switch (rule.type) {
    case 'direct':
      return num;
    case 'multiplier':
      return Math.round(num * rule.factor);
    case 'per_n': {
      if (rule.step <= 0) return 0;
      return Math.floor(num / rule.step) * rule.points;
    }
    case 'tiered': {
      const n = Math.trunc(num);
      for (const bracket of rule.brackets) {
        const matchesMin = n >= bracket.min;
        const matchesMax = bracket.max === undefined || n <= bracket.max;
        if (matchesMin && matchesMax) {
          return bracket.points;
        }
      }
      return 0;
    }
  }
}

export interface SheetBreakdown {
  total: number;
  categoryPoints: Record<string, number>;
  groupTotals: Record<string, number>;
}

export function computeSheetBreakdown(
  template: GameTemplate,
  sheetValues: Record<string, number | number[]>,
  initialScore = 0,
): SheetBreakdown {
  const categoryPoints: Record<string, number> = {};
  const groupTotals: Record<string, number> = {};
  let sum = initialScore;

  for (const cat of template.categories) {
    const pts = evaluateCategoryPoints(cat, sheetValues[cat.id]);
    categoryPoints[cat.id] = pts;
    sum += pts;
    if (cat.group) {
      groupTotals[cat.group] = (groupTotals[cat.group] ?? 0) + pts;
    }
  }

  return {
    total: sum,
    categoryPoints,
    groupTotals,
  };
}

export function computeRoundTotal(roundScores: number[], initialScore = 0): number {
  return roundScores.reduce((acc, val) => acc + (Number(val) || 0), initialScore);
}

export function computeWinnerIds(players: MatchPlayer[], winCondition: WinCondition): string[] {
  if (players.length === 0) return [];
  const scores = players.map((p) => p.score);
  const bestScore = winCondition === 'highest' ? Math.max(...scores) : Math.min(...scores);
  return players.filter((p) => p.score === bestScore).map((p) => p.id);
}

export interface RankedPlayer {
  player: MatchPlayer;
  rank: number;
  isLeader: boolean;
}

export function rankPlayers(players: MatchPlayer[], winCondition: WinCondition): RankedPlayer[] {
  if (players.length === 0) return [];
  const sorted = [...players].sort((a, b) =>
    winCondition === 'highest' ? b.score - a.score : a.score - b.score,
  );
  const bestScore = sorted[0].score;
  let currentRank = 1;

  return sorted.map((player, index) => {
    if (index > 0 && sorted[index - 1].score !== player.score) {
      currentRank = index + 1;
    }
    return {
      player,
      rank: currentRank,
      isLeader: player.score === bestScore,
    };
  });
}

export function createEmptySheetValues(template: GameTemplate): Record<string, number | number[]> {
  const values: Record<string, number | number[]> = {};
  for (const cat of template.categories) {
    values[cat.id] = cat.rule.type === 'science_7w' ? [0, 0, 0] : 0;
  }
  return values;
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
  }
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getMatchCumulativeSeries(match: Match): { playerId: string; name: string; color: string; points: number[] }[] {
  if (match.mode === 'rounds') {
    return match.players.map((p) => {
      const points: number[] = [match.initialScore];
      let running = match.initialScore;
      for (const r of p.roundScores) {
        running += Number(r) || 0;
        points.push(running);
      }
      if (p.roundScores.length === 0) {
        points.push(p.score);
      }
      return {
        playerId: p.id,
        name: p.name,
        color: p.color,
        points,
      };
    });
  }

  // En modo libre u hoja dedicada reconstruimos la línea temporal global con undoStack
  if (match.undoStack.length > 0) {
    const firstUndo = match.undoStack[0];
    const startMap = new Map<string, number>();

    // Calculamos el punto de partida antes de la primera acción registrada en undoStack
    for (const p of match.players) {
      let base = p.score;
      for (let i = match.undoStack.length - 1; i >= 0; i -= 1) {
        const act = match.undoStack[i];
        if (act.playerId === p.id) {
          base = act.previousScore;
        }
      }
      startMap.set(p.id, base);
    }
    void firstUndo;

    const seriesMap = new Map<string, number[]>(
      match.players.map((p) => [p.id, [startMap.get(p.id) ?? match.initialScore]]),
    );

    for (const action of match.undoStack) {
      for (const p of match.players) {
        const arr = seriesMap.get(p.id)!;
        if (action.playerId === p.id) {
          arr.push(action.newScore);
        } else {
          arr.push(arr[arr.length - 1]);
        }
      }
    }

    return match.players.map((p) => ({
      playerId: p.id,
      name: p.name,
      color: p.color,
      points: seriesMap.get(p.id) ?? [match.initialScore, p.score],
    }));
  }

  return match.players.map((p) => ({
    playerId: p.id,
    name: p.name,
    color: p.color,
    points: [match.initialScore, p.score],
  }));
}
