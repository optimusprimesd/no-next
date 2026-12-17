import React from 'react';
import { getAdjacencyDirection } from '../engine/puzzleEngine';
import { DragOrigin, DropTarget } from '../hooks/usePointerDrag';
import { BoardPlacements, CellNode, ConflictPair } from '../types/game';
import { NumberTile } from './NumberTile';

interface PuzzleGridProps {
  rows: number;
  cols: number;
  linkTone?: 'quantum' | 'genius';
  cells: CellNode[];
  placements: BoardPlacements;
  conflicts: ConflictPair[];
  disabled: boolean;
  hintedCellId: string | null;
  hoveredTarget: DropTarget;
  draggingOrigin: DragOrigin | null;
  selectedTapNumber: number | null;
  onStartDrag: (origin: DragOrigin, e: React.PointerEvent) => void;
  onRemove: (cellId: string) => void;
  onCellClick: (cellId: string) => void;
}

export const PuzzleGrid: React.FC<PuzzleGridProps> = ({
  rows,
  cols,
  linkTone = 'quantum',
  cells,
  placements,
  conflicts,
  disabled,
  hintedCellId,
  hoveredTarget,
  draggingOrigin,
  selectedTapNumber,
  onStartDrag,
  onRemove,
  onCellClick,
}) => {
  const cellMap = new Map(cells.map((c) => [`${c.row},${c.col}`, c]));
  const nodeById = new Map(cells.map((c) => [c.id, c]));

  const conflictCellIds = new Set<string>();
  for (const c of conflicts) {
    conflictCellIds.add(c.cellA);
    conflictCellIds.add(c.cellB);
  }

  // Unique adjacency edges split into standard grid edges and curved Quantum Links
  const standardEdges: { a: CellNode; b: CellNode; isConflict: boolean }[] = [];
  const quantumEdges: { a: CellNode; b: CellNode; isConflict: boolean }[] = [];
  const seen = new Set<string>();

  for (const cell of cells) {
    for (const neighborId of cell.neighbors) {
      const key =
        cell.id < neighborId
          ? `${cell.id}::${neighborId}`
          : `${neighborId}::${cell.id}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const neighbor = nodeById.get(neighborId);
      if (!neighbor) continue;

      const isConflictEdge = conflicts.some(
        (cf) =>
          (cf.cellA === cell.id && cf.cellB === neighbor.id) ||
          (cf.cellB === cell.id && cf.cellA === neighbor.id)
      );

      if (getAdjacencyDirection(cell, neighbor) === null) {
        quantumEdges.push({ a: cell, b: neighbor, isConflict: isConflictEdge });
      } else {
        standardEdges.push({ a: cell, b: neighbor, isConflict: isConflictEdge });
      }
    }
  }

  const gridItems: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cell = cellMap.get(`${r},${c}`);
      if (!cell) {
        gridItems.push(
          <div key={`void-${r}-${c}`} className="grid-void" aria-hidden="true" />
        );
      } else {
        const value = placements[cell.id] ?? null;
        const isOver =
          hoveredTarget?.type === 'cell' && hoveredTarget.cellId === cell.id;
        const isConflict = conflictCellIds.has(cell.id);
        const isHinted = hintedCellId === cell.id;
        const isTapReady = selectedTapNumber !== null && value === null && !disabled;
        const isDragSource =
          draggingOrigin?.type === 'cell' && draggingOrigin.cellId === cell.id;

        const cellClass = [
          'grid-cell',
          value !== null ? 'grid-cell--occupied' : '',
          disabled ? 'grid-cell--disabled' : '',
          isOver ? 'grid-cell--over' : '',
          isConflict ? 'grid-cell--conflict' : '',
          isTapReady ? 'grid-cell--tap-ready' : '',
        ]
          .filter(Boolean)
          .join(' ');

        gridItems.push(
          <div
            key={cell.id}
            data-drop-cell={cell.id}
            onClick={() => !disabled && onCellClick(cell.id)}
            aria-label={`Grid cell ${cell.id.toUpperCase()}${
              value !== null ? `, contains ${value}` : ', empty'
            }`}
            className={cellClass}
          >
            {value !== null ? (
              <NumberTile
                value={value}
                origin={{ type: 'cell', cellId: cell.id, value }}
                disabled={disabled}
                isConflict={isConflict}
                isHinted={isHinted}
                isDraggingSource={isDragSource}
                variant="cell"
                onPointerDown={onStartDrag}
                onRemove={() => onRemove(cell.id)}
              />
            ) : (
              <span className="cell-empty-dot" />
            )}
          </div>
        );
      }
    }
  }

  const vbWidth = cols * 100;
  const vbHeight = rows * 100;

  return (
    <div
      className={`puzzle-board-card ${
        linkTone === 'genius' ? 'puzzle-board-card--genius' : ''
      }`}
    >
      <div className="puzzle-board-inner">
        <svg
          viewBox={`0 0 ${vbWidth} ${vbHeight}`}
          className="puzzle-svg-layer"
          aria-hidden="true"
        >
          {standardEdges.map(({ a, b, isConflict }) => (
            <line
              key={`${a.id}-${b.id}`}
              x1={a.col * 100 + 50}
              y1={a.row * 100 + 50}
              x2={b.col * 100 + 50}
              y2={b.row * 100 + 50}
              stroke={isConflict ? '#fb7185' : 'rgba(45, 212, 191, 0.2)'}
              strokeWidth={isConflict ? 4.5 : 2}
              strokeDasharray={isConflict ? undefined : '4 4'}
              strokeLinecap="round"
            />
          ))}

          {quantumEdges.map(({ a, b, isConflict }, idx) => {
            const x1 = a.col * 100 + 50;
            const y1 = a.row * 100 + 50;
            const x2 = b.col * 100 + 50;
            const y2 = b.row * 100 + 50;
            const mx = (x1 + x2) / 2;
            const my = (y1 + y2) / 2;
            const dx = x2 - x1;
            const dy = y2 - y1;
            const len = Math.max(1, Math.hypot(dx, dy));
            const sign = idx % 2 === 0 ? -1 : 1;
            const bend = 58 * sign;
            const cx = mx + (-dy / len) * bend;
            const cy = my + (dx / len) * bend;

            return (
              <g key={`q-${a.id}-${b.id}`}>
                <path
                  d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                  fill="none"
                  stroke={
                    isConflict
                      ? '#fb7185'
                      : linkTone === 'genius'
                        ? 'rgba(251, 191, 36, 0.88)'
                        : 'rgba(192, 132, 252, 0.72)'
                  }
                  strokeWidth={isConflict ? 4.5 : 3}
                  strokeDasharray={isConflict ? undefined : '6 4'}
                  strokeLinecap="round"
                />
              </g>
            );
          })}
        </svg>

        <div
          className="puzzle-grid"
          style={{
            gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
          }}
        >
          {gridItems}
        </div>
      </div>
    </div>
  );
};
