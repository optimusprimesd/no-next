import { describe, expect, it } from 'vitest';
import {
  GENIUS_TIME_LIMIT_SECONDS,
  LEVEL_TIME_LIMIT_SECONDS,
  LEVELS,
  MAX_HINTS_PER_LEVEL,
  MAX_RETRIES_PER_GAME,
} from '../../data/levels';
import { formatTimeMMSS } from '../../hooks/useCountdownTimer';
import {
  buildAdjacencyGraph,
  calculateScore,
  checkAllCellsFilled,
  checkDuplicateNumbers,
  checkNeighboringCells,
  countAllSolutions,
  createEmptyPlacements,
  generateValidSolution,
  isConsecutivePair,
  validatePuzzle,
} from '../puzzleEngine';

describe('NoNext Puzzle Engine', () => {
  it('defines 15 playable levels: 5 core, 5 super, and 5 genius', () => {
    expect(LEVELS).toHaveLength(15);
    expect(LEVEL_TIME_LIMIT_SECONDS).toBe(90);
    expect(GENIUS_TIME_LIMIT_SECONDS).toBe(60);
    expect(MAX_RETRIES_PER_GAME).toBe(2);
    expect(MAX_HINTS_PER_LEVEL).toBe(1);

    for (const level of LEVELS) {
      const numberCount = level.tier === 'genius' ? 10 : 8;
      const timeLimit = level.tier === 'genius' ? 60 : 90;
      expect(level.cells).toHaveLength(numberCount);
      expect(level.timeLimitSeconds).toBe(timeLimit);

      const solution = generateValidSolution(level.cells);
      expect(solution).not.toBeNull();

      const validation = validatePuzzle(level.cells, solution!);
      expect(validation.isValid).toBe(true);
      expect(validation.conflicts).toHaveLength(0);
      expect(validation.duplicates).toHaveLength(0);
      expect(validation.emptyCells).toHaveLength(0);

      const placed = Object.values(solution!).sort((a, b) => a - b);
      expect(placed).toEqual(
        Array.from({ length: numberCount }, (_, index) => index + 1)
      );

      const totalSolutions = countAllSolutions(level.cells);
      expect(totalSolutions).toBe(level.solutionCount);
      expect(totalSolutions).toBeGreaterThan(0);
    }

    const coreLevels = LEVELS.filter((l) => l.tier === 'standard');
    const superLevels = LEVELS.filter((l) => l.tier === 'super');
    const geniusLevels = LEVELS.filter((l) => l.tier === 'genius');
    expect(coreLevels).toHaveLength(5);
    expect(superLevels).toHaveLength(5);
    expect(geniusLevels).toHaveLength(5);

    for (let i = 1; i < coreLevels.length; i++) {
      expect(coreLevels[i].solutionCount).toBeLessThan(
        coreLevels[i - 1].solutionCount
      );
    }
    for (const sl of superLevels) {
      expect(sl.solutionCount).toBeLessThanOrEqual(6);
    }
    expect(LEVELS[7].solutionCount).toBe(2);
    expect(LEVELS[8].solutionCount).toBe(2);
    expect(LEVELS[9].solutionCount).toBe(2);

    expect(geniusLevels.map((level) => level.solutionCount)).toEqual([
      12, 8, 6, 4, 2,
    ]);
    for (const level of geniusLevels) {
      expect(level.quantumLinks.length).toBe(4);
      expect(level.edgeCount).toBeGreaterThanOrEqual(25);
    }
  });

  it('rejects numbers above 8 on core levels and accepts 1–10 on genius levels', () => {
    const core = LEVELS[0];
    const overRange = checkDuplicateNumbers(core.cells, {
      ...createEmptyPlacements(core.cells),
      c1: 9,
      c2: 10,
    });
    expect(overRange.outOfRange).toEqual([9, 10]);

    const genius = LEVELS[10];
    const solved = generateValidSolution(genius.cells);
    expect(solved).not.toBeNull();
    expect(validatePuzzle(genius.cells, solved!).isValid).toBe(true);
    expect(Math.max(...Object.values(solved!))).toBe(10);
  });

  it('detects Quantum Link conflicts in Super Intelligent levels', () => {
    const level7 = LEVELS[6]; // Winged Cross has quantum link c3 <-> c6
    const board = {
      ...createEmptyPlacements(level7.cells),
      c3: 4,
      c6: 5,
    };
    const conflicts = checkNeighboringCells(level7.cells, board);
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].direction).toBe('quantum');
  });

  it('detects consecutive pairs accurately', () => {
    expect(isConsecutivePair(2, 3)).toBe(true);
    expect(isConsecutivePair(5, 4)).toBe(true);
    expect(isConsecutivePair(2, 4)).toBe(false);
    expect(isConsecutivePair(1, 8)).toBe(false);
  });

  it('detects horizontal, vertical, and diagonal conflicts', () => {
    const cells = buildAdjacencyGraph([
      { id: 'a', row: 0, col: 0 },
      { id: 'b', row: 0, col: 1 },
      { id: 'c', row: 1, col: 0 },
      { id: 'd', row: 1, col: 1 },
    ]);

    const conflicts = checkNeighboringCells(cells, {
      a: 2,
      b: 3, // horizontal with a (2 & 3)
      c: 6,
      d: 7, // horizontal with c (6 & 7)
    });
    expect(conflicts.some((cf) => cf.direction === 'horizontal')).toBe(true);

    const vertDiagConflicts = checkNeighboringCells(cells, {
      a: 1,
      b: 8,
      c: 2, // vertical with a (1 & 2)
      d: 7, // diagonal with a? no (1 & 7 ok), vertical with b (8 & 7), diagonal with b?
    });
    expect(vertDiagConflicts.some((cf) => cf.direction === 'vertical')).toBe(
      true
    );

    const diagOnly = checkNeighboringCells(cells, {
      a: 4,
      b: 7,
      c: 1,
      d: 5, // diagonal with a (4 & 5)
    });
    expect(diagOnly).toHaveLength(1);
    expect(diagOnly[0].direction).toBe('diagonal');
  });

  it('allows 1 & 8 and 2 & 4 as adjacent neighbors', () => {
    const cells = buildAdjacencyGraph([
      { id: 'a', row: 0, col: 0 },
      { id: 'b', row: 0, col: 1 },
      { id: 'c', row: 1, col: 1 },
    ]);

    const conflicts = checkNeighboringCells(cells, {
      a: 1,
      b: 8,
      c: 2, // adjacent to 8 (ok) and diagonal to 1 (CONFLICT!)
    });
    expect(conflicts).toHaveLength(1);
    expect(conflicts[0].direction).toBe('diagonal');

    const validAdjacent = checkNeighboringCells(cells, {
      a: 2,
      b: 4,
      c: 8,
    });
    expect(validAdjacent).toHaveLength(0);
  });

  it('checks empty cells and duplicate numbers', () => {
    const level1 = LEVELS[0];
    const emptyBoard = createEmptyPlacements(level1.cells);
    const fillCheck = checkAllCellsFilled(level1.cells, emptyBoard);
    expect(fillCheck.allFilled).toBe(false);
    expect(fillCheck.emptyCells).toHaveLength(8);

    const dupBoard = {
      ...emptyBoard,
      c1: 3,
      c2: 3,
    };
    const dupCheck = checkDuplicateNumbers(level1.cells, dupBoard);
    expect(dupCheck.hasDuplicates).toBe(true);
    expect(dupCheck.duplicates).toEqual([3]);
  });

  it('calculates score and stars correctly for 90s levels', () => {
    const wrong = calculateScore({
      isCorrect: false,
      timeRemaining: 70,
      timeLimit: 90,
      hintsUsed: 0,
    });
    expect(wrong.totalScore).toBe(0);
    expect(wrong.stars).toBe(0);

    const perfect = calculateScore({
      isCorrect: true,
      timeRemaining: 90,
      timeLimit: 90,
      hintsUsed: 0,
    });
    expect(perfect.baseScore).toBe(100);
    expect(perfect.timeBonus).toBe(30);
    expect(perfect.noHintBonus).toBe(20);
    expect(perfect.totalScore).toBe(150);
    expect(perfect.stars).toBe(3);

    const withHint = calculateScore({
      isCorrect: true,
      timeRemaining: 45,
      timeLimit: 90,
      hintsUsed: 1,
    });
    expect(withHint.baseScore).toBe(100);
    expect(withHint.timeBonus).toBe(15);
    expect(withHint.noHintBonus).toBe(0);
    expect(withHint.totalScore).toBe(115);
    expect(withHint.stars).toBe(2);

    const buzzerBeater = calculateScore({
      isCorrect: true,
      timeRemaining: 5,
      timeLimit: 90,
      hintsUsed: 1,
    });
    expect(buzzerBeater.stars).toBe(1);
    expect(buzzerBeater.noHintBonus).toBe(0);

    const geniusPerfect = calculateScore({
      isCorrect: true,
      timeRemaining: 30,
      timeLimit: 60,
      hintsUsed: 0,
    });
    expect(geniusPerfect.stars).toBe(3);
    expect(geniusPerfect.timeBonus).toBe(15);
    expect(geniusPerfect.totalScore).toBe(135);

    const geniusJustUnder = calculateScore({
      isCorrect: true,
      timeRemaining: 29,
      timeLimit: 60,
      hintsUsed: 0,
    });
    expect(geniusJustUnder.stars).toBe(2);
  });

  it('generates valid completions from valid partial seed placements and rejects conflicting seeds', () => {
    const level5 = LEVELS[4]; // Classic Cross
    const validSeed = {
      ...createEmptyPlacements(level5.cells),
      c4: 1, // central hub
    };
    const completion = generateValidSolution(level5.cells, validSeed, true);
    expect(completion).not.toBeNull();
    expect(completion!.c4).toBe(1);
    expect(validatePuzzle(level5.cells, completion!).isValid).toBe(true);

    const conflictingSeed = {
      ...createEmptyPlacements(level5.cells),
      c4: 3,
      c5: 4, // adjacent center hubs with consecutive numbers
    };
    expect(generateValidSolution(level5.cells, conflictingSeed)).toBeNull();
  });

  it('formats countdown timer in MM:SS', () => {
    expect(formatTimeMMSS(90)).toBe('01:30');
    expect(formatTimeMMSS(30)).toBe('00:30');
    expect(formatTimeMMSS(9)).toBe('00:09');
    expect(formatTimeMMSS(0)).toBe('00:00');
  });
});
