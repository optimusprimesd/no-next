import React, { useState } from 'react';
import { LEVELS } from '../data/levels';
import { formatTimeMMSS } from '../hooks/useCountdownTimer';
import { useGameStore } from '../store/useGameStore';
import { LevelConfig } from '../types/game';
import {
  HelpCircleIcon,
  PlayIcon,
  RotateCcwIcon,
  StarIcon,
  TrophyIcon,
} from './Icons';
import { LevelMiniPreview } from './LevelMiniPreview';
import { Logo } from './Logo';

export const HomeScreen: React.FC = () => {
  const { progress, startLevel, resetAllProgress } = useGameStore();
  const [confirmReset, setConfirmReset] = useState(false);

  const completedCount = LEVELS.filter(
    (lvl) => progress.levels[lvl.id]?.completed
  ).length;
  const totalStars = LEVELS.reduce(
    (sum, lvl) => sum + (progress.levels[lvl.id]?.bestStars ?? 0),
    0
  );
  const highestSingleLevelScore = LEVELS.reduce(
    (max, lvl) => Math.max(max, progress.levels[lvl.id]?.bestScore ?? 0),
    0
  );

  const nextRecommendedLevel =
    LEVELS.find((lvl) => !progress.levels[lvl.id]?.completed)?.id ?? 1;

  const standardLevels = LEVELS.filter((l) => l.tier === 'standard');
  const superLevels = LEVELS.filter((l) => l.tier === 'super');
  const geniusLevels = LEVELS.filter((l) => l.tier === 'genius');

  const renderLevelCard = (level: LevelConfig) => {
    const lvlProgress = progress.levels[level.id];
    const bestScore = lvlProgress?.bestScore ?? 0;
    const bestStars = lvlProgress?.bestStars ?? 0;
    const bestTime = lvlProgress?.bestTimeSeconds;
    const completed = lvlProgress?.completed ?? false;
    const diffKey = level.difficulty.replace(/\s+/g, '');

    return (
      <article
        key={level.id}
        className={`panel-card level-card ${
          level.tier === 'super'
            ? 'level-card--super'
            : level.tier === 'genius'
              ? 'level-card--genius'
              : ''
        }`}
      >
        <div>
          <div className="level-card-top">
            <div>
              <div className="level-num">Level {level.id}</div>
              <h4 className="level-name">{level.name}</h4>
            </div>
            <span className={`difficulty-pill diff-${diffKey}`}>
              {level.difficulty}
            </span>
          </div>

          <p
            style={{
              margin: '8px 0 10px',
              fontSize: '0.82rem',
              color: 'var(--text-400)',
              lineHeight: 1.45,
            }}
          >
            {level.description}
          </p>

          <LevelMiniPreview level={level} highlightCompleted={completed} />

          {level.tier === 'genius' ? (
            <div className="genius-badge">
              <span>1–10</span>
              <span>· {level.timeLimitSeconds}s</span>
              <span>
                · {level.quantumLinks.length} Quantum Link
                {level.quantumLinks.length === 1 ? '' : 's'}
              </span>
              <span>· {level.solutionCount} solutions</span>
            </div>
          ) : (
            level.quantumLinks.length > 0 && (
              <div className="quantum-badge">
                <span>
                  ⚡ {level.quantumLinks.length} Quantum Link
                  {level.quantumLinks.length > 1 ? 's' : ''}
                </span>
                <span>· {level.solutionCount} solutions</span>
              </div>
            )
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="level-meta">
            <div className="stars-row" aria-label={`${bestStars} of 3 stars`}>
              {[1, 2, 3].map((s) => (
                <StarIcon
                  key={s}
                  size={15}
                  filled={s <= bestStars}
                  className={s <= bestStars ? 'star-filled' : 'star-empty'}
                />
              ))}
            </div>
            <span>
              {bestScore > 0 ? `Best: ${bestScore} pts` : 'Not cleared'}
              {bestTime !== null && bestTime !== undefined
                ? ` · ${formatTimeMMSS(bestTime)}`
                : ''}
            </span>
          </div>

          <button
            type="button"
            className={`btn ${
              level.id === nextRecommendedLevel
                ? 'btn-primary'
                : 'btn-secondary'
            }`}
            onClick={() => startLevel(level.id)}
          >
            <PlayIcon size={14} />
            {completed ? 'Replay Level' : 'Start Level'}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="screen">
      <header className="app-bar home-header">
        <Logo compact />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {progress.totalScore > 0 && !confirmReset && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcwIcon size={15} />
              Reset Scores
            </button>
          )}
          {confirmReset && (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-danger-ghost"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                }}
              >
                Confirm Reset
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmReset(false)}
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </header>

      <div className="screen-scroll">
      {/* Hero Section */}
      <section className="panel-card home-hero">
        <div className="hero-copy">
          <div className="hero-badge">15-Level Logic Challenge</div>
          <h2 className="hero-heading">
            Place every number. Never let consecutive numbers touch.
          </h2>
          <p className="hero-subtext">
            Ten grids use 1–8 with a 90-second clock. Genius Mode adds five
            10-number lattices, a 60-second clock, and only a handful of valid
            arrangements. Every level allows 2 retries and 1 hint.
          </p>
        </div>

        <div className="stats-strip" aria-label="Player statistics">
          <div className="stat-box">
            <div className="stat-label">Total Score</div>
            <div className="stat-value">{progress.totalScore}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Best Score</div>
            <div className="stat-value">{highestSingleLevelScore}</div>
          </div>
          <div className="stat-box">
            <div className="stat-label">Cleared</div>
            <div className="stat-value">{completedCount}/{LEVELS.length}</div>
          </div>
        </div>
      </section>

      {/* Standard Levels (1-5) */}
      <section aria-labelledby="levels-heading">
        <div className="section-header">
          <h3 id="levels-heading" className="section-title">
            <TrophyIcon size={19} />
            Core Levels (1–5)
          </h3>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-400)' }}>
            Stars Earned: <strong style={{ color: 'var(--amber-300)' }}>{totalStars}/{LEVELS.length * 3}</strong>
          </span>
        </div>

        <div className="levels-grid">{standardLevels.map(renderLevelCard)}</div>
      </section>

      {/* Super Intelligent Levels (6-10) */}
      <section aria-labelledby="super-levels-heading">
        <div className="section-header">
          <h3 id="super-levels-heading" className="section-title">
            <span className="super-tier-banner">⚡ Super Intelligent Tier (Levels 6–10)</span>
          </h3>
          <span style={{ fontSize: '0.82rem', color: '#d8b4fe' }}>
            2–6 valid permutations · Quantum Link constraints
          </span>
        </div>

        <div className="levels-grid">{superLevels.map(renderLevelCard)}</div>
      </section>

      <section aria-labelledby="genius-levels-heading">
        <div className="section-header">
          <h3 id="genius-levels-heading" className="section-title">
            <span className="genius-tier-banner">
              Genius Mode (Levels 11–15)
            </span>
          </h3>
          <span style={{ fontSize: '0.82rem', color: '#fcd34d' }}>
            Numbers 1–10 · 60-second timer · 2–12 valid arrangements
          </span>
        </div>

        <div className="levels-grid">{geniusLevels.map(renderLevelCard)}</div>
      </section>

      {/* How to Play */}
      <section className="panel-card howto-card" aria-labelledby="howto-heading">
        <h3 id="howto-heading" className="section-title">
          <HelpCircleIcon size={19} />
          How to Play NoNext
        </h3>
        <div className="howto-grid">
          <div className="howto-item">
            <h4>1. Fill Every Cell Once</h4>
            <p>
              Drag each number from the tray into the grid. Core and Super levels use <strong>1–8</strong>. Genius Mode uses <strong>1–10</strong>. Every number is used once. Drag between cells to move or swap.
            </p>
          </div>
          <div className="howto-item">
            <h4>2. Avoid Consecutive Neighbors</h4>
            <p>
              Numbers differing by <strong>1</strong> cannot touch horizontally, vertically, diagonally, or across <strong>Quantum Links</strong>.
            </p>
            <div className="example-chips">
              <span className="example-chip example-chip--bad">2 &amp; 3 ✕</span>
              <span className="example-chip example-chip--bad">4 &amp; 5 ✕</span>
              <span className="example-chip example-chip--ok">2 &amp; 4 ✓</span>
              <span className="example-chip example-chip--ok">1 &amp; 8 ✓</span>
            </div>
          </div>
          <div className="howto-item">
            <h4>3. Beat the Clock</h4>
            <p>
              Core and Super levels give you <strong>90 seconds</strong>. Genius Mode gives you <strong>60 seconds</strong>. Every level allows <strong>2 retries</strong> and <strong>1 hint</strong>. Earn <strong>100 pts</strong>, up to <strong>+30 speed bonus</strong>, and <strong>+20 no-hint bonus</strong>.
            </p>
          </div>
        </div>
      </section>
      </div>

      <footer className="play-dock">
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => startLevel(nextRecommendedLevel)}
        >
          <PlayIcon size={16} />
          Play Level {nextRecommendedLevel}
        </button>
      </footer>
    </div>
  );
};
