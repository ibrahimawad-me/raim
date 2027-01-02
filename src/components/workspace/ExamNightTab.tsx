"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, FileDown, FileText, Loader2 } from "lucide-react";
import type { ExamNightSheet, SubjectContentBundle } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { RichText } from "@/components/workspace/RichText";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";

interface ExamNightTabProps {
  bundle: SubjectContentBundle;
}

function hasExamNightArabicLayer(sheet?: ExamNightSheet): boolean {
  if (!sheet) return false;
  return (
    sheet.keyNumbers.some((k) => Boolean(k.labelAr || k.valueAr || k.noteAr)) ||
    sheet.distinctions.some((d) =>
      Boolean(
        d.leftLabelAr ||
          d.rightLabelAr ||
          d.leftDetailAr ||
          d.rightDetailAr ||
          d.examTrapAr
      )
    ) ||
    sheet.keyFormulasOrProofs.some((f) => Boolean(f.titleAr || f.noteAr))
  );
}

export function ExamNightTab({ bundle }: ExamNightTabProps) {
  const { subject, examNightSheet } = bundle;
  const { uiLang, copy, showToast } = useRaim();
  const [exporting, setExporting] = useState(false);

  const hasArabicLayer = useMemo(
    () => hasExamNightArabicLayer(examNightSheet),
    [examNightSheet]
  );

  // Sync Exam Night reading mode automatically with global EN | AR switcher
  const [sheetMode, setSheetMode] = useState<"en" | "ar">(
    hasArabicLayer && uiLang === "ar" ? "ar" : "en"
  );

  useEffect(() => {
    if (!hasArabicLayer) {
      setSheetMode("en");
      return;
    }
    setSheetMode(uiLang === "ar" ? "ar" : "en");
  }, [uiLang, hasArabicLayer]);

  const isNativeAr = subject.lang === "ar";
  const useArabicView = isNativeAr || (hasArabicLayer && sheetMode === "ar");
  const contentDir = useArabicView ? "rtl" : "ltr";
  const contentLang = useArabicView ? "ar" : subject.lang;

  const handleSavePdf = async () => {
    if (!examNightSheet || exporting) return;
    sound.thock();
    setExporting(true);
    try {
      const { exportExamNightPdf } = await import("@/lib/pdf-export");
      await exportExamNightPdf(
        subject,
        examNightSheet,
        copy,
        hasArabicLayer ? sheetMode : "en"
      );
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
      {/* Header, EN | مصري Toggle & Direct Save-as-PDF Trigger */}
      <SpecularCard className="rounded-[22px] p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
            {copy.workspace.examNight.title}
          </h2>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            {copy.workspace.examNight.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0 self-start sm:self-center">
          {hasArabicLayer && (
            <div
              dir="ltr"
              role="group"
              aria-label={copy.workspace.learn.lessonModeAria}
              className="inline-flex h-10 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 text-[12px] font-medium"
            >
              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  setSheetMode("en");
                }}
                className={`h-8 rounded-full px-3 transition-colors cursor-pointer ${
                  sheetMode === "en"
                    ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {copy.workspace.learn.lessonModeEn}
              </button>
              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  setSheetMode("ar");
                }}
                className={`h-8 rounded-full px-3 transition-colors cursor-pointer ${
                  sheetMode === "ar"
                    ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {copy.workspace.learn.lessonModeMasri}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSavePdf}
            disabled={exporting}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-60 px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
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
        </div>
      </SpecularCard>

      {/* Section 1: Key Numbers & Rules */}
      <section className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.examNight.keyNumbersTitle}
        </h3>

        <div
          dir={contentDir}
          lang={contentLang}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {examNightSheet.keyNumbers.map((item, idx) => {
            const valueText =
              useArabicView && item.valueAr ? item.valueAr : item.value;
            const labelText =
              useArabicView && item.labelAr ? item.labelAr : item.label;
            const noteText =
              useArabicView && item.noteAr ? item.noteAr : item.note;
            const valueIsLtr =
              item.isNumeric || !(useArabicView && item.valueAr);

            return (
              <SpecularCard
                key={idx}
                className="rounded-2xl p-5 text-start print-card"
              >
                <div
                  dir={valueIsLtr ? "ltr" : contentDir}
                  className={`text-[20px] sm:text-[22px] font-semibold text-[var(--text-primary)] leading-tight ${
                    item.isNumeric
                      ? "inline-block font-sans tracking-tight tabular-nums"
                      : "tracking-normal"
                  }`}
                >
                  {valueText}
                </div>
                <p className="mt-2 text-[13.5px] font-medium text-[var(--text-primary)] leading-snug">
                  <RichText text={labelText} />
                </p>
                {noteText && (
                  <p className="mt-1.5 text-[12.5px] leading-[1.68] text-[var(--text-secondary)]">
                    <RichText text={noteText} />
                  </p>
                )}
              </SpecularCard>
            );
          })}
        </div>
      </section>

      {/* Section 2: Subtle Distinctions & Traps */}
      <section className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.examNight.distinctionsTitle}
        </h3>

        <div dir={contentDir} lang={contentLang} className="space-y-4">
          {examNightSheet.distinctions.map((item, idx) => {
            const leftLabel =
              useArabicView && item.leftLabelAr
                ? item.leftLabelAr
                : item.leftLabel;
            const rightLabel =
              useArabicView && item.rightLabelAr
                ? item.rightLabelAr
                : item.rightLabel;
            const leftDetail =
              useArabicView && item.leftDetailAr
                ? item.leftDetailAr
                : item.leftDetail;
            const rightDetail =
              useArabicView && item.rightDetailAr
                ? item.rightDetailAr
                : item.rightDetail;
            const examTrap =
              useArabicView && item.examTrapAr
                ? item.examTrapAr
                : item.examTrap;

            return (
              <SpecularCard
                key={idx}
                className="rounded-2xl overflow-hidden text-start"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[var(--border-hairline)]">
                  <div className="p-5 sm:p-6">
                    <h4
                      className={`text-[15.5px] font-semibold text-[var(--text-primary)] ${
                        useArabicView ? "tracking-normal" : "tracking-[-0.015em]"
                      }`}
                    >
                      <RichText text={leftLabel} />
                    </h4>
                    <p className="mt-2 text-[13.5px] leading-[1.75] text-[var(--text-secondary)]">
                      <RichText text={leftDetail} />
                    </p>
                  </div>

                  <div className="p-5 sm:p-6">
                    <h4
                      className={`text-[15.5px] font-semibold text-[var(--text-primary)] ${
                        useArabicView ? "tracking-normal" : "tracking-[-0.015em]"
                      }`}
                    >
                      <RichText text={rightLabel} />
                    </h4>
                    <p className="mt-2 text-[13.5px] leading-[1.75] text-[var(--text-secondary)]">
                      <RichText text={rightDetail} />
                    </p>
                  </div>
                </div>

                {examTrap && (
                  <div className="border-t border-[var(--border-hairline)] bg-[var(--status-warning-bg)] px-5 py-3.5 sm:px-6 flex items-start gap-2.5 text-[13px] leading-[1.7]">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]"
                      strokeWidth={1.6}
                    />
                    <div className="text-[var(--text-primary)]">
                      <span className="font-semibold text-[var(--status-warning)] me-1.5">
                        {copy.workspace.examNight.examTrapLabel}:
                      </span>
                      <RichText text={examTrap} />
                    </div>
                  </div>
                )}
              </SpecularCard>
            );
          })}
        </div>
      </section>

      {/* Section 3: Key Formulas & Code Patterns */}
      <section className="space-y-4">
        <h3 className="text-[14px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.examNight.formulasTitle}
        </h3>

        <div
          dir={contentDir}
          lang={contentLang}
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {examNightSheet.keyFormulasOrProofs.map((item, idx) => {
            const titleText =
              useArabicView && item.titleAr ? item.titleAr : item.title;
            const noteText =
              useArabicView && item.noteAr ? item.noteAr : item.note;

            return (
              <SpecularCard
                key={idx}
                className="rounded-2xl p-5 sm:p-6 text-start"
              >
                <h4 className="text-[14px] font-semibold text-[var(--accent)]">
                  <RichText text={titleText} />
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

                {noteText && (
                  <p className="mt-3 text-[13px] leading-[1.7] text-[var(--text-secondary)]">
                    <RichText text={noteText} />
                  </p>
                )}
              </SpecularCard>
            );
          })}
        </div>
      </section>
    </div>
  );
}
