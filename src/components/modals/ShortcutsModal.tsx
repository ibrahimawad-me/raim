"use client";

import React, { useEffect } from "react";
import { Keyboard, X } from "lucide-react";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";

export function ShortcutsModal() {
  const { shortcutsModalOpen, closeShortcutsModal, copy } = useRaim();

  useEffect(() => {
    if (!shortcutsModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeShortcutsModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [shortcutsModalOpen, closeShortcutsModal]);

  if (!shortcutsModalOpen) return null;

  const rows = [
    { label: copy.shortcuts.openSpotlight, keys: "⌘K / /" },
    { label: copy.shortcuts.toggleFocus, keys: "Z" },
    { label: copy.shortcuts.selectOption, keys: "1–4 / A–D" },
    { label: copy.shortcuts.navigate, keys: "← → / Enter" },
    { label: copy.shortcuts.toggleHint, keys: "H" },
    { label: copy.shortcuts.toggleBookmark, keys: "F" },
    { label: copy.shortcuts.toggleFlag, keys: "M" },
    { label: copy.shortcuts.openHelp, keys: "?" },
  ];

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
        onClick={closeShortcutsModal}
      >
        <div
          className="relative overflow-hidden w-full max-w-md rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/70"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-primary)]">
              <Keyboard className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <h2
              id="shortcuts-modal-title"
              className="text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal"
            >
              {copy.shortcuts.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeShortcutsModal}
            aria-label={copy.shortcuts.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <p className="mt-3 text-[13.5px] leading-[1.65] text-[var(--text-secondary)]">
          {copy.shortcuts.subtitle}
        </p>

        <div className="mt-5 divide-y divide-[var(--border-hairline)] rounded-[14px] recessed-well px-4">
          {rows.map((row) => (
            <div
              key={row.keys}
              className="flex items-center justify-between gap-3 py-3 text-[13px]"
            >
              <span className="text-[var(--text-secondary)]">{row.label}</span>
              <kbd
                dir="ltr"
                className="rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-[11.5px] font-medium text-[var(--text-primary)] tabular-nums"
              >
                {row.keys}
              </kbd>
            </div>
          ))}
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={closeShortcutsModal}
            className="rounded-full bg-[var(--btn-primary-bg)] px-5 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors active:scale-[0.985] cursor-pointer"
          >
            {copy.shortcuts.close}
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
