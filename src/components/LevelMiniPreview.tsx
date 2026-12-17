import React from 'react';
import { LevelConfig } from '../types/game';

interface LevelMiniPreviewProps {
  level: LevelConfig;
  solution?: Record<string, number> | null;
  highlightCompleted?: boolean;
}

export const LevelMiniPreview: React.FC<LevelMiniPreviewProps> = ({
  level,
  solution = null,
  highlightCompleted = false,
}) => {
  const cellByPos = new Map(
    level.cells.map((c) => [`${c.row},${c.col}`, c])
  );
  const cellById = new Map(level.cells.map((c) => [c.id, c]));

  const items: React.ReactNode[] = [];
  for (let r = 0; r < level.rows; r++) {
    for (let c = 0; c < level.cols; c++) {
      const node = cellByPos.get(`${r},${c}`);
      if (!node) {
        items.push(<div key={`${r}-${c}`} className="mini-cell mini-cell--void" />);
      } else {
        const val = solution ? solution[node.id] : null;
        const mod =
          val !== null && val !== undefined
            ? 'mini-cell--done'
            : highlightCompleted
              ? 'mini-cell--done'
              : 'mini-cell--active';
        items.push(
          <div
            key={node.id}
            className={`mini-cell ${mod}`}
            style={val !== null && val >= 10 ? { fontSize: '0.62rem' } : undefined}
          >
            {val ?? ''}
          </div>
        );
      }
    }
  }

  const vbWidth = level.cols * 100;
  const vbHeight = level.rows * 100;

  return (
    <div className="mini-preview-box">
      <div
        style={{
          position: 'relative',
          margin: '0 auto',
          maxWidth: `${level.cols * 34}px`,
        }}
      >
        {level.quantumLinks.length > 0 && (
          <svg
            viewBox={`0 0 ${vbWidth} ${vbHeight}`}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              overflow: 'visible',
              zIndex: 2,
            }}
            aria-hidden="true"
          >
            {level.quantumLinks.map(([idA, idB], idx) => {
              const a = cellById.get(idA);
              const b = cellById.get(idB);
              if (!a || !b) return null;
              const x1 = a.col * 100 + 50;
              const y1 = a.row * 100 + 50;
              const x2 = b.col * 100 + 50;
              const y2 = b.row * 100 + 50;
              const dx = x2 - x1;
              const dy = y2 - y1;
              const len = Math.max(1, Math.hypot(dx, dy));
              const bend = 52 * (idx % 2 === 0 ? -1 : 1);
              const cx = (x1 + x2) / 2 + (-dy / len) * bend;
              const cy = (y1 + y2) / 2 + (dx / len) * bend;
              return (
                <path
                  key={`${idA}-${idB}`}
                  d={`M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`}
                  fill="none"
                  stroke={
                    level.tier === 'genius'
                      ? 'rgba(251, 191, 36, 0.9)'
                      : 'rgba(192, 132, 252, 0.85)'
                  }
                  strokeWidth="6"
                  strokeDasharray="10 8"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        )}
        <div
          className="mini-grid"
          style={{
            gridTemplateColumns: `repeat(${level.cols}, minmax(0, 1fr))`,
            position: 'relative',
            zIndex: 1,
          }}
        >
          {items}
        </div>
      </div>
    </div>
  );
};
