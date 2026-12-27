"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import { useRaim } from "@/lib/providers";

export function AboutModal() {
  const { aboutModalOpen, closeAboutModal, copy, uiLang } = useRaim();

  useEffect(() => {
    if (!aboutModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAboutModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [aboutModalOpen, closeAboutModal]);

  if (!aboutModalOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 dark:bg-black/65 backdrop-blur-xs no-print"
      onClick={closeAboutModal}
    >
      <div
        className="w-full max-w-lg rounded-2xl surface-card p-6 sm:p-7 shadow-xl shadow-black/10 dark:shadow-black/50"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <span
            className={`text-[11.5px] font-medium text-[var(--text-tertiary)] ${
              uiLang === "ar"
                ? "tracking-normal"
                : "font-mono uppercase tracking-[0.14em]"
            }`}
          >
            {copy.about.eyebrow}
          </span>
          <button
            type="button"
            onClick={closeAboutModal}
            aria-label={copy.about.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <div
            dir="ltr"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] font-mono text-[13px] font-semibold tracking-[0.06em] text-[var(--text-primary)]"
          >
            IA
          </div>
          <div>
            <h2
              id="about-modal-title"
              className="text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal"
            >
              {copy.about.name}
            </h2>
            <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
              {copy.about.role}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-3 text-[14px] leading-[1.7] text-[var(--text-secondary)]">
          <p>{copy.about.body1}</p>
          <p>{copy.about.body2}</p>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={closeAboutModal}
            className="rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
          >
            {copy.about.close}
          </button>
        </div>
      </div>
    </div>
  );
}
