"use client";

import { useEffect } from "react";

const PROXIMITY_RADIUS = 280;

/**
 * Global passive pointer tracker (rAF-throttled) that drives:
 * 1. Ambient Hero backdrop cursor light (--gx, --gy, --hero-spot-opacity on :root)
 * 2. Interior brushed sheen & crisp 1px specular border trace (--mx, --my, --spot-opacity)
 *    across every [data-spotlight] card across all client-side route transitions.
 * Ignores touch pointers cleanly so mobile scrolling stays locked at 60fps.
 */
export function CursorSpotlight() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    let rafId = 0;
    let lastFlushTs = 0;
    let lastX = -9999;
    let lastY = -9999;
    let pointerActive = false;
    const activeCards = new Set<HTMLElement>();

    const clearAll = () => {
      pointerActive = false;
      document.documentElement.style.setProperty("--hero-spot-opacity", "0");
      for (const card of activeCards) {
        card.style.setProperty("--spot-opacity", "0");
      }
      activeCards.clear();
    };

    const flush = () => {
      rafId = 0;
      lastFlushTs = performance.now();
      if (!pointerActive) return;

      const root = document.documentElement;
      root.style.setProperty("--gx", `${lastX.toFixed(1)}px`);
      root.style.setProperty("--gy", `${lastY.toFixed(1)}px`);
      root.style.setProperty("--hero-spot-opacity", "1");

      const cards = document.querySelectorAll<HTMLElement>("[data-spotlight]");
      const nextActive = new Set<HTMLElement>();

      for (let i = 0; i < cards.length; i++) {
        const card = cards[i];
        const rect = card.getBoundingClientRect();

        if (
          rect.bottom < -PROXIMITY_RADIUS ||
          rect.top > window.innerHeight + PROXIMITY_RADIUS
        ) {
          if (activeCards.has(card)) {
            card.style.setProperty("--spot-opacity", "0");
          }
          continue;
        }

        const dx =
          lastX < rect.left
            ? rect.left - lastX
            : lastX > rect.right
              ? lastX - rect.right
              : 0;
        const dy =
          lastY < rect.top
            ? rect.top - lastY
            : lastY > rect.bottom
              ? lastY - rect.bottom
              : 0;
        const dist = Math.hypot(dx, dy);

        if (dist <= PROXIMITY_RADIUS) {
          const localX = lastX - rect.left;
          const localY = lastY - rect.top;
          const opacity =
            dist === 0 ? 1 : Math.max(0, 1 - dist / PROXIMITY_RADIUS) * 0.72;

          card.style.setProperty("--mx", `${localX.toFixed(1)}px`);
          card.style.setProperty("--my", `${localY.toFixed(1)}px`);
          card.style.setProperty("--spot-opacity", opacity.toFixed(3));
          nextActive.add(card);
        } else if (activeCards.has(card)) {
          card.style.setProperty("--spot-opacity", "0");
        }
      }

      for (const prev of activeCards) {
        if (!nextActive.has(prev)) {
          prev.style.setProperty("--spot-opacity", "0");
        }
      }
      activeCards.clear();
      for (const next of nextActive) {
        activeCards.add(next);
      }
    };

    const scheduleFlush = () => {
      const now = performance.now();
      if (!rafId && now - lastFlushTs >= 16) {
        flush();
        return;
      }
      if (!rafId) {
        rafId = window.requestAnimationFrame(flush);
      }
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      lastX = event.clientX;
      lastY = event.clientY;
      pointerActive = true;
      scheduleFlush();
    };

    const onPointerLeave = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      clearAll();
    };

    const onScroll = () => {
      if (pointerActive) scheduleFlush();
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave, { passive: true });
    window.addEventListener("blur", onPointerLeave);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
      clearAll();
    };
  }, []);

  return <div aria-hidden="true" className="ambient-cursor-light no-print" />;
}
