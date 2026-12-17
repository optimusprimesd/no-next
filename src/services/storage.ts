import { LEVELS } from '../data/levels';
import { LevelProgress, PersistedProgress } from '../types/game';

const STORAGE_KEY = 'nonext_progress_v1';

function createDefaultLevelProgress(): LevelProgress {
  return {
    completed: false,
    bestScore: 0,
    bestStars: 0,
    bestTimeSeconds: null,
    attempts: 0,
  };
}

export function createDefaultProgress(): PersistedProgress {
  const levels: Record<number, LevelProgress> = {};
  for (const level of LEVELS) {
    levels[level.id] = createDefaultLevelProgress();
  }
  return {
    levels,
    totalScore: 0,
  };
}

export function computeTotalScore(levels: Record<number, LevelProgress>): number {
  return Object.values(levels).reduce((sum, lvl) => sum + (lvl.bestScore || 0), 0);
}

export function loadProgress(): PersistedProgress {
  const defaults = createDefaultProgress();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedProgress>;
    const mergedLevels: Record<number, LevelProgress> = { ...defaults.levels };

    if (parsed.levels && typeof parsed.levels === 'object') {
      for (const level of LEVELS) {
        const saved = parsed.levels[level.id];
        if (saved && typeof saved === 'object') {
          mergedLevels[level.id] = {
            completed: Boolean(saved.completed),
            bestScore: typeof saved.bestScore === 'number' ? saved.bestScore : 0,
            bestStars:
              saved.bestStars === 1 || saved.bestStars === 2 || saved.bestStars === 3
                ? saved.bestStars
                : 0,
            bestTimeSeconds:
              typeof saved.bestTimeSeconds === 'number' ? saved.bestTimeSeconds : null,
            attempts: typeof saved.attempts === 'number' ? saved.attempts : 0,
          };
        }
      }
    }

    return {
      levels: mergedLevels,
      totalScore: computeTotalScore(mergedLevels),
    };
  } catch {
    return defaults;
  }
}

export function saveProgress(progress: PersistedProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota or private browsing errors gracefully
  }
}

export function clearProgress(): PersistedProgress {
  const fresh = createDefaultProgress();
  saveProgress(fresh);
  return fresh;
}
