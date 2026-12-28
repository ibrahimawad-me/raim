"use client";

import React from "react";
import { Minimize2 } from "lucide-react";
import { useRaim } from "@/lib/providers";

export function FocusModePill() {
  const { focusMode, setFocusMode, copy } = useRaim();

  if (!focusMode) return null;

  return (
    <button
      type="button"
      onClick={() => setFocusMode(false)}
      className="fixed top-4 end-4 z-50 inline-flex items-center gap-2 rounded-full surface-card backdrop-blur-xl px-3.5 py-1.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 active:scale-[0.985] cursor-pointer no-print"
    >
      <Minimize2 className="h-3.5 w-3.5 text-[var(--accent)]" strokeWidth={1.6} />
      <span>{copy.focus.pillText}</span>
    </button>
  );
}
