export type CellId = string;

export type AdjacencyType = 'horizontal' | 'vertical' | 'diagonal' | 'quantum';

export type LevelDifficulty =
  | 'Beginner'
  | 'Easy'
  | 'Intermediate'
  | 'Advanced'
  | 'Expert'
  | 'Master'
  | 'Grandmaster'
  | 'Genius'
  | 'Prodigy'
  | 'Super Intelligent'
  | 'Visionary'
  | 'Strategist'
  | 'Logician'
  | 'Polymath'
  | 'Apex';

export type LevelTier = 'standard' | 'super' | 'genius';

export interface CellCoord {
  id: CellId;
  row: number;
  col: number;
}

export interface CellNode extends CellCoord {
  neighbors: CellId[];
}

export type BoardPlacements = Record<CellId, number | null>;

export interface ConflictPair {
  cellA: CellId;
  cellB: CellId;
  numberA: number;
  numberB: number;
  direction: AdjacencyType;
}

export interface ValidationResult {
  isValid: boolean;
  allFilled: boolean;
  emptyCells: CellId[];
  duplicates: number[];
  conflicts: ConflictPair[];
  summaryMessage: string;
}

export interface LevelConfig {
  id: number;
  name: string;
  difficulty: LevelDifficulty;
  tier: LevelTier;
  subtitle: string;
  description: string;
  rows: number;
  cols: number;
  timeLimitSeconds: number;
  cells: CellNode[];
  quantumLinks: [CellId, CellId][];
  edgeCount: number;
  solutionCount: number;
}

export interface ScoreBreakdown {
  baseScore: number;
  timeBonus: number;
  noHintBonus: number;
  totalScore: number;
  stars: 0 | 1 | 2 | 3;
}

export type GameStatus =
  | 'idle'
  | 'playing'
  | 'won'
  | 'wrong'
  | 'timeout';

export interface LevelProgress {
  completed: boolean;
  bestScore: number;
  bestStars: 0 | 1 | 2 | 3;
  bestTimeSeconds: number | null;
  attempts: number;
}

export interface PersistedProgress {
  levels: Record<number, LevelProgress>;
  totalScore: number;
}
