"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Eye, FileText, X } from "lucide-react";
import type { PdfCategory, PdfResource, SubjectContentBundle } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { StudyPulse } from "@/components/ui/StudyPulse";
import { SmartSessionBanner } from "@/components/ui/SmartSessionBanner";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

type PdfFilter = "all" | PdfCategory;

interface OverviewTabProps {
  bundle: SubjectContentBundle;
  onStartSmartSession?: () => void;
}

export function OverviewTab({ bundle, onStartSmartSession }: OverviewTabProps) {
  const { subject, lectures, pdfs, questions } = bundle;
  const {
    uiLang,
    copy,
    getSubjectMastery,
    getSubjectMasteryState,
    getReadLessonCount,
    showToast,
  } = useRaim();

  const [filter, setFilter] = useState<PdfFilter>("all");
  const [previewPdf, setPreviewPdf] = useState<PdfResource | null>(null);

  useEffect(() => {
    if (!previewPdf) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewPdf(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [previewPdf]);

  const allLessonIds = useMemo(
    () => lectures.flatMap((ch) => ch.sections.map((s) => s.id)),
    [lectures]
  );

  const readCount = getReadLessonCount(subject.id, allLessonIds);
  const masteryPercent = getSubjectMastery(subject.id, subject.questionCount);
  const masteryState = getSubjectMasteryState(subject.id);
  const attemptsLogged = masteryState.history.length;
  const activeMistakes = Object.values(masteryState.questions).filter(
    (q) => q.inMistakeLog && q.mastery !== "mastered"
  ).length;

  const filterOptions = useMemo(
    () => [
      { value: "all" as const, label: copy.workspace.overview.filterAll },
      {
        value: "slides" as const,
        label: copy.workspace.overview.categories.slides,
      },
      {
        value: "summary" as const,
        label: copy.workspace.overview.categories.summary,
      },
      {
        value: "past-exam" as const,
        label: copy.workspace.overview.categories["past-exam"],
      },
    ],
    [copy]
  );

  const groupedPdfs = useMemo(() => {
    const filtered =
      filter === "all" ? pdfs : pdfs.filter((pdf) => pdf.category === filter);

    const groups = new Map<string, { label: string; items: PdfResource[] }>();
    for (const item of filtered) {
      const groupLabel =
        uiLang === "ar"
          ? item.lectureGroupAr ?? item.lectureGroup
          : item.lectureGroup;
      const existing = groups.get(groupLabel);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.set(groupLabel, { label: groupLabel, items: [item] });
      }
    }
    return Array.from(groups.values());
  }, [pdfs, filter, uiLang]);

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  return (
    <div className="space-y-6">
      {/* 4-Metric Subject KPI Strip (Rolling Odometers) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <SpecularCard className="rounded-[18px] p-5">
          <p className="text-[12px] text-[var(--text-secondary)]">
            {copy.workspace.overview.mastery}
          </p>
          <p className="mt-1 text-[28px] tracking-tight text-[var(--text-primary)]">
            <OdometerNumber value={masteryPercent} suffix="%" />
          </p>
        </SpecularCard>

        <SpecularCard className="rounded-[18px] p-5">
          <p className="text-[12px] text-[var(--text-secondary)]">
            {copy.workspace.overview.lessonsRead}
          </p>
          <p
            dir="ltr"
            className="mt-1 inline-flex items-baseline gap-1 font-sans font-semibold tracking-tight tabular-nums text-[28px] text-[var(--text-primary)]"
          >
            <OdometerNumber value={readCount} />
            <span className="text-[var(--text-tertiary)] font-normal">/</span>
            <span>{allLessonIds.length}</span>
          </p>
        </SpecularCard>

        <SpecularCard className="rounded-[18px] p-5">
          <p className="text-[12px] text-[var(--text-secondary)]">
            {copy.workspace.overview.attemptsLogged}
          </p>
          <p className="mt-1 text-[28px] tracking-tight text-[var(--text-primary)]">
            <OdometerNumber value={attemptsLogged} />
          </p>
        </SpecularCard>

        <SpecularCard className="rounded-[18px] p-5">
          <p className="text-[12px] text-[var(--text-secondary)]">
            {copy.workspace.overview.activeMistakes}
          </p>
          <p className="mt-1 text-[28px] tracking-tight text-[var(--status-wrong)]">
            <OdometerNumber value={activeMistakes} />
          </p>
        </SpecularCard>
      </div>

      {/* 10-Min Smart Session Quick Launch */}
      {onStartSmartSession && questions.length > 0 && (
        <SmartSessionBanner
          subject={subject}
          questions={questions}
          onStart={onStartSmartSession}
        />
      )}

      {/* 14-Day Study Pulse */}
      <StudyPulse />

      {/* Organized PDF & Materials Vault */}
      <SpecularCard as="section" className="rounded-[22px] p-5 sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between pb-6 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="text-[19px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.workspace.overview.vaultTitle}
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--text-secondary)] leading-relaxed">
              {copy.workspace.overview.vaultSubtitle}
            </p>
          </div>

          <div className="overflow-x-auto max-w-full">
            <SegmentedControl<PdfFilter>
              options={filterOptions}
              value={filter}
              onChange={setFilter}
              ariaLabel={copy.workspace.overview.vaultTitle}
              size="sm"
            />
          </div>
        </div>

        {groupedPdfs.length > 0 ? (
          <div className="mt-6 space-y-7">
            {groupedPdfs.map((group) => (
              <div key={group.label}>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-[12.5px] font-semibold text-[var(--text-tertiary)]">
                    {group.label}
                  </h3>
                  <span
                    dir="ltr"
                    className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
                  >
                    {group.items.length}
                  </span>
                </div>

                <ul className="divide-y divide-[var(--border-hairline)] rounded-xl bg-[var(--surface-subtle)]/55 px-4">
                  {group.items.map((pdf) => (
                    <li
                      key={pdf.id}
                      className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-elevated)] text-[var(--text-secondary)]">
                          <FileText className="h-4 w-4" strokeWidth={1.6} />
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[var(--surface-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                              {copy.workspace.overview.categories[pdf.category]}
                            </span>
                            {pdf.isNew && (
                              <span
                                className={`rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)] ${
                                  uiLang === "ar"
                                    ? "tracking-normal"
                                    : "font-mono tracking-[0.04em]"
                                }`}
                              >
                                {copy.workspace.overview.newBadge}
                              </span>
                            )}
                            {pdf.size && (
                              <span
                                dir="ltr"
                                className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
                              >
                                PDF · {pdf.size}
                              </span>
                            )}
                          </div>

                          <p className="mt-1.5 text-[14px] font-medium text-[var(--text-primary)] leading-snug text-start">
                            <bdi dir={contentDir} lang={subject.lang}>
                              {pdf.title}
                            </bdi>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 ps-12 sm:ps-0">
                        <button
                          type="button"
                          onClick={() => {
                            sound.bloom(true);
                            setPreviewPdf(pdf);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{copy.workspace.overview.viewPdf}</span>
                        </button>

                        <a
                          href={pdf.url}
                          download
                          onClick={(e) => {
                            e.preventDefault();
                            showToast(copy.workspace.overview.downloadStartedToast);
                          }}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 active:scale-[0.985]"
                        >
                          <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{copy.workspace.overview.downloadPdf}</span>
                        </a>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-[13.5px] text-[var(--text-secondary)]">
            {copy.workspace.overview.emptyPdfs}
          </div>
        )}
      </SpecularCard>

      {/* Inline PDF Preview Modal (Portaled to document.body) */}
      {previewPdf && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdf-preview-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
            onClick={() => {
              sound.bloom(false);
              setPreviewPdf(null);
            }}
          >
            <div
              className="relative overflow-hidden w-full max-w-lg rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/70"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12px] font-medium text-[var(--text-tertiary)]">
                {copy.workspace.overview.previewTitle}
              </span>
              <button
                type="button"
                onClick={() => {
              sound.bloom(false);
              setPreviewPdf(null);
            }}
                aria-label={copy.workspace.overview.closePreview}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <h3
              id="pdf-preview-title"
              dir={contentDir}
              lang={subject.lang}
              className="mt-3 text-[18px] font-semibold text-[var(--text-primary)] leading-snug text-start"
            >
              {previewPdf.title}
            </h3>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-secondary)]">
              <span className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 font-medium">
                {copy.workspace.overview.categories[previewPdf.category]}
              </span>
              {previewPdf.size && (
                <span dir="ltr" className="font-mono tabular-nums">
                  {previewPdf.size}
                </span>
              )}
              {previewPdf.updatedAt && (
                <span dir="ltr" className="font-mono tabular-nums">
                  {previewPdf.updatedAt}
                </span>
              )}
            </div>

            <div className="mt-5 rounded-xl bg-[var(--surface-subtle)] p-5 text-[13.5px] leading-[1.7] text-[var(--text-secondary)] space-y-2">
              <p>{copy.workspace.overview.previewNote}</p>
              <p
                dir="ltr"
                className="font-mono text-[12px] text-[var(--text-tertiary)] break-all"
              >
                {previewPdf.url}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
              sound.bloom(false);
              setPreviewPdf(null);
            }}
                className="rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                {copy.workspace.overview.closePreview}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewPdf(null);
                  showToast(copy.workspace.overview.downloadStartedToast);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] px-4 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors active:scale-[0.985] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.workspace.overview.downloadPdf}</span>
              </button>
            </div>
          </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
