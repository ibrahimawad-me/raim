"use client";

import React, { useEffect, useState } from "react";
import { Flag, X } from "lucide-react";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";

export function ReportModal() {
  const { reportContext, closeReportModal, submitReport, showToast, copy } =
    useRaim();
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (reportContext === null) return;
    setMessage("");
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeReportModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [reportContext, closeReportModal]);

  if (reportContext === null) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!message.trim()) return;
    submitReport(reportContext, message);
    closeReportModal();
    showToast(copy.report.submittedToast);
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
        onClick={closeReportModal}
      >
        <form
          onSubmit={handleSubmit}
          className="relative overflow-hidden w-full max-w-md rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/70"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)]">
              <Flag className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <h2
              id="report-modal-title"
              className="text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal"
            >
              {copy.report.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeReportModal}
            aria-label={copy.report.cancel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <p className="mt-3 text-[13.5px] leading-[1.65] text-[var(--text-secondary)]">
          {copy.report.subtitle}
        </p>

        <div className="mt-4 rounded-xl bg-[var(--surface-subtle)] px-3.5 py-2.5 text-[12.5px] flex items-center justify-between gap-2">
          <span className="text-[var(--text-tertiary)] shrink-0">
            {copy.report.itemLabel}
          </span>
          <span className="font-medium text-[var(--text-primary)] truncate">
            {reportContext}
          </span>
        </div>

        <textarea
          rows={4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={copy.report.placeholder}
          required
          className="mt-4 w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-3.5 py-3 text-[13.5px] leading-[1.6] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)] resize-none"
        />

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={closeReportModal}
            className="rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 cursor-pointer"
          >
            {copy.report.cancel}
          </button>
          <button
            type="submit"
            disabled={!message.trim()}
            className="rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-45 transition-colors duration-200 active:scale-[0.985] cursor-pointer"
          >
            {copy.report.submit}
          </button>
        </div>
      </form>
      </div>
    </ModalPortal>
  );
}
