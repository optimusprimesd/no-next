import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  getLevelById,
  LEVELS,
  MAX_HINTS_PER_LEVEL,
} from '../data/levels';
import { playSound } from '../audio/sounds';
import { checkNeighboringCells, puzzleNumbersUpTo } from '../engine/puzzleEngine';
import { useCountdownTimer } from '../hooks/useCountdownTimer';
import { DragOrigin, usePointerDrag } from '../hooks/usePointerDrag';
import { useGameStore } from '../store/useGameStore';
import { CountdownTimer } from './CountdownTimer';
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  LightbulbIcon,
  RotateCcwIcon,
} from './Icons';
import { NumberTray } from './NumberTray';
import { PuzzleGrid } from './PuzzleGrid';
import { ResultModal } from './ResultModal';

export const GameScreen: React.FC = () => {
  const {
    currentLevelId,
    placements,
    status,
    timeRemaining,
    retriesRemaining,
    hintsUsed,
    hintMessage,
    hintedCellId,
    validationResult,
    scoreBreakdown,
    goHome,
    startLevel,
    resetLevel,
    tickTimer,
    dismissWrongModal,
    placeNumberFromTray,
    moveOrSwapCell,
    removeNumberToTray,
    triggerHint,
  } = useGameStore();

  const [selectedTapNumber, setSelectedTapNumber] = useState<number | null>(null);

  const level = getLevelById(currentLevelId);
  const isLocked = status === 'won' || status === 'timeout' || timeRemaining <= 0;
  const timeIsOver = status === 'timeout' || timeRemaining <= 0;

  const audioSnapshot = useRef<{
    status: typeof status;
    placements: typeof placements;
    hintsUsed: number;
    retriesRemaining: number;
    levelId: number;
  } | null>(null);

  useEffect(() => {
    const previous = audioSnapshot.current;
    audioSnapshot.current = {
      status,
      placements,
      hintsUsed,
      retriesRemaining,
      levelId: currentLevelId,
    };
    if (!previous || previous.levelId !== currentLevelId) return;

    if (status === 'timeout' && previous.status !== 'timeout') {
      playSound('timeup');
      return;
    }

    if (
      hintsUsed !== previous.hintsUsed ||
      retriesRemaining !== previous.retriesRemaining ||
      placements === previous.placements
    ) {
      return;
    }

    if (status !== 'playing' && status !== 'wrong' && status !== 'won') return;

    const changedIds = level.cells
      .filter(
        (cell) =>
          previous.placements[cell.id] !== placements[cell.id] &&
          placements[cell.id] != null
      )
      .map((cell) => cell.id);
    if (changedIds.length === 0) return;

    const conflicts = checkNeighboringCells(level.cells, placements);
    const touchedConflict = conflicts.some(
      (conflict) =>
        changedIds.includes(conflict.cellA) || changedIds.includes(conflict.cellB)
    );
    playSound(touchedConflict ? 'wrong' : 'place');
  }, [
    status,
    placements,
    hintsUsed,
    retriesRemaining,
    currentLevelId,
    level.cells,
  ]);

  useCountdownTimer(status, tickTimer);

  // Clear tap selection if level changes, resets, or ends
  useEffect(() => {
    setSelectedTapNumber(null);
  }, [currentLevelId, isLocked]);

  const filledCount = level.cells.filter(
    (c) => placements[c.id] !== null && placements[c.id] !== undefined
  ).length;

  const liveConflicts = checkNeighboringCells(level.cells, placements);

  const handleDropOnCell = useCallback(
    (origin: DragOrigin, targetCellId: string) => {
      setSelectedTapNumber(null);
      if (origin.type === 'tray') {
        placeNumberFromTray(targetCellId, origin.value);
      } else {
        moveOrSwapCell(origin.cellId, targetCellId);
      }
    },
    [placeNumberFromTray, moveOrSwapCell]
  );

  const handleDropOnTray = useCallback(
    (origin: DragOrigin) => {
      setSelectedTapNumber(null);
      if (origin.type === 'cell') {
        playSound('click');
        removeNumberToTray(origin.cellId);
      }
    },
    [removeNumberToTray]
  );

  const handleTapOrigin = useCallback((origin: DragOrigin) => {
    if (origin.type === 'tray') {
      setSelectedTapNumber((prev) =>
        prev === origin.value ? null : origin.value
      );
    } else {
      setSelectedTapNumber(null);
    }
  }, []);

  const handleCellClick = useCallback(
    (cellId: string) => {
      if (isLocked) return;
      if (selectedTapNumber !== null) {
        placeNumberFromTray(cellId, selectedTapNumber);
        setSelectedTapNumber(null);
      }
    },
    [isLocked, selectedTapNumber, placeNumberFromTray]
  );

  const { activeDrag, hoveredTarget, startPointerDrag } = usePointerDrag({
    disabled: isLocked,
    onDropOnCell: handleDropOnCell,
    onDropOnTray: handleDropOnTray,
    onTapOrigin: handleTapOrigin,
  });

  const handleNextLevel = () => {
    const nextId = Math.min(LEVELS.length, level.id + 1);
    startLevel(nextId);
  };

  return (
    <div className="screen">
      <header className="game-topbar">
        <button
          type="button"
          className="btn btn-ghost"
          onClick={goHome}
          aria-label="Exit to main screen"
        >
          <ArrowLeftIcon size={16} />
          Exit
        </button>
        <CountdownTimer
          timeRemaining={timeRemaining}
          timeLimit={level.timeLimitSeconds}
        />
        <div className="game-level-info">
          <span className="game-level-kicker">
            Level {level.id} · {level.difficulty}
          </span>
          <h2 className="game-level-title">{level.name}</h2>
        </div>
      </header>

      <div className="screen-scroll">
        {level.tier === 'genius' && status === 'playing' && (
          <div className="status-banner status-banner--genius">
            <span>
              <strong>Genius Mode:</strong> Place 1–10 exactly once. You have{' '}
              {level.timeLimitSeconds} seconds. Gold Quantum Links count as neighbors.
            </span>
          </div>
        )}

        {level.quantumLinks.length > 0 &&
          level.tier !== 'genius' &&
          status === 'playing' && (
          <div className="status-banner status-banner--quantum">
            <span>
              ⚡ <strong>{level.difficulty} Mode:</strong> Purple curved Quantum Links also connect distant cells as neighbors.
            </span>
          </div>
        )}

        {liveConflicts.length > 0 && status === 'playing' && (
          <div className="status-banner status-banner--conflict" role="alert">
            <AlertTriangleIcon size={16} />
            <span>
              Consecutive neighbors:{' '}
              {liveConflicts
                .map(
                  (c) =>
                    `${Math.min(c.numberA, c.numberB)} & ${Math.max(c.numberA, c.numberB)} (${c.direction})`
                )
                .join(', ')}
            </span>
          </div>
        )}

        {hintMessage && !timeIsOver && (
          <div className="status-banner status-banner--hint" role="status">
            <LightbulbIcon size={16} />
            <span>{hintMessage}</span>
          </div>
        )}

        <main className="board-stage">
          <PuzzleGrid
            rows={level.rows}
            cols={level.cols}
            linkTone={level.tier === 'genius' ? 'genius' : 'quantum'}
            cells={level.cells}
            placements={placements}
            conflicts={liveConflicts}
            disabled={isLocked}
            hintedCellId={timeIsOver ? null : hintedCellId}
            hoveredTarget={hoveredTarget}
            draggingOrigin={activeDrag?.isDragging ? activeDrag.origin : null}
            selectedTapNumber={selectedTapNumber}
            onStartDrag={startPointerDrag}
            onRemove={(cellId) => {
              playSound('click');
              removeNumberToTray(cellId);
            }}
            onCellClick={handleCellClick}
          />
        </main>
      </div>

      <footer className="game-dock">
        <div className="game-subbar">
          <div className="progress-group">
            <span className="progress-text">
              {filledCount}/{level.cells.length} filled
            </span>
            <div
              className={`progress-pips ${
                level.cells.length > 8 ? 'progress-pips--dense' : ''
              }`}
              aria-hidden="true"
            >
              {Array.from({ length: level.cells.length }, (_, idx) => (
                <span
                  key={idx}
                  className={`progress-pip ${
                    idx < filledCount ? 'progress-pip--filled' : ''
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="controls-group">
            {!timeIsOver && (
              <button
                type="button"
                className="btn btn-secondary"
                data-sound="silent"
                onClick={() => {
                  playSound('hint');
                  triggerHint();
                }}
                disabled={
                  isLocked ||
                  filledCount === level.cells.length ||
                  hintsUsed >= MAX_HINTS_PER_LEVEL
                }
              >
                <LightbulbIcon size={16} />
                Hint ({Math.max(0, MAX_HINTS_PER_LEVEL - hintsUsed)} left)
              </button>
            )}
            <button
              type="button"
              className="btn btn-ghost"
              data-sound="silent"
              onClick={() => {
                playSound('reset');
                resetLevel();
              }}
              disabled={retriesRemaining <= 0}
            >
              <RotateCcwIcon size={16} />
              Reset ({retriesRemaining} left)
            </button>
          </div>
        </div>

        <NumberTray
          numbers={puzzleNumbersUpTo(level.cells.length)}
          placements={placements}
          disabled={isLocked}
          hoveredTarget={hoveredTarget}
          draggingOrigin={activeDrag?.isDragging ? activeDrag.origin : null}
          selectedTapNumber={selectedTapNumber}
          onStartDrag={startPointerDrag}
        />
      </footer>

      {activeDrag?.isDragging && (
        <div
          className="number-tile number-tile--overlay"
          style={{
            left: activeDrag.x - 32,
            top: activeDrag.y - 32,
          }}
          aria-hidden="true"
        >
          {activeDrag.origin.value}
        </div>
      )}

      <ResultModal
        status={status}
        level={level}
        timeRemaining={timeRemaining}
        retriesRemaining={retriesRemaining}
        hintsUsed={hintsUsed}
        validationResult={validationResult}
        scoreBreakdown={scoreBreakdown}
        onNextLevel={handleNextLevel}
        onRetry={resetLevel}
        onDismissWrong={dismissWrongModal}
        onExit={goHome}
      />
    </div>
  );
};
