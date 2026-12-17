import React from 'react';
import { playSound } from '../audio/sounds';
import { LEVELS } from '../data/levels';
import { formatTimeMMSS } from '../hooks/useCountdownTimer';
import {
  GameStatus,
  LevelConfig,
  ScoreBreakdown,
  ValidationResult,
} from '../types/game';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  ClockIcon,
  RotateCcwIcon,
  StarIcon,
  XCircleIcon,
} from './Icons';
interface ResultModalProps {
  status: GameStatus;
  level: LevelConfig;
  timeRemaining: number;
  retriesRemaining: number;
  hintsUsed: number;
  validationResult: ValidationResult | null;
  scoreBreakdown: ScoreBreakdown | null;
  onNextLevel: () => void;
  onRetry: () => void;
  onDismissWrong: () => void;
  onExit: () => void;
}

export const ResultModal: React.FC<ResultModalProps> = ({
  status,
  level,
  timeRemaining,
  retriesRemaining,
  hintsUsed,
  validationResult,
  scoreBreakdown,
  onNextLevel,
  onRetry,
  onDismissWrong,
  onExit,
}) => {
  if (status !== 'won' && status !== 'wrong' && status !== 'timeout') {
    return null;
  }

  const hasNextLevel = level.id < LEVELS.length;
  const elapsedSeconds = Math.max(1, level.timeLimitSeconds - timeRemaining);

  if (status === 'won') {
    const stars = scoreBreakdown?.stars ?? 1;
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <div className="modal-card">
          <div className="sheet-handle" aria-hidden="true" />
          <div className="modal-icon-badge modal-icon-badge--won">
            <CheckCircleIcon size={30} />
          </div>

          <h2 id="result-title" className="modal-title">
            Congratulations! Puzzle Solved!
          </h2>
          <p className="modal-subtitle">
            Level {level.id} ({level.name}) cleared in{' '}
            <strong style={{ color: '#67e8f9' }}>
              {formatTimeMMSS(elapsedSeconds)}
            </strong>
          </p>

          <div
            className="stars-row"
            style={{ justifyContent: 'center', marginBottom: 16, gap: 8 }}
            aria-label={`Earned ${stars} out of 3 stars`}
          >
            {[1, 2, 3].map((idx) => (
              <StarIcon
                key={idx}
                size={28}
                filled={idx <= stars}
                className={idx <= stars ? 'star-filled' : 'star-empty'}
              />
            ))}
          </div>

          {scoreBreakdown && (
            <div className="score-breakdown">
              <div className="score-row">
                <span>Correct Solution</span>
                <span>+{scoreBreakdown.baseScore} pts</span>
              </div>
              <div className="score-row">
                <span>Time Bonus ({formatTimeMMSS(timeRemaining)} left)</span>
                <span>+{scoreBreakdown.timeBonus} pts</span>
              </div>
              <div className="score-row">
                <span>
                  No-Hint Bonus {hintsUsed > 0 ? `(${hintsUsed} hint used)` : ''}
                </span>
                <span>+{scoreBreakdown.noHintBonus} pts</span>
              </div>
              <div className="score-row score-row--total">
                <span>Total Score</span>
                <span>{scoreBreakdown.totalScore} pts</span>
              </div>
            </div>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              data-sound="silent"
              onClick={() => {
                playSound('reset');
                onRetry();
              }}
              disabled={retriesRemaining <= 0}
            >
              <RotateCcwIcon size={16} />
              Replay ({retriesRemaining} left)
            </button>
            {hasNextLevel ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onNextLevel}
              >
                Next Level
                <ArrowRightIcon size={16} />
              </button>
            ) : (
              <button type="button" className="btn btn-primary" onClick={onExit}>
                All Levels Done
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (status === 'wrong') {
    const conflicts = validationResult?.conflicts ?? [];
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title">
        <div className="modal-card modal-card--error">
          <div className="sheet-handle" aria-hidden="true" />
          <div className="modal-icon-badge modal-icon-badge--wrong">
            <XCircleIcon size={30} />
          </div>

          <h2 id="result-title" className="modal-title">
            Oops! That's not quite right!
          </h2>
          <p className="modal-subtitle">
            Consecutive numbers are touching. Conflicting cells are highlighted in red on the grid.
          </p>

          {conflicts.length > 0 && (
            <ul className="conflicts-list">
              {conflicts.map((c, idx) => (
                <li key={`${c.cellA}-${c.cellB}-${idx}`}>
                  • <strong>{Math.min(c.numberA, c.numberB)}</strong> and{' '}
                  <strong>{Math.max(c.numberA, c.numberB)}</strong> are touching (
                  {c.direction})
                </li>
              ))}
            </ul>
          )}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              data-sound="silent"
              onClick={() => {
                playSound('reset');
                onRetry();
              }}
              disabled={retriesRemaining <= 0}
            >
              <RotateCcwIcon size={16} />
              Reset Grid ({retriesRemaining} left)
            </button>
            {timeRemaining > 0 && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={onDismissWrong}
              >
                Keep Trying ({formatTimeMMSS(timeRemaining)})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // status === 'timeout'
  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-title">
      <div className="modal-card modal-card--error">
        <div className="sheet-handle" aria-hidden="true" />
        <div className="modal-icon-badge modal-icon-badge--wrong">
          <ClockIcon size={30} />
        </div>

        <h2 id="result-title" className="modal-title">
          Time's Up!
        </h2>
        <p className="modal-subtitle">
          The {level.timeLimitSeconds}-second timer expired.
          {retriesRemaining > 0
            ? ' Retry the level to try again.'
            : ' No retries remaining for this game.'}
        </p>

        <div className="modal-actions">
          <button type="button" className="btn btn-ghost" onClick={onExit}>
            Main Menu
          </button>
          <button
            type="button"
            className="btn btn-primary"
            data-sound="silent"
            onClick={() => {
              playSound('reset');
              onRetry();
            }}
            disabled={retriesRemaining <= 0}
          >
            <RotateCcwIcon size={16} />
            {retriesRemaining > 0
              ? `Retry Level (${retriesRemaining} left)`
              : 'No Retries Left'}
          </button>
        </div>
      </div>
    </div>
  );
};
