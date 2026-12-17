import { useEffect } from 'react';
import { GameStatus } from '../types/game';

/**
 * Independent 1-second interval timer hook.
 * Only ticks while a level is actively being played (or during wrong-answer review while time remains).
 */
export function useCountdownTimer(
  status: GameStatus,
  onTick: () => void
): void {
  const isActive = status === 'playing' || status === 'wrong';

  useEffect(() => {
    if (!isActive) return;

    const timerId = window.setInterval(() => {
      onTick();
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [isActive, onTick]);
}

export function formatTimeMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}
