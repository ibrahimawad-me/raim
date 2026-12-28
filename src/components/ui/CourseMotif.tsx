import React from "react";

interface CourseMotifProps {
  subjectId: string;
  className?: string;
}

/**
 * Restrained 1px monochrome geometric SVG motifs tucked compactly into the
 * bottom-end corner of each curriculum card's middle content area
 * (w-24 h-12 / max-h-[52px], opacity 0.06 resting -> 0.11 on hover).
 */
export function CourseMotif({ subjectId, className = "" }: CourseMotifProps) {
  const baseClass = `w-24 h-12 max-h-[52px] pointer-events-none select-none text-[var(--text-primary)] opacity-[0.06] group-hover:opacity-[0.11] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`;

  // CS 101: minimal memory-address grid & pointer node
  if (subjectId === "cs-101") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <rect x="4" y="6" width="22" height="14" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <rect x="26" y="6" width="22" height="14" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <rect x="48" y="6" width="22" height="14" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <circle cx="15" cy="13" r="2" stroke="currentColor" strokeWidth="1" />
        <path
          d="M17.5 13H35C38 13 40 15 40 18V31C40 34 42 36 45 36H60"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path d="M56.5 32.5L60.5 36L56.5 39.5" stroke="currentColor" strokeWidth="1" />
        <rect x="62" y="29" width="28" height="14" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <line x1="69" y1="36" x2="83" y2="36" stroke="currentColor" strokeWidth="1" />
        <line x1="4" y1="34" x2="28" y2="34" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="4" y1="41" x2="22" y2="41" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      </svg>
    );
  }

  // Arabic 101: clean geometric calligraphy baseline grid & proportional stroke arc
  if (subjectId === "arabic-101") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <line x1="6" y1="12" x2="90" y2="12" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
        <line x1="6" y1="33" x2="90" y2="33" stroke="currentColor" strokeWidth="1" />
        <line x1="6" y1="42" x2="90" y2="42" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
        <path
          d="M78 8V29C78 35 71 39 62 39C52 39 45 34 45 27C45 21 51 17 58 17C63 17 67 20 67 24C67 29 61 33 48 33H16"
          stroke="currentColor"
          strokeWidth="1"
        />
        <rect x="22" y="18" width="5" height="5" transform="rotate(45 22 18)" stroke="currentColor" strokeWidth="1" />
        <rect x="31" y="18" width="5" height="5" transform="rotate(45 31 18)" stroke="currentColor" strokeWidth="1" />
        <circle cx="78" cy="5.5" r="1.8" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // MGT 101: minimal structural hierarchy / organizational lattice
  if (subjectId === "mgt-101") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <rect x="36" y="4" width="24" height="11" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <line x1="48" y1="15" x2="48" y2="23" stroke="currentColor" strokeWidth="1" />
        <line x1="18" y1="23" x2="78" y2="23" stroke="currentColor" strokeWidth="1" />
        <line x1="18" y1="23" x2="18" y2="30" stroke="currentColor" strokeWidth="1" />
        <line x1="48" y1="23" x2="48" y2="30" stroke="currentColor" strokeWidth="1" />
        <line x1="78" y1="23" x2="78" y2="30" stroke="currentColor" strokeWidth="1" />
        <rect x="6" y="30" width="24" height="11" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <rect x="36" y="30" width="24" height="11" rx="2.5" stroke="currentColor" strokeWidth="1" />
        <rect x="66" y="30" width="24" height="11" rx="2.5" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // MATH 101 / Upcoming: clean truth-table / logic lattice
  return (
    <svg
      width="96"
      height="48"
      viewBox="0 0 96 48"
      fill="none"
      aria-hidden="true"
      className={baseClass}
    >
      <rect x="8" y="5" width="80" height="38" rx="3.5" stroke="currentColor" strokeWidth="1" />
      <line x1="8" y1="17" x2="88" y2="17" stroke="currentColor" strokeWidth="1" />
      <line x1="8" y1="30" x2="88" y2="30" stroke="currentColor" strokeWidth="1" />
      <line x1="35" y1="5" x2="35" y2="43" stroke="currentColor" strokeWidth="1" />
      <line x1="62" y1="5" x2="62" y2="43" stroke="currentColor" strokeWidth="1" />
      <circle cx="21.5" cy="23.5" r="1.8" stroke="currentColor" strokeWidth="1" />
      <circle cx="48.5" cy="23.5" r="1.8" stroke="currentColor" strokeWidth="1" />
      <circle cx="75" cy="23.5" r="1.8" stroke="currentColor" strokeWidth="1" />
      <circle cx="75" cy="36.5" r="1.8" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
