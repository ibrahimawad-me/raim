"use client";

import React from "react";
import { sound } from "@/lib/sound";

interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  id?: string;
}

export function ToggleSwitch({
  checked,
  onChange,
  label,
  id,
}: ToggleSwitchProps) {
  return (
    <label
      htmlFor={id}
      className="inline-flex items-center justify-between gap-3 cursor-pointer select-none"
    >
      <span className="text-[13px] font-medium text-[var(--text-primary)]">
        {label}
      </span>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => {
          sound.toggle(!checked);
          onChange(!checked);
        }}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-elevated)] cursor-pointer ${
          checked
            ? "bg-[var(--accent)] border-[var(--accent)]"
            : "bg-[var(--surface-subtle)] border-[var(--border-strong)]"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-3.5 w-3.5 rounded-full bg-white shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            checked
              ? "translate-x-[17px] rtl:-translate-x-[17px]"
              : "translate-x-[2px] rtl:-translate-x-[2px]"
          }`}
        />
      </button>
    </label>
  );
}
