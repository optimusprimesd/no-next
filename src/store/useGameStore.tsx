import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  getLevelById,
  LEVEL_TIME_LIMIT_SECONDS,
  MAX_HINTS_PER_LEVEL,
  MAX_RETRIES_PER_GAME,
} from '../data/levels';
import {
  calculateScore,
  checkNeighboringCells,
  createEmptyPlacements,
  generateValidSolution,
  validatePuzzle,
} from '../engine/puzzleEngine';
import {
  clearProgress,
  computeTotalScore,
  loadProgress,
  saveProgress,
} from '../services/storage';
import {
  BoardPlacements,
  CellId,
  GameStatus,
  PersistedProgress,
  ScoreBreakdown,
  ValidationResult,
} from '../types/game';

export type AppScreen = 'home' | 'game';

interface GameContextValue {
  screen: AppScreen;
  currentLevelId: number;
  placements: BoardPlacements;
  status: GameStatus;
  timeRemaining: number;
  retriesRemaining: number;
  hintsUsed: number;
  hintMessage: string | null;
  lastPlacedCellId: CellId | null;
  hintedCellId: CellId | null;
  validationResult: ValidationResult | null;
  scoreBreakdown: ScoreBreakdown | null;
  revealedSolution: Record<CellId, number> | null;
  progress: PersistedProgress;

  goHome: () => void;
  startLevel: (levelId: number) => void;
  resetLevel: () => void;
  tickTimer: () => void;
  dismissWrongModal: () => void;

  placeNumberFromTray: (cellId: CellId, num: number) => void;
  moveOrSwapCell: (fromCellId: CellId, toCellId: CellId) => void;
  removeNumberToTray: (cellId: CellId) => void;
  triggerHint: () => void;
  resetAllProgress: () => void;
}

interface InternalGameState {
  screen: AppScreen;
  currentLevelId: number;
  placements: BoardPlacements;
  status: GameStatus;
  timeRemaining: number;
  retriesRemaining: number;
  hintsUsed: number;
  hintMessage: string | null;
  lastPlacedCellId: CellId | null;
  hintedCellId: CellId | null;
  validationResult: ValidationResult | null;
  scoreBreakdown: ScoreBreakdown | null;
  revealedSolution: Record<CellId, number> | null;
  progress: PersistedProgress;
}

const initialLevel = getLevelById(1);

