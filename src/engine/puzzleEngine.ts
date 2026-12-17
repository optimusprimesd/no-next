import {
  AdjacencyType,
  BoardPlacements,
  CellCoord,
  CellId,
  CellNode,
  ConflictPair,
  ScoreBreakdown,
  ValidationResult,
} from '../types/game';

export const PUZZLE_NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

/** Numbers 1 through `count`, one per cell. Genius levels use 10. */
export function puzzleNumbersUpTo(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1);
}

/**
 * Determines the adjacency type (horizontal, vertical, or diagonal) between
 * two grid cells, or returns null if they are not neighbors.
 */
export function getAdjacencyDirection(
  cellA: Pick<CellCoord, 'id' | 'row' | 'col'>,
  cellB: Pick<CellCoord, 'id' | 'row' | 'col'>
): AdjacencyType | null {
  if (cellA.id === cellB.id) return null;
  const dr = Math.abs(cellA.row - cellB.row);
  const dc = Math.abs(cellA.col - cellB.col);

  if (dr === 0 && dc === 1) return 'horizontal';
  if (dr === 1 && dc === 0) return 'vertical';
  if (dr === 1 && dc === 1) return 'diagonal';
  return null;
}

/**
 * Returns true if two cells are horizontal, vertical, or diagonal neighbors.
 */
export function areCellsAdjacent(
  cellA: Pick<CellCoord, 'id' | 'row' | 'col'>,
  cellB: Pick<CellCoord, 'id' | 'row' | 'col'>
): boolean {
  return getAdjacencyDirection(cellA, cellB) !== null;
}

/**
 * Builds a graph representation of cells with explicit neighbor ID lists,
 * combining standard 8-neighbor grid adjacency with optional Quantum Link edges.
 */
export function buildAdjacencyGraph(
  coords: CellCoord[],
  extraEdges: [CellId, CellId][] = []
): CellNode[] {
  const neighborMap = new Map<CellId, Set<CellId>>();
  for (const cell of coords) {
    neighborMap.set(cell.id, new Set());
  }

  for (const cell of coords) {
    for (const other of coords) {
      if (areCellsAdjacent(cell, other)) {
        neighborMap.get(cell.id)!.add(other.id);
      }
    }
  }

  for (const [a, b] of extraEdges) {
    if (a !== b && neighborMap.has(a) && neighborMap.has(b)) {
      neighborMap.get(a)!.add(b);
      neighborMap.get(b)!.add(a);
    }
  }

  return coords.map((cell) => ({
    ...cell,
    neighbors: Array.from(neighborMap.get(cell.id)!),
  }));
}

/**
 * Counts unique undirected adjacency edges in a level graph.
 */
export function countGraphEdges(cells: CellNode[]): number {
  const seen = new Set<string>();
  for (const cell of cells) {
    for (const neighborId of cell.neighbors) {
      const key =
        cell.id < neighborId
          ? `${cell.id}::${neighborId}`
          : `${neighborId}::${cell.id}`;
      seen.add(key);
    }
  }
  return seen.size;
}

/**
 * Core NoNext rule: two numbers are invalid neighbors when their difference is 1.
 */
export function isConsecutivePair(numberA: number, numberB: number): boolean {
  return Math.abs(numberA - numberB) === 1;
}

/**
 * Checks whether all puzzle cells currently hold a number.
 */
export function checkAllCellsFilled(
  cells: CellNode[],
  placements: BoardPlacements
): { allFilled: boolean; emptyCells: CellId[] } {
  const emptyCells: CellId[] = [];
  for (const cell of cells) {
    const val = placements[cell.id];
    if (val === null || val === undefined) {
      emptyCells.push(cell.id);
    }
  }
  return {
    allFilled: emptyCells.length === 0,
    emptyCells,
  };
}

/**
 * Checks for duplicate numbers and validates the range 1..cell count.
 */
export function checkDuplicateNumbers(
  cells: CellNode[],
  placements: BoardPlacements
): { hasDuplicates: boolean; duplicates: number[]; outOfRange: number[] } {
  const counts = new Map<number, number>();
  const outOfRange: number[] = [];

  for (const cell of cells) {
    const val = placements[cell.id];
    if (val === null || val === undefined) continue;
    if (!Number.isInteger(val) || val < 1 || val > cells.length) {
      outOfRange.push(val);
      continue;
    }
    counts.set(val, (counts.get(val) ?? 0) + 1);
  }

  const duplicates: number[] = [];
  for (const [num, count] of counts.entries()) {
    if (count > 1) {
      duplicates.push(num);
    }
  }
  duplicates.sort((a, b) => a - b);

  return {
    hasDuplicates: duplicates.length > 0,
    duplicates,
    outOfRange,
  };
}

