import { useCallback, useEffect, useRef, useState } from 'react';
import { playSound } from '../audio/sounds';

export type DragOrigin =
  | { type: 'tray'; value: number }
  | { type: 'cell'; cellId: string; value: number };

export type DropTarget =
  | { type: 'cell'; cellId: string }
  | { type: 'tray' }
  | null;

export interface ActiveDragState {
  origin: DragOrigin;
  x: number;
  y: number;
  isDragging: boolean;
}

interface UsePointerDragOptions {
  disabled: boolean;
  onDropOnCell: (origin: DragOrigin, targetCellId: string) => void;
  onDropOnTray: (origin: DragOrigin) => void;
  onTapOrigin?: (origin: DragOrigin) => void;
}

const DRAG_THRESHOLD_PX = 6;

function detectDropTarget(clientX: number, clientY: number): DropTarget {
  const elements = document.elementsFromPoint(clientX, clientY);
  for (const el of elements) {
    if (!(el instanceof HTMLElement)) continue;
    const cellId = el.dataset.dropCell;
    if (cellId) {
      return { type: 'cell', cellId };
    }
    if (el.dataset.dropTray === 'true') {
      return { type: 'tray' };
    }
  }
  return null;
}

/**
 * Unified mouse + touch drag-and-drop hook built on Pointer Events.
 * Handles drag threshold, floating ghost coordinates, hovered target detection,
 * tap-fallback, and safe cancellation if the game locks mid-drag.
 */
export function usePointerDrag({
  disabled,
  onDropOnCell,
  onDropOnTray,
  onTapOrigin,
}: UsePointerDragOptions) {
  const [activeDrag, setActiveDrag] = useState<ActiveDragState | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<DropTarget>(null);

  const startPosRef = useRef<{ x: number; y: number } | null>(null);
  const originRef = useRef<DragOrigin | null>(null);
  const draggingRef = useRef(false);
  const disabledRef = useRef(disabled);
  disabledRef.current = disabled;

  const callbacksRef = useRef({ onDropOnCell, onDropOnTray, onTapOrigin });
  callbacksRef.current = { onDropOnCell, onDropOnTray, onTapOrigin };

  const cancelDrag = useCallback(() => {
    startPosRef.current = null;
    originRef.current = null;
    draggingRef.current = false;
    setActiveDrag(null);
    setHoveredTarget(null);
  }, []);

  // Cancel any in-flight drag immediately when board becomes locked (e.g. timer hits 0)
  useEffect(() => {
    if (disabled && originRef.current) {
      cancelDrag();
    }
  }, [disabled, cancelDrag]);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!originRef.current || !startPosRef.current) return;
      if (disabledRef.current) {
        cancelDrag();
        return;
      }

      const dx = e.clientX - startPosRef.current.x;
      const dy = e.clientY - startPosRef.current.y;
      const dist = Math.hypot(dx, dy);

      if (!draggingRef.current && dist >= DRAG_THRESHOLD_PX) {
        draggingRef.current = true;
        playSound('drag');
      }

      if (draggingRef.current) {
        setActiveDrag({
          origin: originRef.current,
          x: e.clientX,
          y: e.clientY,
          isDragging: true,
        });
        setHoveredTarget(detectDropTarget(e.clientX, e.clientY));
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      const origin = originRef.current;
      if (!origin) return;

      const wasDragging = draggingRef.current;
      startPosRef.current = null;
      originRef.current = null;
      draggingRef.current = false;
      setActiveDrag(null);
      setHoveredTarget(null);

      if (disabledRef.current) {
        return;
      }

      if (!wasDragging) {
        playSound('click');
        callbacksRef.current.onTapOrigin?.(origin);
        return;
      }

      const target = detectDropTarget(e.clientX, e.clientY);
      if (target?.type === 'cell') {
        callbacksRef.current.onDropOnCell(origin, target.cellId);
      } else if (target?.type === 'tray') {
        callbacksRef.current.onDropOnTray(origin);
      }
    };

    const handlePointerCancel = () => {
      if (originRef.current) {
        cancelDrag();
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [cancelDrag]);

  const startPointerDrag = useCallback(
    (origin: DragOrigin, e: React.PointerEvent) => {
      if (disabledRef.current) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      startPosRef.current = { x: e.clientX, y: e.clientY };
      originRef.current = origin;
      draggingRef.current = false;
      setActiveDrag({
        origin,
        x: e.clientX,
        y: e.clientY,
        isDragging: false,
      });
    },
    []
  );

  return {
    activeDrag,
    hoveredTarget,
    startPointerDrag,
  };
}