function evaluateBoard(
  prev: InternalGameState,
  nextPlacements: BoardPlacements,
  extra: Partial<InternalGameState> = {}
): InternalGameState {
  const level = getLevelById(prev.currentLevelId);
  const validation = validatePuzzle(level.cells, nextPlacements);

  if (!validation.allFilled) {
    return {
      ...prev,
      ...extra,
      placements: nextPlacements,
      validationResult: validation,
      status: 'playing',
    };
  }

  const nextHintsUsed = extra.hintsUsed ?? prev.hintsUsed;

  if (validation.isValid) {
    const breakdown = calculateScore({
      isCorrect: true,
      timeRemaining: prev.timeRemaining,
      timeLimit: level.timeLimitSeconds,
      hintsUsed: nextHintsUsed,
    });
    const elapsedSeconds = Math.max(1, level.timeLimitSeconds - prev.timeRemaining);
    const prevLevel = prev.progress.levels[level.id];

    const updatedLevel = {
      completed: true,
      bestScore: Math.max(prevLevel?.bestScore ?? 0, breakdown.totalScore),
      bestStars: Math.max(prevLevel?.bestStars ?? 0, breakdown.stars) as
        | 0
        | 1
        | 2
        | 3,
      bestTimeSeconds:
        prevLevel?.bestTimeSeconds === null ||
        prevLevel?.bestTimeSeconds === undefined
          ? elapsedSeconds
          : Math.min(prevLevel.bestTimeSeconds, elapsedSeconds),
      attempts: (prevLevel?.attempts ?? 0) + 1,
    };

    const nextLevels = {
      ...prev.progress.levels,
      [level.id]: updatedLevel,
    };
    const nextProgress: PersistedProgress = {
      levels: nextLevels,
      totalScore: computeTotalScore(nextLevels),
    };
    saveProgress(nextProgress);

    return {
      ...prev,
      ...extra,
      placements: nextPlacements,
      validationResult: validation,
      scoreBreakdown: breakdown,
      status: 'won',
      hintMessage: null,
      progress: nextProgress,
    };
  }

  // Every cell is filled, but the placement is invalid.
  const prevLevel = prev.progress.levels[level.id];
  const nextLevels = {
    ...prev.progress.levels,
    [level.id]: {
      ...prevLevel,
      attempts: (prevLevel?.attempts ?? 0) + 1,
    },
  };
  const nextProgress: PersistedProgress = {
    levels: nextLevels,
    totalScore: computeTotalScore(nextLevels),
  };
  saveProgress(nextProgress);

  return {
    ...prev,
    ...extra,
    placements: nextPlacements,
    validationResult: validation,
    scoreBreakdown: calculateScore({
      isCorrect: false,
      timeRemaining: prev.timeRemaining,
      timeLimit: level.timeLimitSeconds,
      hintsUsed: nextHintsUsed,
    }),
    status: 'wrong',
    hintMessage: null,
    progress: nextProgress,
  };
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<InternalGameState>(() => ({
    screen: 'home',
    currentLevelId: 1,
    placements: createEmptyPlacements(initialLevel.cells),
    status: 'idle',
    timeRemaining: LEVEL_TIME_LIMIT_SECONDS,
    retriesRemaining: MAX_RETRIES_PER_GAME,
    hintsUsed: 0,
    hintMessage: null,
    lastPlacedCellId: null,
    hintedCellId: null,
    validationResult: null,
    scoreBreakdown: null,
    revealedSolution: null,
    progress: loadProgress(),
  }));

  const goHome = useCallback(() => {
    window.scrollTo(0, 0);
    setState((prev) => ({
      ...prev,
      screen: 'home',
      status: 'idle',
      hintMessage: null,
      validationResult: null,
      revealedSolution: null,
    }));
  }, []);

  const startLevel = useCallback((levelId: number) => {
    window.scrollTo(0, 0);
    const level = getLevelById(levelId);
    setState((prev) => ({
      ...prev,
      screen: 'game',
      currentLevelId: level.id,
      placements: createEmptyPlacements(level.cells),
      status: 'playing',
      timeRemaining: level.timeLimitSeconds,
      retriesRemaining: MAX_RETRIES_PER_GAME,
      hintsUsed: 0,
      hintMessage: null,
      lastPlacedCellId: null,
      hintedCellId: null,
      validationResult: null,
      scoreBreakdown: null,
      revealedSolution: null,
    }));
  }, []);

  const resetLevel = useCallback(() => {
    setState((prev) => {
      if (prev.retriesRemaining <= 0) {
        return prev;
      }
      const level = getLevelById(prev.currentLevelId);
      return {
        ...prev,
        placements: createEmptyPlacements(level.cells),
        status: 'playing',
        timeRemaining: level.timeLimitSeconds,
        retriesRemaining: prev.retriesRemaining - 1,
        hintMessage: null,
        lastPlacedCellId: null,
        hintedCellId: null,
        validationResult: null,
        scoreBreakdown: null,
        revealedSolution: null,
      };
    });
  }, []);

  const tickTimer = useCallback(() => {
    setState((prev) => {
      if (prev.status !== 'playing' && prev.status !== 'wrong') {
        return prev;
      }

      if (prev.timeRemaining <= 1) {
        const level = getLevelById(prev.currentLevelId);
        const validation = validatePuzzle(level.cells, prev.placements);

        return {
          ...prev,
          timeRemaining: 0,
          status: 'timeout',
          validationResult: validation,
          scoreBreakdown: calculateScore({
            isCorrect: false,
            timeRemaining: 0,
            timeLimit: level.timeLimitSeconds,
            hintsUsed: prev.hintsUsed,
          }),
          revealedSolution: null,
          hintMessage: null,
          hintedCellId: null,
        };
      }

      return {
        ...prev,
        timeRemaining: prev.timeRemaining - 1,
      };
    });
  }, []);

  const dismissWrongModal = useCallback(() => {
    setState((prev) => {
      if (prev.status === 'wrong' && prev.timeRemaining > 0) {
        return { ...prev, status: 'playing' };
      }
      return prev;
    });
  }, []);

  const placeNumberFromTray = useCallback((cellId: CellId, num: number) => {
    setState((prev) => {
      if (
        prev.status === 'won' ||
        prev.status === 'timeout' ||
        prev.timeRemaining <= 0
      ) {
        return prev;
      }
      const level = getLevelById(prev.currentLevelId);
      if (num < 1 || num > level.cells.length) return prev;

      const nextPlacements = { ...prev.placements };
      // Enforce uniqueness: remove this number from any previous cell
      for (const key of Object.keys(nextPlacements)) {
        if (nextPlacements[key] === num) {
          nextPlacements[key] = null;
        }
      }
      nextPlacements[cellId] = num;

      return evaluateBoard(prev, nextPlacements, {
        lastPlacedCellId: cellId,
        hintedCellId: null,
        hintMessage: null,
      });
    });
  }, []);

  const moveOrSwapCell = useCallback((fromCellId: CellId, toCellId: CellId) => {
    setState((prev) => {
      if (
        prev.status === 'won' ||
        prev.status === 'timeout' ||
        prev.timeRemaining <= 0
      ) {
        return prev;
      }
      if (fromCellId === toCellId) return prev;

      const fromVal = prev.placements[fromCellId];
      if (fromVal === null || fromVal === undefined) return prev;

      const toVal = prev.placements[toCellId] ?? null;
      const nextPlacements: BoardPlacements = {
        ...prev.placements,
        [toCellId]: fromVal,
        [fromCellId]: toVal,
      };

      return evaluateBoard(prev, nextPlacements, {
        lastPlacedCellId: toCellId,
        hintedCellId: null,
        hintMessage: null,
      });
    });
  }, []);

  const removeNumberToTray = useCallback((cellId: CellId) => {
    setState((prev) => {
      if (
        prev.status === 'won' ||
        prev.status === 'timeout' ||
        prev.timeRemaining <= 0
      ) {
        return prev;
      }
      if (prev.placements[cellId] === null) return prev;

      const nextPlacements: BoardPlacements = {
        ...prev.placements,
        [cellId]: null,
      };
      const level = getLevelById(prev.currentLevelId);
      const validation = validatePuzzle(level.cells, nextPlacements);

      return {
        ...prev,
        placements: nextPlacements,
        validationResult: validation,
        status: 'playing',
        lastPlacedCellId: null,
        hintedCellId: null,
        hintMessage: null,
      };
    });
  }, []);

  const triggerHint = useCallback(() => {
    setState((prev) => {
      if (
        prev.status === 'won' ||
        prev.status === 'timeout' ||
        prev.timeRemaining <= 0 ||
        prev.hintsUsed >= MAX_HINTS_PER_LEVEL
      ) {
        return prev;
      }

      const level = getLevelById(prev.currentLevelId);
      const liveConflicts = checkNeighboringCells(level.cells, prev.placements);

      if (liveConflicts.length > 0) {
        const c = liveConflicts[0];
        return {
          ...prev,
          hintMessage: `Resolve conflict first: ${c.numberA} and ${c.numberB} are touching (${c.direction}).`,
        };
      }

      const completion = generateValidSolution(
        level.cells,
        prev.placements,
        true
      );

      if (completion) {
        const emptyCells = level.cells
          .filter((c) => prev.placements[c.id] === null)
          .sort((a, b) => b.neighbors.length - a.neighbors.length);

        if (emptyCells.length === 0) return prev;
        const targetCell = emptyCells[0];
        const suggestedNum = completion[targetCell.id];

        const nextPlacements: BoardPlacements = {
          ...prev.placements,
          [targetCell.id]: suggestedNum,
        };

        return evaluateBoard(prev, nextPlacements, {
          hintsUsed: prev.hintsUsed + 1,
          hintedCellId: targetCell.id,
          lastPlacedCellId: targetCell.id,
          hintMessage: `Hint placed ${suggestedNum} (0/${MAX_HINTS_PER_LEVEL} hints left).`,
        });
      }

      // Dead-end detection when no immediate conflicts exist
      const placedCells = level.cells.filter(
        (c) => prev.placements[c.id] !== null
      );
      let culpritNum: number | null = null;
      for (const candidate of placedCells) {
        const withoutCandidate: BoardPlacements = {
          ...prev.placements,
          [candidate.id]: null,
        };
        if (generateValidSolution(level.cells, withoutCandidate, false)) {
          culpritNum = prev.placements[candidate.id];
          break;
        }
      }

      return {
        ...prev,
        hintsUsed: prev.hintsUsed + 1,
        hintMessage: culpritNum
          ? `Dead end hint: moving ${culpritNum} opens up a valid solution.`
          : 'Current placement combination has no valid completion. Try swapping or clearing a tile.',
      };
    });
  }, []);

  const resetAllProgress = useCallback(() => {
    const fresh = clearProgress();
    setState((prev) => ({
      ...prev,
      progress: fresh,
    }));
  }, []);

  return (
    <GameContext.Provider
      value={{
        ...state,
        goHome,
        startLevel,
        resetLevel,
        tickTimer,
        dismissWrongModal,
        placeNumberFromTray,
        moveOrSwapCell,
        removeNumberToTray,
        triggerHint,
        resetAllProgress,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGameStore(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) {
    throw new Error('useGameStore must be used inside a GameProvider');
  }
  return ctx;
}
