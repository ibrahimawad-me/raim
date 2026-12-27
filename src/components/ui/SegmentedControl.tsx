"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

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
  className = "",
}: SegmentedControlProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const [pillStyle, setPillStyle] = useState<{
    left: number;
    width: number;
    ready: boolean;
  }>({ left: 0, width: 0, ready: false });

  const measure = useCallback(() => {
    const container = containerRef.current;
    const activeBtn = btnRefs.current.get(String(value));
    if (!container || !activeBtn) return;

    const cRect = container.getBoundingClientRect();
    const bRect = activeBtn.getBoundingClientRect();
    const left = bRect.left - cRect.left - container.clientLeft + container.scrollLeft;
    const width = bRect.width;

    if (width > 0) {
      setPillStyle({ left, width, ready: true });
    }
  }, [value]);

  useIsomorphicLayoutEffect(() => {
    measure();
    const raf = window.requestAnimationFrame(measure);
    return () => window.cancelAnimationFrame(raf);
  }, [measure, options]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(() => measure());
    observer.observe(container);
    for (const btn of btnRefs.current.values()) {
      observer.observe(btn);
    }

    if (document.fonts && typeof document.fonts.ready?.then === "function") {
      document.fonts.ready.then(measure).catch(() => {});
    }

    return () => observer.disconnect();
  }, [measure, options]);

  const paddingClass =
    size === "sm" ? "px-2.5 py-1 text-xs" : "px-3.5 py-1.5 text-[13px]";

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`relative inline-flex items-center gap-0.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-1 ${className}`}
    >
      {/* Fluid sliding active pill indicator */}
      {pillStyle.ready && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1 bottom-1 left-0 z-0 rounded-lg bg-[var(--surface-segment-active)] border border-[var(--border-hairline)] shadow-xs transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
            onClick={() => onChange(option.value)}
            className={`relative z-10 ${paddingClass} rounded-lg font-medium tabular-nums bg-transparent transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-1 focus-visible:ring-offset-[var(--surface-subtle)] cursor-pointer select-none whitespace-nowrap ${
              isActive
                ? "text-[var(--text-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            } ${!pillStyle.ready && isActive ? "bg-[var(--surface-segment-active)] shadow-xs" : ""}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