/**
 * Evaluates every unique edge in the cell graph and returns all pairs
 * where consecutive numbers (|a - b| === 1) are placed in neighboring cells.
 */
export function checkNeighboringCells(
  cells: CellNode[],
  placements: BoardPlacements
): ConflictPair[] {
  const cellMap = new Map<CellId, CellNode>(cells.map((c) => [c.id, c]));
  const seenEdges = new Set<string>();
  const conflicts: ConflictPair[] = [];

  for (const cellA of cells) {
    const numA = placements[cellA.id];
    if (numA === null || numA === undefined) continue;

    for (const neighborId of cellA.neighbors) {
      const edgeKey =
        cellA.id < neighborId
          ? `${cellA.id}::${neighborId}`
          : `${neighborId}::${cellA.id}`;
      if (seenEdges.has(edgeKey)) continue;
      seenEdges.add(edgeKey);

      const cellB = cellMap.get(neighborId);
      if (!cellB) continue;

      const numB = placements[cellB.id];
      if (numB === null || numB === undefined) continue;

      if (isConsecutivePair(numA, numB)) {
        const direction = getAdjacencyDirection(cellA, cellB) ?? 'quantum';
        conflicts.push({
          cellA: cellA.id,
          cellB: cellB.id,
          numberA: numA,
          numberB: numB,
          direction,
        });
      }
    }
  }

  return conflicts;
}

/**
 * Full puzzle validation pipeline: checks completeness, uniqueness (1..cell count),
 * and all horizontal/vertical/diagonal adjacency constraints.
 */
export function validatePuzzle(
  cells: CellNode[],
  placements: BoardPlacements
): ValidationResult {
  const { allFilled, emptyCells } = checkAllCellsFilled(cells, placements);
  const { hasDuplicates, duplicates, outOfRange } = checkDuplicateNumbers(
    cells,
    placements
  );
  const conflicts = checkNeighboringCells(cells, placements);

  const isValid =
    allFilled &&
    !hasDuplicates &&
    outOfRange.length === 0 &&
    conflicts.length === 0;

  let summaryMessage = 'Congratulations! Puzzle Solved!';

  if (!isValid) {
    const reasons: string[] = [];

    if (emptyCells.length > 0) {
      reasons.push(
        `${emptyCells.length} cell${emptyCells.length === 1 ? ' is' : 's are'} still empty`
      );
    }
    if (duplicates.length > 0) {
      reasons.push(`Duplicate number(s): ${duplicates.join(', ')}`);
    }
    if (outOfRange.length > 0) {
      reasons.push(`Invalid number(s): ${outOfRange.join(', ')}`);
    }
    if (conflicts.length > 0) {
      const conflictDescriptions = conflicts.map(
        (c) =>
          `${Math.min(c.numberA, c.numberB)} & ${Math.max(c.numberA, c.numberB)} (${c.direction})`
      );
      reasons.push(
        `Consecutive numbers touching: ${conflictDescriptions.join(', ')}`
      );
    }

    summaryMessage = reasons.join('. ') + '.';
  }

  return {
    isValid,
    allFilled,
    emptyCells,
    duplicates,
    conflicts,
    summaryMessage,
  };
}

