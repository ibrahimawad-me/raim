import React from "react";

interface CourseMotifProps {
  subjectId: string;
  className?: string;
}

/**
 * Restrained 1px monochrome geometric SVG motifs tucked into the bottom-end
 * corner of each curriculum card (opacity 0.06 resting -> 0.11 on hover).
 */
export function CourseMotif({ subjectId, className = "" }: CourseMotifProps) {
  const baseClass = `pointer-events-none select-none text-[var(--text-primary)] opacity-[0.06] group-hover:opacity-[0.11] transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${className}`;

  // CS 101: minimal memory-address grid & pointer node
  if (subjectId === "cs-101") {
    return (
      <svg
        width="108"
        height="84"
        viewBox="0 0 108 84"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <rect x="8" y="14" width="26" height="18" rx="3" stroke="currentColor" strokeWidth="1" />
        <rect x="34" y="14" width="26" height="18" rx="3" stroke="currentColor" strokeWidth="1" />
        <rect x="60" y="14" width="26" height="18" rx="3" stroke="currentColor" strokeWidth="1" />
        <circle cx="21" cy="23" r="2.2" stroke="currentColor" strokeWidth="1" />
        <path
          d="M23.5 23H42C45 23 47 25 47 28V50C47 53 49 55 52 55H68"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path d="M64 51L68.5 55L64 59" stroke="currentColor" strokeWidth="1" />
        <rect x="70" y="46" width="30" height="18" rx="3" stroke="currentColor" strokeWidth="1" />
        <line x1="78" y1="55" x2="92" y2="55" stroke="currentColor" strokeWidth="1" />
        <line x1="8" y1="55" x2="36" y2="55" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="8" y1="64" x2="28" y2="64" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      </svg>
    );
  }

  // Arabic 101: clean geometric calligraphy baseline grid & proportional stroke arcs
  if (subjectId === "arabic-101") {
    return (
      <svg
        width="108"
        height="84"
        viewBox="0 0 108 84"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <line x1="10" y1="22" x2="98" y2="22" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
        <line x1="10" y1="56" x2="98" y2="56" stroke="currentColor" strokeWidth="1" />
        <line x1="10" y1="70" x2="98" y2="70" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
        <path
          d="M84 16V50C84 58 76 64 66 64C54 64 46 56 46 46C46 37 53 31 61 31C67 31 71 35 71 41C71 48 64 56 50 56H22"
          stroke="currentColor"
          strokeWidth="1"
        />
        <rect x="26" y="34" width="6" height="6" transform="rotate(45 26 34)" stroke="currentColor" strokeWidth="1" />
        <rect x="36" y="34" width="6" height="6" transform="rotate(45 36 34)" stroke="currentColor" strokeWidth="1" />
        <circle cx="84" cy="12" r="2" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // MGT 101: minimal structural hierarchy / organizational lattice
  if (subjectId === "mgt-101") {
    return (
      <svg
        width="108"
        height="84"
        viewBox="0 0 108 84"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <rect x="40" y="10" width="28" height="14" rx="3" stroke="currentColor" strokeWidth="1" />
        <line x1="54" y1="24" x2="54" y2="36" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="36" x2="86" y2="36" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="36" x2="22" y2="46" stroke="currentColor" strokeWidth="1" />
        <line x1="54" y1="36" x2="54" y2="46" stroke="currentColor" strokeWidth="1" />
        <line x1="86" y1="36" x2="86" y2="46" stroke="currentColor" strokeWidth="1" />
        <rect x="10" y="46" width="24" height="14" rx="3" stroke="currentColor" strokeWidth="1" />
        <rect x="42" y="46" width="24" height="14" rx="3" stroke="currentColor" strokeWidth="1" />
        <rect x="74" y="46" width="24" height="14" rx="3" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="60" x2="22" y2="72" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="54" y1="60" x2="54" y2="72" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="86" y1="60" x2="86" y2="72" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
      </svg>
    );
  }

  // MATH 101 / Upcoming: clean truth-table / logic lattice
  return (
    <svg
      width="108"
      height="84"
      viewBox="0 0 108 84"
      fill="none"
      aria-hidden="true"
      className={baseClass}
    >
      <rect x="12" y="12" width="84" height="60" rx="4" stroke="currentColor" strokeWidth="1" />
      <line x1="12" y1="28" x2="96" y2="28" stroke="currentColor" strokeWidth="1" />
      <line x1="12" y1="43" x2="96" y2="43" stroke="currentColor" strokeWidth="1" />
      <line x1="12" y1="58" x2="96" y2="58" stroke="currentColor" strokeWidth="1" />
      <line x1="40" y1="12" x2="40" y2="72" stroke="currentColor" strokeWidth="1" />
      <line x1="68" y1="12" x2="68" y2="72" stroke="currentColor" strokeWidth="1" />
      <circle cx="26" cy="35.5" r="2" stroke="currentColor" strokeWidth="1" />
      <circle cx="54" cy="35.5" r="2" stroke="currentColor" strokeWidth="1" />
      <circle cx="82" cy="35.5" r="2" stroke="currentColor" strokeWidth="1" />
      <circle cx="82" cy="50.5" r="2" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
