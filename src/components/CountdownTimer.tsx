import React from 'react';
import { formatTimeMMSS } from '../hooks/useCountdownTimer';
import { AlertTriangleIcon, ClockIcon } from './Icons';

interface CountdownTimerProps {
  timeRemaining: number;
  timeLimit: number;
}

export const CountdownTimer: React.FC<CountdownTimerProps> = ({
  timeRemaining,
  timeLimit,
}) => {
  const isExpired = timeRemaining <= 0;
  const isCritical = timeRemaining > 0 && timeRemaining <= 10;
  const isWarning = timeRemaining > 10 && timeRemaining <= 30;

  const pct = Math.max(0, Math.min(100, (timeRemaining / timeLimit) * 100));

  const boxMod = isExpired
    ? 'timer-box--expired'
    : isCritical
      ? 'timer-box--critical'
      : isWarning
        ? 'timer-box--warning'
        : '';

  const fillMod =
    isExpired || isCritical
      ? 'timer-fill--critical'
      : isWarning
        ? 'timer-fill--warning'
        : '';

  return (
    <div
      className={`timer-box ${boxMod}`}
      role="timer"
      aria-live="polite"
      aria-label={`Time remaining ${formatTimeMMSS(timeRemaining)}`}
    >
      <div className="timer-top">
        <span className="timer-label">
          {isCritical || isWarning || isExpired ? (
            <AlertTriangleIcon size={14} />
          ) : (
            <ClockIcon size={14} />
          )}
          <span>
            {isExpired
              ? "Time's Up"
              : isCritical
                ? 'Final 10s!'
                : isWarning
                  ? '30s Warning'
                  : 'Time Left'}
          </span>
        </span>
        <span className="timer-digits">{formatTimeMMSS(timeRemaining)}</span>
      </div>
      <div className="timer-track">
        <div
          className={`timer-fill ${fillMod}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
};
