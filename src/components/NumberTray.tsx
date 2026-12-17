import React from 'react';
import { DragOrigin, DropTarget } from '../hooks/usePointerDrag';
import { BoardPlacements } from '../types/game';
import { NumberTile } from './NumberTile';

interface NumberTrayProps {
  numbers: number[];
  placements: BoardPlacements;
  disabled: boolean;
  hoveredTarget: DropTarget;
  draggingOrigin: DragOrigin | null;
  selectedTapNumber: number | null;
  onStartDrag: (origin: DragOrigin, e: React.PointerEvent) => void;
}

export const NumberTray: React.FC<NumberTrayProps> = ({
  numbers,
  placements,
  disabled,
  hoveredTarget,
  draggingOrigin,
  selectedTapNumber,
  onStartDrag,
}) => {
  const isOver = hoveredTarget?.type === 'tray';
  const usedNumbers = new Set(
    Object.values(placements).filter((v): v is number => v !== null)
  );

  return (
    <div
      data-drop-tray="true"
      aria-label="Available numbers tray"
      className={`tray-card ${isOver ? 'tray-card--over' : ''}`}
    >
      <div className="tray-header">
        <span className="tray-title">
          Number Tray (1–{numbers[numbers.length - 1] ?? 8})
        </span>
        <span>
          {isOver
            ? 'Release to return tile to tray'
            : 'Drag onto grid · or tap tile then cell'}
        </span>
      </div>

      <div className={`tray-grid ${numbers.length > 8 ? 'tray-grid--ten' : ''}`}>
        {numbers.map((num) => {
          const isPlaced = usedNumbers.has(num);
          if (isPlaced) {
            return (
              <div
                key={num}
                aria-label={`Number ${num} already placed`}
                className="tray-slot-used"
              >
                {num}
              </div>
            );
          }

          const isDragSource =
            draggingOrigin?.type === 'tray' && draggingOrigin.value === num;

          return (
            <NumberTile
              key={num}
              value={num}
              origin={{ type: 'tray', value: num }}
              disabled={disabled}
              isSelected={selectedTapNumber === num}
              isDraggingSource={isDragSource}
              variant="tray"
              onPointerDown={onStartDrag}
            />
          );
        })}
      </div>
    </div>
  );
};
