import React from "react";

interface SectionDividerProps {
  className?: string;
}

function RegistrationMark() {
  return (
    <svg
      width="9"
      height="9"
      viewBox="0 0 9 9"
      fill="none"
      aria-hidden="true"
      className="shrink-0 text-[var(--text-tertiary)] opacity-45"
    >
      <path
        d="M4.5 0.5V8.5M0.5 4.5H8.5"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}

/**
 * Architectural hairline section divider with subtle corner & center
 * precision registration marks (+).
 */
export function SectionDivider({ className = "" }: SectionDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`px-5 ${className}`}
    >
      <div className="mx-auto max-w-[1100px] flex items-center gap-3">
        <RegistrationMark />
        <div className="h-px flex-1 bg-[var(--border-hairline)]" />
        <RegistrationMark />
        <div className="h-px flex-1 bg-[var(--border-hairline)]" />
        <RegistrationMark />
      </div>
    </div>
  );
}
