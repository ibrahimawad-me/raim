"use client";

import React, { useId } from "react";

interface RaimLogoProps {
  size?: number;
  className?: string;
  /** Force obsidian/silver keynote palette (e.g. inside IntroOverlay). */
  forceDark?: boolean;
}

/**
 * Official Raim folded-ribbon architectural "R" vector mark.
 * Adapts cleanly to Dark Mode (titanium silver on obsidian) and
 * Light Mode (machined graphite-titanium) using scoped gradient IDs.
 */
export function RaimLogo({
  size = 22,
  className = "",
  forceDark = false,
}: RaimLogoProps) {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${forceDark ? "raim-logo-dark" : "raim-logo-adaptive"} ${className}`}
    >
      <defs>
        <linearGradient
          id={`${uid}-stem`}
          x1="14"
          y1="20"
          x2="34"
          y2="86"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" style={{ stopColor: "var(--logo-stem-top)" }} />
          <stop offset="52%" style={{ stopColor: "var(--logo-stem-mid)" }} />
          <stop offset="100%" style={{ stopColor: "var(--logo-stem-bot)" }} />
        </linearGradient>

        <linearGradient
          id={`${uid}-fold`}
          x1="28"
          y1="85"
          x2="52"
          y2="63"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" style={{ stopColor: "var(--logo-fold-start)" }} />
          <stop offset="100%" style={{ stopColor: "var(--logo-fold-end)" }} />
        </linearGradient>

        <linearGradient
          id={`${uid}-bowl`}
          x1="34"
          y1="12"
          x2="86"
          y2="62"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" style={{ stopColor: "var(--logo-bowl-start)" }} />
          <stop offset="40%" style={{ stopColor: "var(--logo-bowl-mid)" }} />
          <stop offset="100%" style={{ stopColor: "var(--logo-bowl-end)" }} />
        </linearGradient>

        <linearGradient
          id={`${uid}-diag`}
          x1="20"
          y1="14"
          x2="84"
          y2="88"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" style={{ stopColor: "var(--logo-diag-crest)" }} />
          <stop offset="22%" style={{ stopColor: "var(--logo-diag-upper)" }} />
          <stop offset="68%" style={{ stopColor: "var(--logo-diag-mid)" }} />
          <stop offset="100%" style={{ stopColor: "var(--logo-diag-end)" }} />
        </linearGradient>
      </defs>

      {/* Bottom inner return fold */}
      <path d="M27 73 L46 61 L53 71 L29 87 Z" fill={`url(#${uid}-fold)`} />

      {/* Left vertical folded ribbon stem */}
      <path
        d="M14 25 C14 19.5 18.5 17.5 22.8 20.8 L28 27 V87 L17.5 80.5 C15.2 79.1 14 76.9 14 74.3 Z"
        fill={`url(#${uid}-stem)`}
      />

      {/* Upper-right curved architectural bowl */}
      <path
        d="M34 12 H59.5 C76.5 12 87 22.8 87 38.2 C87 49.8 80.5 58.2 70.5 62.5 L63.2 52.5 C69.5 49.6 73.2 44.6 73.2 38.2 C73.2 30 67.4 25 58 25 H44.2 Z"
        fill={`url(#${uid}-bowl)`}
      />

      {/* Frontmost diagonal folded ribbon slash */}
      <path
        d="M14.6 23.2 C15.8 18.8 21.2 15.6 26.8 13.4 C29 12.6 31.2 13.4 32.8 15.6 L87 88 H69.5 L20 23.2 C18 20.5 15 21.4 14.6 23.2 Z"
        fill={`url(#${uid}-diag)`}
      />
    </svg>
  );
}
