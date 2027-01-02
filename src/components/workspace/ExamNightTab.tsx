"use client";

import React, { useState } from "react";
import { AlertTriangle, FileDown, FileText, Loader2 } from "lucide-react";
import type { SubjectContentBundle } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";

interface ExamNightTabProps {
  bundle: SubjectContentBundle;
}

export function ExamNightTab({ bundle }: ExamNightTabProps) {
  const { subject, examNightSheet } = bundle;
  const { copy, showToast } = useRaim();
  const [exporting, setExporting] = useState(false);

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  const handleSavePdf = async () => {
    if (!examNightSheet || exporting) return;
    sound.thock();
    setExporting(true);
    try {
      const { exportExamNightPdf } = await import("@/lib/pdf-export");
      await exportExamNightPdf(subject, examNightSheet, copy);
      sound.confirm();
      showToast(copy.workspace.examNight.pdfSavedToast);
    } catch {
      sound.wrong();
      showToast(copy.workspace.examNight.pdfErrorToast);
    } finally {
      setExporting(false);
    }
  };

  const hasContent =
    Boolean(examNightSheet) &&
    ((examNightSheet?.keyNumbers.length ?? 0) > 0 ||
      (examNightSheet?.distinctions.length ?? 0) > 0 ||
      (examNightSheet?.keyFormulasOrProofs.length ?? 0) > 0);

  if (!examNightSheet || !hasContent) {
    return (
      <div className="surface-card rounded-2xl p-8 sm:p-10 text-center">
        <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
          <FileText className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <h3 className="mt-4 text-[16px] font-semibold text-[var(--text-primary)]">
          {copy.workspace.examNight.emptyTitle}
        </h3>
        <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
          {copy.workspace.examNight.emptyBody}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header & Direct Save-as-PDF Trigger */}
      <SpecularCard className="rounded-[22px] p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
            {copy.workspace.examNight.title}
          </h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            {copy.workspace.examNight.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSavePdf}
          disabled={exporting}
          className="inline-flex h-10 shrink-0 self-start sm:self-center items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
        >
          {exporting ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
          ) : (
            <FileDown className="h-4 w-4" strokeWidth={1.6} />
          )}
          <span>
            {exporting
              ? copy.workspace.examNight.generatingPdf
              : copy.workspace.examNight.savePdfButton}
          </span>
        </button>
      </SpecularCard>

      {/* Section 1: Key Numbers & Rules */}
      <section className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.examNight.keyNumbersTitle}
        </h3>

        <div
          dir={contentDir}
          lang={subject.lang}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {examNightSheet.keyNumbers.map((item, idx) => (
            <SpecularCard key={idx} className="rounded-2xl p-5 text-start print-card">
              <div
                dir={item.isNumeric ? "ltr" : contentDir}
                className={`text-[22px] font-semibold text-[var(--text-primary)] leading-tight ${
                  item.isNumeric
                    ? "inline-block font-sans tracking-tight tabular-nums"
                    : "tracking-normal"
                }`}
              >
                {item.value}
              </div>
              <p className="mt-2 text-[13.5px] font-medium text-[var(--text-primary)] leading-snug">
                {item.label}
              </p>
              {item.note && (
                <p className="mt-1.5 text-[12.5px] leading-[1.6] text-[var(--text-secondary)]">
                  {item.note}
                </p>
              )}
            </SpecularCard>
          ))}
        </div>
      </section>

      {/* Section 2: Subtle Distinctions & Traps (Side-by-Side Comparison Cards) */}
      <section className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.examNight.distinctionsTitle}
        </h3>

        <div dir={contentDir} lang={subject.lang} className="space-y-4">
          {examNightSheet.distinctions.map((item, idx) => (
            <SpecularCard
              key={idx}
              className="rounded-2xl overflow-hidden text-start"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[var(--border-hairline)]">
                <div className="p-5 sm:p-6">
                  <h4
                    className={`text-[15.5px] font-semibold text-[var(--text-primary)] ${
                      isNativeAr ? "tracking-normal" : "tracking-[-0.015em]"
                    }`}
                  >
                    {item.leftLabel}
                  </h4>
                  <p className="mt-2 text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                    {item.leftDetail}
                  </p>
                </div>

                <div className="p-5 sm:p-6">
                  <h4
                    className={`text-[15.5px] font-semibold text-[var(--text-primary)] ${
                      isNativeAr ? "tracking-normal" : "tracking-[-0.015em]"
                    }`}
                  >
                    {item.rightLabel}
                  </h4>
                  <p className="mt-2 text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                    {item.rightDetail}
                  </p>
                </div>
              </div>

              {item.examTrap && (
                <div className="border-t border-[var(--border-hairline)] bg-[var(--status-warning-bg)] px-5 py-3.5 sm:px-6 flex items-start gap-2.5 text-[13px] leading-[1.65]">
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]"
                    strokeWidth={1.6}
                  />
                  <div className="text-[var(--text-primary)]">
                    <span className="font-semibold text-[var(--status-warning)] me-1.5">
                      {copy.workspace.examNight.examTrapLabel}:
                    </span>
                    <span>{item.examTrap}</span>
                  </div>
                </div>
              )}
            </SpecularCard>
          ))}
        </div>
      </section>

      {/* Section 3: Key Formulas & Code Patterns (NEVER font-mono on Arabic text) */}
      <section className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.examNight.formulasTitle}
        </h3>

        <div
          dir={contentDir}
          lang={subject.lang}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {examNightSheet.keyFormulasOrProofs.map((item, idx) => (
            <SpecularCard key={idx} className="rounded-2xl p-5 sm:p-6 text-start">
              <h4 className="text-[14px] font-semibold text-[var(--accent)]">
                {item.title}
              </h4>

              {item.isCode ? (
                <pre
                  dir="ltr"
                  lang="en"
                  translate="no"
                  className="mt-3 overflow-x-auto rounded-xl bg-[var(--surface-subtle)] p-3.5 font-mono text-[12.5px] leading-[1.6] text-[var(--text-primary)] text-left"
                >
                  <code>{item.expression}</code>
                </pre>
              ) : (
                <p className="mt-3 rounded-xl bg-[var(--surface-subtle)] p-3.5 text-[14px] font-medium leading-[1.7] text-[var(--text-primary)]">
                  {item.expression}
                </p>
              )}

              {item.note && (
                <p className="mt-3 text-[13px] leading-[1.65] text-[var(--text-secondary)]">
                  {item.note}
                </p>
              )}
            </SpecularCard>
          ))}
        </div>
      </section>
    </div>
  );
}
