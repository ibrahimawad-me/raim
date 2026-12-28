import React from "react";

interface WatchBezelTicksProps {
  cx: number;
  cy: number;
  innerRadius: number;
  outerRadius: number;
  count?: number;
}

/**
 * 36 ultra-fine radial precision-instrument micro-ticks behind SVG rings,
 * with subtle emphasis at the 12 / 3 / 6 / 9 o'clock cardinal positions.
 */
export function WatchBezelTicks({
  cx,
  cy,
  innerRadius,
  outerRadius,
  count = 36,
}: WatchBezelTicksProps) {
  const ticks = Array.from({ length: count }, (_, i) => {
    const angleDeg = (360 / count) * i;
    const rad = (angleDeg * Math.PI) / 180;
    const isCardinal = i % (count / 4) === 0;
    const r1 = isCardinal ? innerRadius - 2 : innerRadius;
    const r2 = isCardinal ? outerRadius + 1.5 : outerRadius;

    const x1 = +(cx + r1 * Math.cos(rad)).toFixed(2);
    const y1 = +(cy + r1 * Math.sin(rad)).toFixed(2);
    const x2 = +(cx + r2 * Math.cos(rad)).toFixed(2);
    const y2 = +(cy + r2 * Math.sin(rad)).toFixed(2);

    return (
      <line
        key={i}
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke="currentColor"
        strokeWidth={isCardinal ? 1.2 : 0.85}
        strokeOpacity={isCardinal ? 0.3 : 0.14}
        strokeLinecap="round"
      />
    );
  });

  return (
    <g aria-hidden="true" className="text-[var(--text-primary)]">
      {ticks}
    </g>
  );
}
