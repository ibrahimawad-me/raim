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

  // PSC101: minimal architectural balance scale & civic column geometry
  if (subjectId === "psc101") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        {/* Civic pediment & central pillar */}
        <line x1="20" y1="43" x2="76" y2="43" stroke="currentColor" strokeWidth="1" />
        <line x1="30" y1="40" x2="66" y2="40" stroke="currentColor" strokeWidth="1" />
        <line x1="48" y1="8" x2="48" y2="40" stroke="currentColor" strokeWidth="1" />
        <circle cx="48" cy="8" r="2" stroke="currentColor" strokeWidth="1" />
        {/* Balance beam */}
        <line x1="18" y1="14" x2="78" y2="14" stroke="currentColor" strokeWidth="1" />
        {/* Left scale pan */}
        <line x1="22" y1="14" x2="15" y2="27" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="14" x2="29" y2="27" stroke="currentColor" strokeWidth="1" />
        <path
          d="M13 27H31C30 31 26.5 33.5 22 33.5C17.5 33.5 14 31 13 27Z"
          stroke="currentColor"
          strokeWidth="1"
        />
        {/* Right scale pan */}
        <line x1="74" y1="14" x2="67" y2="27" stroke="currentColor" strokeWidth="1" />
        <line x1="74" y1="14" x2="81" y2="27" stroke="currentColor" strokeWidth="1" />
        <path
          d="M65 27H83C82 31 78.5 33.5 74 33.5C69.5 33.5 66 31 65 27Z"
          stroke="currentColor"
          strokeWidth="1"
        />
      </svg>
    );
  }

  // PHY211: clean sinusoidal wave & electric-field dipole arc geometry
  if (subjectId === "phy211") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        {/* Horizontal axis */}
        <line
          x1="6"
          y1="26"
          x2="90"
          y2="26"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="2 3"
        />
        {/* Electric dipole field arcs */}
        <path
          d="M24 26C31 10 65 10 72 26"
          stroke="currentColor"
          strokeWidth="1"
        />
        <path
          d="M24 26C31 42 65 42 72 26"
          stroke="currentColor"
          strokeWidth="1"
        />
        {/* Harmonic wave */}
        <path
          d="M8 26C14 14 20 14 26 26C32 38 38 38 44 26C50 14 56 14 62 26C68 38 74 38 80 26C83 20 86 18 89 20"
          stroke="currentColor"
          strokeWidth="1"
        />
        <circle cx="24" cy="26" r="2.5" stroke="currentColor" strokeWidth="1" />
        <circle cx="72" cy="26" r="2.5" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // CSE014: minimal structured control-flow & memory-address node grid
  if (subjectId === "cse014" || subjectId === "cs-101") {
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

  // LAN011: clean geometric calligraphy baseline grid & proportional stroke arc
  if (subjectId === "lan011" || subjectId === "arabic-101") {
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

  // MGT101: minimal structural hierarchy / organizational lattice
  if (subjectId === "mgt101" || subjectId === "mgt-101") {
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

  // PHY212: engineering physics vector-truss & harmonic field lattice
  if (subjectId === "phy212") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <line x1="8" y1="38" x2="88" y2="38" stroke="currentColor" strokeWidth="1" />
        <polygon points="16,38 36,12 56,38" stroke="currentColor" strokeWidth="1" />
        <polygon points="36,12 56,38 76,12" stroke="currentColor" strokeWidth="1" />
        <line x1="76" y1="12" x2="86" y2="38" stroke="currentColor" strokeWidth="1" />
        <circle cx="36" cy="12" r="2" stroke="currentColor" strokeWidth="1" />
        <circle cx="76" cy="12" r="2" stroke="currentColor" strokeWidth="1" />
        <circle cx="56" cy="38" r="2" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // MAT123: mechanics fulcrum, moment lever & equilibrium force triangle
  if (subjectId === "mat123") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <line x1="10" y1="42" x2="86" y2="42" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <polygon points="48,26 40,42 56,42" stroke="currentColor" strokeWidth="1" />
        <line x1="14" y1="22" x2="82" y2="29" stroke="currentColor" strokeWidth="1" />
        <line x1="22" y1="8" x2="22" y2="21" stroke="currentColor" strokeWidth="1" />
        <path d="M19 18L22 21.5L25 18" stroke="currentColor" strokeWidth="1" />
        <line x1="74" y1="12" x2="74" y2="27" stroke="currentColor" strokeWidth="1" />
        <path d="M71 24L74 27.5L77 24" stroke="currentColor" strokeWidth="1" />
        <circle cx="48" cy="25.5" r="2" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // MAT111: engineering calculus asymptotic limit curve & secant grid
  if (subjectId === "mat111") {
    return (
      <svg
        width="96"
        height="48"
        viewBox="0 0 96 48"
        fill="none"
        aria-hidden="true"
        className={baseClass}
      >
        <line x1="10" y1="39" x2="90" y2="39" stroke="currentColor" strokeWidth="1" />
        <line x1="18" y1="6" x2="18" y2="44" stroke="currentColor" strokeWidth="1" />
        <line x1="10" y1="14" x2="90" y2="14" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
        <path
          d="M20 38C28 36 34 22 46 18C58 14 72 14.5 88 14.5"
          stroke="currentColor"
          strokeWidth="1"
        />
        <line x1="26" y1="36" x2="64" y2="8" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
        <circle cx="42" cy="20.5" r="2.2" stroke="currentColor" strokeWidth="1" />
      </svg>
    );
  }

  // MAT114 / Calculus & Analytic Geometry: Cartesian axes, smooth curve & tangent/integral lattice
  return (
    <svg
      width="96"
      height="48"
      viewBox="0 0 96 48"
      fill="none"
      aria-hidden="true"
      className={baseClass}
    >
      {/* Coordinate axes */}
      <line x1="10" y1="40" x2="90" y2="40" stroke="currentColor" strokeWidth="1" />
      <line x1="16" y1="6" x2="16" y2="44" stroke="currentColor" strokeWidth="1" />
      {/* Riemann integral vertical slices */}
      <rect x="28" y="29" width="11" height="11" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="39" y="21" width="11" height="19" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
      <rect x="50" y="13" width="11" height="27" stroke="currentColor" strokeWidth="1" strokeDasharray="2 2" />
      {/* Smooth calculus curve & tangent point */}
      <path
        d="M12 37C26 36 38 26 52 15C62 7 74 7 88 12"
        stroke="currentColor"
        strokeWidth="1"
      />
      <line x1="34" y1="30" x2="70" y2="4" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="50" cy="17" r="2.2" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}
