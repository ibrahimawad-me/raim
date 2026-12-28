"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  X,
} from "lucide-react";
import type {
  PdfCategory,
  PdfResource,
  SubjectContentBundle,
} from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { StudyPulse } from "@/components/ui/StudyPulse";
import { SmartSessionBanner } from "@/components/ui/SmartSessionBanner";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

type PdfFilter = "all" | PdfCategory;

const PDF_CATEGORY_ORDER: readonly PdfCategory[] = [
  "lecture",
  "summary",
  "bank",
  "sheet",
  "resource",
] as const;

const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

function getEmbedPreviewUrl(url: string, isExternal?: boolean): string {
  if (!isExternal) return url;
  // Convert Google Drive /file/d/<id>/view links to embeddable /preview URLs cleanly
  const driveMatch = /drive\.google\.com\/file\/d\/([^/]+)/i.exec(url);
  if (driveMatch) {
    return `https://drive.google.com/file/d/${driveMatch[1]}/preview`;
  }
  return url;
}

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
  } = useRaim();

  const [filter, setFilter] = useState<PdfFilter>("all");
  const [previewPdf, setPreviewPdf] = useState<PdfResource | null>(null);

  useEffect(() => {
    if (!previewPdf) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        sound.bloom(false);
        setPreviewPdf(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [previewPdf]);

  // Reset filter to "all" if switching subjects and active filter category has 0 files
  const activeCategories = useMemo(() => {
    const present = new Set<PdfCategory>();
    for (const item of pdfs) {
      present.add(item.category);
    }
    return PDF_CATEGORY_ORDER.filter((cat) => present.has(cat));
  }, [pdfs]);

  const effectiveFilter: PdfFilter =
    filter === "all" || activeCategories.includes(filter) ? filter : "all";

  const filterOptions = useMemo(
    () => [
      { value: "all" as const, label: copy.workspace.overview.filterAll },
      ...activeCategories.map((cat) => ({
        value: cat,
        label: copy.workspace.overview.categories[cat],
      })),
    ],
    [activeCategories, copy]
  );

  const visiblePdfs = useMemo(
    () =>
      effectiveFilter === "all"
        ? pdfs
        : pdfs.filter((pdf) => pdf.category === effectiveFilter),
    [pdfs, effectiveFilter]
  );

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

  const resolvePdfTitle = (pdf: PdfResource) =>
    uiLang === "ar" && pdf.titleAr ? pdf.titleAr : pdf.title;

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

      {/* Auto-Scanned PDF & Materials Vault */}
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

          {pdfs.length > 0 && filterOptions.length > 2 && (
            <div className="overflow-x-auto max-w-full">
              <SegmentedControl<PdfFilter>
                options={filterOptions}
                value={effectiveFilter}
                onChange={setFilter}
                ariaLabel={copy.workspace.overview.vaultTitle}
                size="sm"
              />
            </div>
          )}
        </div>

        {pdfs.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl recessed-well text-[var(--text-tertiary)]">
              <FolderOpen className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <p className="mt-3.5 text-[14px] font-medium text-[var(--text-secondary)]">
              {copy.workspace.overview.emptyPdfs}
            </p>
          </div>
        ) : visiblePdfs.length > 0 ? (
          <ul className="mt-5 divide-y divide-[var(--border-hairline)] rounded-xl bg-[var(--surface-subtle)]/55 px-4">
            {visiblePdfs.map((pdf) => {
              const titleText = resolvePdfTitle(pdf);
              const titleIsAr = ARABIC_CHAR_RE.test(titleText);

              return (
                <li
                  key={pdf.id}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] text-[var(--text-secondary)]">
                      <FileText className="h-4 w-4" strokeWidth={1.6} />
                    </span>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                          {copy.workspace.overview.categories[pdf.category]}
                        </span>

                        {pdf.sizeLabel && (
                          <span
                            dir="ltr"
                            className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
                          >
                            PDF · {pdf.sizeLabel}
                          </span>
                        )}

                        {pdf.isExternal && (
                          <span className="rounded-md bg-[var(--surface-elevated)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-tertiary)]">
                            {copy.workspace.overview.externalLinkBadge}
                          </span>
                        )}
                      </div>

                      <p
                        className={`mt-1.5 text-[14px] font-medium text-[var(--text-primary)] leading-snug text-start ${
                          titleIsAr ? "tracking-normal" : ""
                        }`}
                      >
                        <bdi
                          dir={titleIsAr ? "rtl" : "ltr"}
                          lang={titleIsAr ? "ar" : "en"}
                        >
                          {titleText}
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

                    {pdf.isExternal ? (
                      <a
                        href={pdf.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => sound.thock()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 active:scale-[0.985]"
                      >
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>{copy.workspace.overview.downloadPdf}</span>
                      </a>
                    ) : (
                      <a
                        href={pdf.url}
                        download={pdf.fileName ?? true}
                        onClick={() => sound.thock()}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 active:scale-[0.985]"
                      >
                        <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>{copy.workspace.overview.downloadPdf}</span>
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="py-10 text-center text-[13.5px] text-[var(--text-secondary)]">
            {copy.workspace.overview.emptyFilteredPdfs}
          </div>
        )}
      </SpecularCard>

      {/* Portaled Inline PDF Preview Modal (iframe + mobile Open Full PDF action) */}
      {previewPdf && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pdf-preview-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-6 bg-black/65 dark:bg-black/75 backdrop-blur-md no-print"
            onClick={() => {
              sound.bloom(false);
              setPreviewPdf(null);
            }}
          >
            <div
              className="relative overflow-hidden w-full max-w-4xl h-[86dvh] flex flex-col rounded-[24px] surface-card anodized-grain p-4 sm:p-6 shadow-2xl shadow-black/30 dark:shadow-black/75"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Top Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[var(--border-hairline)] shrink-0">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-tertiary)]">
                    <span>{copy.workspace.overview.previewTitle}</span>
                    <span>·</span>
                    <span>
                      {copy.workspace.overview.categories[previewPdf.category]}
                    </span>
                    {previewPdf.sizeLabel && (
                      <>
                        <span>·</span>
                        <span dir="ltr" className="font-mono tabular-nums">
                          {previewPdf.sizeLabel}
                        </span>
                      </>
                    )}
                  </div>
                  <h3
                    id="pdf-preview-title"
                    className="mt-1 text-[15px] sm:text-[16.5px] font-semibold text-[var(--text-primary)] truncate text-start"
                  >
                    <bdi
                      dir={
                        ARABIC_CHAR_RE.test(resolvePdfTitle(previewPdf))
                          ? "rtl"
                          : "ltr"
                      }
                    >
                      {resolvePdfTitle(previewPdf)}
                    </bdi>
                  </h3>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={previewPdf.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => sound.tick()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors"
                  >
                    <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{copy.workspace.overview.openFullPdf}</span>
                  </a>

                  {!previewPdf.isExternal && (
                    <a
                      href={previewPdf.url}
                      download={previewPdf.fileName ?? true}
                      onClick={() => sound.thock()}
                      className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3 text-[12px] font-medium text-[var(--btn-primary-fg)] transition-colors"
                    >
                      <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>{copy.workspace.overview.downloadPdf}</span>
                    </a>
                  )}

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
              </div>

              {/* Embedded PDF Frame */}
              <div className="mt-3.5 flex-1 min-h-0 overflow-hidden rounded-[14px] recessed-well">
                <iframe
                  src={getEmbedPreviewUrl(
                    previewPdf.url,
                    previewPdf.isExternal
                  )}
                  title={resolvePdfTitle(previewPdf)}
                  className="w-full h-full border-0 bg-white"
                />
              </div>

              <p className="mt-2.5 text-[11.5px] text-[var(--text-tertiary)] shrink-0">
                {copy.workspace.overview.previewNote}
              </p>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
