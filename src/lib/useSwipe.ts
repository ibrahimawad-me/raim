"use client";

import { useCallback, useRef } from "react";
import type React from "react";

interface UseSwipeOptions {
  onNext: () => void;
  onPrev: () => void;
  isRtl?: boolean;
  enabled?: boolean;
  threshold?: number;
}

/**
 * Clean horizontal touch-swipe hook with vertical-scroll lockout
 * (diagonal scrolling never triggers accidental question/card swipes)
 * and automatic RTL direction mirroring.
 */
export function useSwipe({
  onNext,
  onPrev,
  isRtl = false,
  enabled = true,
  threshold = 56,
}: UseSwipeOptions) {
  const startRef = useRef<{ x: number; y: number; lockedOut: boolean } | null>(
    null
  );

  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!enabled || e.touches.length !== 1) return;
      const t = e.touches[0];
      startRef.current = { x: t.clientX, y: t.clientY, lockedOut: false };
    },
    [enabled]
  );

  const onTouchMove = useCallback((e: React.TouchEvent) => {
    const start = startRef.current;
    if (!start || start.lockedOut || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = Math.abs(t.clientX - start.x);
    const dy = Math.abs(t.clientY - start.y);
    // Lock out if vertical movement dominates so native scrolling stays silky
    if (dy > 14 && dy > dx * 0.85) {
      start.lockedOut = true;
    }
  }, []);

  const onTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      const start = startRef.current;
      startRef.current = null;
      if (!enabled || !start || start.lockedOut || e.changedTouches.length === 0) {
        return;
      }
      const t = e.changedTouches[0];
      const dx = t.clientX - start.x;
      const dy = Math.abs(t.clientY - start.y);

      if (Math.abs(dx) < threshold || dy > Math.abs(dx) * 0.85) return;

      // In LTR: swipe left (dx < 0) = Next, swipe right (dx > 0) = Prev.
      // In RTL: mirrored automatically (swipe right = Next, swipe left = Prev).
      const isSwipeNext = isRtl ? dx > 0 : dx < 0;
      if (isSwipeNext) onNext();
      else onPrev();
    },
    [enabled, threshold, isRtl, onNext, onPrev]
  );

  return { onTouchStart, onTouchMove, onTouchEnd };
}
