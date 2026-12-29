"use client";

import React, { useEffect } from "react";
import { ArrowRight, X } from "lucide-react";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { sound } from "@/lib/sound";

export function HowRaimWorksModal() {
  const {
    howRaimWorksModalOpen,
    closeHowRaimWorksModal,
    openQuickPracticeModal,
    uiLang,
    copy,
  } = useRaim();

  useEffect(() => {
    if (!howRaimWorksModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeHowRaimWorksModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [howRaimWorksModalOpen, closeHowRaimWorksModal]);

  if (!howRaimWorksModalOpen) return null;

  const steps = [
    {
      num: "01",
      title: copy.howItWorks.step1Title,
      body: copy.howItWorks.step1Body,
    },
    {
      num: "02",
      title: copy.howItWorks.step2Title,
      body: copy.howItWorks.step2Body,
    },
    {
      num: "03",
      title: copy.howItWorks.step3Title,
      body: copy.howItWorks.step3Body,
    },
  ];

  const handleStartWarmup = () => {
    sound.thock();
    closeHowRaimWorksModal();
    openQuickPracticeModal({ mode: "warmup" });
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="how-raim-works-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/15 dark:bg-black/75 backdrop-blur-md no-print"
        onClick={closeHowRaimWorksModal}
      >
        <div
          className="relative overflow-hidden w-full max-w-lg rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-2xl dark:shadow-black/75"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p
                className={`text-[11px] font-medium text-[var(--text-tertiary)] ${
                  uiLang === "ar"
                    ? "tracking-normal"
                    : "font-mono text-[10.5px] uppercase tracking-[0.16em]"
                }`}
              >
                {copy.howItWorks.eyebrow}
              </p>
              <h2
                id="how-raim-works-title"
                className="mt-1 text-[19px] sm:text-[21px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal"
              >
                {copy.howItWorks.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={closeHowRaimWorksModal}
              aria-label={copy.howItWorks.close}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          <p className="mt-2 text-[13.5px] leading-[1.6] text-[var(--text-secondary)]">
            {copy.howItWorks.subtitle}
          </p>

          <div className="mt-5 divide-y divide-[var(--border-hairline)] rounded-[16px] recessed-well px-4">
            {steps.map((step) => (
              <div
                key={step.num}
                className="flex items-start gap-3.5 py-3.5 text-start"
              >
                <span
                  dir="ltr"
                  className="mt-0.5 inline-flex h-6 w-7 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-elevated)] font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
                >
                  {step.num}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-[13.5px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.015em] rtl:tracking-normal">
                    {step.title}
                  </h3>
                  <p className="mt-0.5 text-[12.5px] leading-[1.55] text-[var(--text-secondary)]">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeHowRaimWorksModal}
              className="h-10 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              {copy.howItWorks.close}
            </button>

            <button
              type="button"
              onClick={handleStartWarmup}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <span>{copy.howItWorks.warmupCta}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
