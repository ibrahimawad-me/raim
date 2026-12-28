"use client";

import React from "react";

interface OdometerNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const;

/**
 * Mechanical rolling-digit odometer readout (tabular-nums, font-sans font-semibold).
 * Each digit column translates smoothly vertically on numeric changes without
 * layout shift, and respects prefers-reduced-motion via global CSS rules.
 */
export function OdometerNumber({
  value,
  prefix = "",
  suffix = "",
  className = "",
}: OdometerNumberProps) {
  const safeVal = Number.isFinite(value) ? Math.round(value) : 0;
  const formatted = String(safeVal);
  const chars = formatted.split("");

  return (
    <span
      dir="ltr"
      aria-label={`${prefix}${formatted}${suffix}`}
      className={`inline-flex items-baseline font-sans font-semibold tabular-nums ${className}`}
    >
      {prefix && <span aria-hidden="true">{prefix}</span>}
      {chars.map((ch, idx) => {
        const digit = Number(ch);
        if (Number.isNaN(digit)) {
          return (
            <span key={`sym-${idx}`} aria-hidden="true">
              {ch}
            </span>
          );
        }

        // Right-aligned positional key so 9 -> 10 rolls units digit smoothly
        const placeKey = `d-${chars.length - idx}`;
        return (
          <span
            key={placeKey}
            aria-hidden="true"
            className="relative inline-block h-[1.15em] overflow-hidden align-bottom leading-[1.15em]"
          >
            <span
              className="flex flex-col transition-transform duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform"
              style={{ transform: `translateY(-${digit * 10}%)` }}
            >
              {DIGITS.map((d) => (
                <span key={d} className="block h-[1.15em] leading-[1.15em]">
                  {d}
                </span>
              ))}
            </span>
          </span>
        );
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}
