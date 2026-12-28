"use client";

import React from "react";
import { useRaim } from "@/lib/providers";
import { RaimLogo } from "@/components/ui/RaimLogo";

export function Footer() {
  const {
    focusMode,
    copy,
    openAboutModal,
    openReportModal,
    openShortcutsModal,
  } = useRaim();

  if (focusMode) return null;

  return (
    <footer className="relative z-[2] pt-8 pb-28 md:pb-8 px-5 border-t border-[var(--border-hairline)] no-print">
      <div className="mx-auto flex max-w-[1140px] flex-col items-center justify-between gap-3 text-[12px] text-[var(--text-secondary)] sm:flex-row">
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span
            dir="ltr"
            lang="en"
            className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-primary)]"
          >
            <RaimLogo size={16} />
            <span>Raim</span>
          </span>
          <span aria-hidden="true" className="text-[var(--text-tertiary)]">
            ·
          </span>
          <span>{copy.footer.credit}</span>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => openReportModal(copy.report.generalContext)}
            className="hover:text-[var(--text-primary)] transition-colors duration-200 cursor-pointer"
          >
            {copy.footer.reportMistake}
          </button>
          <button
            type="button"
            onClick={openShortcutsModal}
            className="hover:text-[var(--text-primary)] transition-colors duration-200 cursor-pointer"
          >
            {copy.footer.shortcuts}
          </button>
          <button
            type="button"
            onClick={openAboutModal}
            className="hover:text-[var(--text-primary)] transition-colors duration-200 cursor-pointer"
          >
            {copy.footer.aboutRaim}
          </button>
        </div>
      </div>
    </footer>
  );
}
