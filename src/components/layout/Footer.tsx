"use client";

import React from "react";
import { useRaim } from "@/lib/providers";

export function Footer() {
  const { copy, openAboutModal, openReportModal } = useRaim();

  return (
    <footer className="mt-16 border-t border-[var(--border-hairline)] no-print">
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-4 py-6 text-[13px] text-[var(--text-tertiary)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            dir="ltr"
            lang="en"
            className="font-semibold text-[var(--text-primary)]"
          >
            Raim
          </span>
          <span aria-hidden="true">·</span>
          <span className="leading-relaxed">{copy.footer.credit}</span>
        </div>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => openReportModal(copy.report.generalContext)}
            className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
          >
            {copy.footer.reportMistake}
          </button>
          <button
            type="button"
            onClick={openAboutModal}
            className="font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
          >
            {copy.footer.aboutRaim}
          </button>
        </div>
      </div>
    </footer>
  );
}