function shuffleNumbers(nums: number[]): number[] {
  const copy = [...nums];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Backtracking solver that generates a valid solution for a NoNext graph.
 * Numbers run from 1 through the cell count. Optionally respects valid seeds.
 */
export function generateValidSolution(
  cells: CellNode[],
  seedPlacements?: BoardPlacements,
  randomize = false
): Record<CellId, number> | null {
  const board: Record<CellId, number | null> = {};
  const used = new Set<number>();

  for (const cell of cells) {
    const seedVal = seedPlacements?.[cell.id] ?? null;
    if (seedVal !== null) {
      if (seedVal < 1 || seedVal > cells.length || used.has(seedVal)) {
        return null;
      }
      board[cell.id] = seedVal;
      used.add(seedVal);
    } else {
      board[cell.id] = null;
    }
  }

  // Verify seed placements don't already violate adjacency
  if (checkNeighboringCells(cells, board).length > 0) {
    return null;
  }

  // Order unassigned cells by highest degree (MRV / most constrained first)
  const unassigned = cells
    .filter((c) => board[c.id] === null)
    .sort((a, b) => b.neighbors.length - a.neighbors.length);

  const candidatesBase = puzzleNumbersUpTo(cells.length);

  function backtrack(index: number): boolean {
    if (index === unassigned.length) {
      return true;
    }

    const cell = unassigned[index];
    const candidates = randomize
      ? shuffleNumbers(candidatesBase)
      : candidatesBase;

    for (const num of candidates) {
      if (used.has(num)) continue;

      let valid = true;
      for (const neighborId of cell.neighbors) {
        const neighborVal = board[neighborId];
        if (neighborVal !== null && isConsecutivePair(neighborVal, num)) {
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      board[cell.id] = num;
      used.add(num);

      if (backtrack(index + 1)) {
        return true;
      }

      board[cell.id] = null;
      used.delete(num);
    }

    return false;
  }

  if (!backtrack(0)) {
    return null;
  }

  return board as Record<CellId, number>;
}

/**
 * Counts all valid solutions for a NoNext graph using backtracking.
 * Numbers run from 1 through the cell count.
 */
export function countAllSolutions(cells: CellNode[]): number {
  const board: Record<CellId, number | null> = {};
  for (const cell of cells) board[cell.id] = null;

  const ordered = [...cells].sort(
    (a, b) => b.neighbors.length - a.neighbors.length
  );
  const used = new Set<number>();
  let count = 0;

  function backtrack(index: number): void {
    if (index === ordered.length) {
      count++;
      return;
    }

    const cell = ordered[index];
    const maxNumber = ordered.length;
    for (let num = 1; num <= maxNumber; num++) {
      if (used.has(num)) continue;

      let valid = true;
      for (const neighborId of cell.neighbors) {
        const neighborVal = board[neighborId];
        if (neighborVal !== null && isConsecutivePair(neighborVal, num)) {
          valid = false;
          break;
        }
      }
      if (!valid) continue;

      board[cell.id] = num;
      used.add(num);
      backtrack(index + 1);
      board[cell.id] = null;
      used.delete(num);
    }
  }

  backtrack(0);
  return count;
}

/**
 * Calculates final score, breakdown, and star rating.
 * - Base score: 100 points for a correct solution (0 if incorrect)
 * - Time bonus: up to 30 additional points proportional to remaining time
 * - No-hint bonus: +20 points when completed without hints
 */
export function calculateScore({
  isCorrect,
  timeRemaining,
  timeLimit,
  hintsUsed,
}: {
  isCorrect: boolean;
  timeRemaining: number;
  timeLimit: number;
  hintsUsed: number;
}): ScoreBreakdown {
  if (!isCorrect) {
    return {
      baseScore: 0,
      timeBonus: 0,
      noHintBonus: 0,
      totalScore: 0,
      stars: 0,
    };
  }

  const clampedRemaining = Math.max(0, Math.min(timeRemaining, timeLimit));
  const baseScore = 100;
  const timeBonus = Math.round((clampedRemaining / Math.max(1, timeLimit)) * 30);
  const noHintBonus = hintsUsed === 0 ? 20 : 0;
  const totalScore = baseScore + timeBonus + noHintBonus;

  // Half the clock left, with no hint, is 3 stars (45s on a 90s level, 30s on a 60s level).
  // About 22% left, or any no-hint clear, is 2 stars.
  const threeStarRemaining = Math.round(timeLimit * 0.5);
  const twoStarRemaining = Math.round((timeLimit * 20) / 90);

  let stars: 1 | 2 | 3 = 1;
  if (clampedRemaining >= threeStarRemaining && hintsUsed === 0) {
    stars = 3;
  } else if (clampedRemaining >= twoStarRemaining || hintsUsed === 0) {
    stars = 2;
  }

  return {
    baseScore,
    timeBonus,
    noHintBonus,
    totalScore,
    stars,
  };
}

/**
 * Creates an empty placement map for a level's cells.
 */
export function createEmptyPlacements(cells: CellNode[]): BoardPlacements {
  const placements: BoardPlacements = {};
  for (const cell of cells) {
    placements[cell.id] = null;
  }
  return placements;
}
