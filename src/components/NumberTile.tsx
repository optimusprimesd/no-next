import React from 'react';
import { DragOrigin } from '../hooks/usePointerDrag';
import { XIcon } from './Icons';

interface NumberTileProps {
  value: number;
  origin: DragOrigin;
  disabled?: boolean;
  isConflict?: boolean;
  isHinted?: boolean;
  isSelected?: boolean;
  isDraggingSource?: boolean;
  variant?: 'tray' | 'cell';
  onPointerDown?: (origin: DragOrigin, e: React.PointerEvent) => void;
  onRemove?: () => void;
}

export const NumberTile: React.FC<NumberTileProps> = ({
  value,
  origin,
  disabled = false,
  isConflict = false,
  isHinted = false,
  isSelected = false,
  isDraggingSource = false,
  variant = 'tray',
  onPointerDown,
  onRemove,
}) => {
  const classes = [
    'number-tile',
    variant === 'cell' ? 'number-tile--cell' : 'number-tile--tray',
    disabled ? 'number-tile--disabled' : 'number-tile--interactive',
    isConflict ? 'number-tile--conflict' : '',
    isHinted ? 'number-tile--hinted' : '',
    isSelected ? 'number-tile--selected' : '',
    isDraggingSource ? 'number-tile--dragging-source' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label={`Number ${value}`}
      aria-disabled={disabled}
      onPointerDown={(e) => {
        if (disabled) return;
        onPointerDown?.(origin, e);
      }}
      className={classes}
    >
      <span>{value}</span>

      {variant === 'cell' && onRemove && !disabled && (
        <button
          type="button"
          className="tile-remove-btn"
          title={`Return ${value} to tray`}
          aria-label={`Remove ${value} from cell`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
        >
          <XIcon size={12} />
        </button>
      )}
    </div>
  );
};
