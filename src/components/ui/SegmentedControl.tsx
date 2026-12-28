"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { sound } from "@/lib/sound";

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string | number> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  size?: "sm" | "md";
  silent?: boolean;
  className?: string;
}

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  ariaLabel,
  size = "md",
  silent = false,
  className = "",
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const animateNextRef = useRef(false);
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
    animate: boolean;
  }>({ left: 0, width: 0, ready: false, animate: false });

  const optionsKey = options.map((o) => `${o.value}:${o.label}`).join("|");

  const measure = useCallback(
    (allowAnimate = false) => {
      const container = containerRef.current;
      const activeBtn = btnRefs.current.get(String(value));
      if (!container || !activeBtn) return;

      const cRect = container.getBoundingClientRect();
      const bRect = activeBtn.getBoundingClientRect();
      const left =
        bRect.left - cRect.left - container.clientLeft + container.scrollLeft;
      const width = bRect.width;

      if (width > 0) {
        const shouldAnimate = allowAnimate && animateNextRef.current;
        if (allowAnimate) {
          animateNextRef.current = false;
        }
        setPillStyle({ left, width, ready: true, animate: shouldAnimate });
      }
    },
    [value]
  );

  useIsomorphicLayoutEffect(() => {
    measure(true);
    const raf = window.requestAnimationFrame(() => measure(false));
    return () => window.cancelAnimationFrame(raf);
  }, [measure, optionsKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => measure(false))
        : null;
    if (resizeObserver) {
      resizeObserver.observe(container);
      for (const btn of btnRefs.current.values()) {
        resizeObserver.observe(btn);
      }
    }

    const dirObserver =
      typeof MutationObserver !== "undefined"
        ? new MutationObserver(() => {
            measure(false);
            window.requestAnimationFrame(() => measure(false));
          })
        : null;
    if (dirObserver) {
      dirObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["dir", "lang"],
      });
    }

    if (document.fonts && typeof document.fonts.ready?.then === "function") {
      document.fonts.ready.then(() => measure(false)).catch(() => {});
    }

    return () => {
      resizeObserver?.disconnect();
      dirObserver?.disconnect();
    };
  }, [measure, optionsKey]);

  const paddingClass =
    size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center gap-0.5 rounded-[12px] recessed-well p-[3px] ${className}`}
    >
      {/* Fluid sliding active pill indicator */}
      {pillStyle.ready && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-[3px] bottom-[3px] left-0 z-0 rounded-[9px] bg-[var(--surface-segment-active)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.14)] ${
            pillStyle.animate
              ? "transition-[transform,width] duration-[340ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "transition-none"
          }`}
          style={{
            width: `${pillStyle.width}px`,
            transform: `translateX(${pillStyle.left}px)`,
          }}
        />
      )}

      {options.map((option) => {
        const key = String(option.value);
        const isActive = option.value === value;
        return (
          <button
            key={key}
            ref={(el) => {
              if (el) btnRefs.current.set(key, el);
              else btnRefs.current.delete(key);
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              if (option.value !== value) {
                animateNextRef.current = true;
                if (!silent) sound.detent();
              }
              onChange(option.value);
            }}
            className={`relative z-10 ${paddingClass} rounded-lg font-medium tabular-nums bg-transparent transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-subtle)] cursor-pointer select-none whitespace-nowrap ${
              isActive
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            } ${!pillStyle.ready && isActive ? "bg-[var(--surface-segment-active)] shadow-xs" : ""}`}
          >
            <bdi>{option.label}</bdi>
          </button>
        );
      })}
    </div>
  );
}
