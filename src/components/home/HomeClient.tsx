"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookMarked, Terminal } from "lucide-react";
import {
  ACADEMIC_LEVELS,
  ACADEMIC_SEMESTERS,
  TOTAL_VERIFIED_QUESTIONS,
  getSubjectById,
  getSubjectsByTerm,
  isSubjectOpen,
} from "@/content/registry";
import type { AcademicLevel, AcademicSemester } from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StudyPulse } from "@/components/ui/StudyPulse";
import { SubjectCard } from "@/components/home/SubjectCard";
import { FounderColophon } from "@/components/home/FounderColophon";

export function HomeClient() {
  const {
    uiLang,
    copy,
    hasGenuineHistory,
    totalAnsweredQuestions,
    lastVisited,
    recordVisit,
    openQuickPracticeModal,
  } = useRaim();

  const [selectedLevel, setSelectedLevel] = useState<AcademicLevel>(1);
  const [selectedSemester, setSelectedSemester] =
    useState<AcademicSemester>(1);

  // Returning user subject ONLY when genuine history exists in localStorage (never hardcoded PHY211)
  const resumeSubject = useMemo(() => {
    if (!hasGenuineHistory) return null;
    const candidate = getSubjectById(lastVisited.subjectId);
    if (candidate && isSubjectOpen(candidate.status)) return candidate;
    return null;
  }, [hasGenuineHistory, lastVisited.subjectId]);

  const resumeHref = useMemo(() => {
    if (!resumeSubject) return "/";
    const params = new URLSearchParams();
    if (lastVisited.tab && lastVisited.tab !== "overview") {
      params.set("tab", lastVisited.tab);
    }
    if (lastVisited.lessonId) {
      params.set("lesson", lastVisited.lessonId);
    }
    const qs = params.toString();
    return qs
      ? `/subjects/${resumeSubject.id}?${qs}`
      : `/subjects/${resumeSubject.id}`;
  }, [lastVisited.tab, lastVisited.lessonId, resumeSubject]);

  const levelOptions = useMemo(
    () =>
      ACADEMIC_LEVELS.map((level) => ({
        value: level,
        label: copy.curriculum.levelShort(level),
      })),
    [copy]
  );

  const semesterOptions = useMemo(
    () =>
      ACADEMIC_SEMESTERS.map((semester) => ({
        value: semester,
        label: copy.curriculum.semesterShort(semester),
      })),
    [copy]
  );

  const filteredSubjects = useMemo(
    () => getSubjectsByTerm(selectedLevel, selectedSemester),
    [selectedLevel, selectedSemester]
  );

  return (
    <div className="w-full">
      {/* 1. Poised Editorial Masthead (Compact rhythm so Subject Cards anchor above the fold) */}
      <section className="relative hero-studio-sheen anodized-grain overflow-hidden border-b border-[var(--border-hairline)] pt-5 pb-5 sm:pt-8 sm:pb-7 px-4 sm:px-6">
        <div className="relative z-10 mx-auto max-w-[900px] text-center flex flex-col items-center">
          <div
            className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/85 text-[var(--text-secondary)] mb-3 ${
              uiLang === "ar"
                ? "text-[11.5px] font-medium tracking-normal"
                : "font-mono text-[10.5px] uppercase tracking-[0.16em]"
            }`}
          >
            <span aria-hidden="true" className="telemetry-dot" />
            <span>{copy.hero.eyebrow}</span>
          </div>

          <h1
            className={`hero-headline font-semibold ${
              uiLang === "ar"
                ? "text-[clamp(1.65rem,3.6vw,2.6rem)] leading-[1.24] tracking-normal"
                : "text-[clamp(1.75rem,3.5vw,2.75rem)] leading-[1.08] tracking-[-0.03em]"
            }`}
          >
            {copy.hero.title}
          </h1>

          <p className="mt-2 text-[13.5px] sm:text-[15px] leading-[1.55] text-[var(--text-secondary)] max-w-[54ch]">
            {copy.hero.subtitle}
          </p>

          {/* Single Poised Action Row */}
          <div className="mt-4 sm:mt-5 flex flex-wrap items-center justify-center gap-2.5">
            {/* Primary CTA: Quick Practice Launcher */}
            <button
              type="button"
              onClick={() => openQuickPracticeModal()}
              className="h-10 px-5 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] inline-flex items-center gap-2 text-[13.5px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] cursor-pointer"
            >
              <span>{copy.hero.quickPracticeCta}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </button>

            {/* Secondary CTA: Resume [CODE] for genuine returning users; Open Compiler for brand-new visitors */}
            {resumeSubject ? (
              <Link
                href={resumeHref}
                onClick={() => {
                  sound.thock();
                  recordVisit(
                    resumeSubject.id,
                    lastVisited.tab ?? "overview",
                    lastVisited.lessonId
                  );
                }}
                className="h-10 px-4.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] inline-flex items-center gap-2 text-[13.5px] font-medium"
              >
                <span>{copy.hero.resumePrefix}</span>
                <span
                  dir="ltr"
                  className="font-mono text-[12.5px] font-semibold text-[var(--text-secondary)] tabular-nums"
                >
                  {resumeSubject.code}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-[var(--text-secondary)] rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </Link>
            ) : (
              <Link
                href="/compiler"
                onClick={() => sound.thock()}
                className="h-10 px-4.5 rounded-full border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--surface-elevated)]/80 hover:bg-[var(--surface-subtle)] text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] inline-flex items-center gap-2 text-[13.5px] font-medium"
              >
                <Terminal
                  className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                  strokeWidth={1.6}
                />
                <span>{copy.hero.openCompilerCta}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-[var(--text-secondary)] rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 2. Active Subject Grid (Hero Centerpiece — Immediately Above the Fold) */}
      <section
        id="curriculum"
        className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-10 sm:pt-7 sm:pb-12 scroll-mt-16"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] sm:text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.curriculum.activeCoursesHeading}
            </h2>
            <span
              dir="ltr"
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.2 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
            >
              {filteredSubjects.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <SegmentedControl<AcademicLevel>
              options={levelOptions}
              value={selectedLevel}
              onChange={setSelectedLevel}
              ariaLabel={copy.curriculum.levelLabel}
              size="sm"
            />
            <SegmentedControl<AcademicSemester>
              options={semesterOptions}
              value={selectedSemester}
              onChange={setSelectedSemester}
              ariaLabel={copy.curriculum.semesterLabel}
              size="sm"
            />
          </div>
        </div>

        {filteredSubjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
            {filteredSubjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} />
            ))}
          </div>
        ) : (
          <div className="rounded-[20px] surface-card p-10 text-center">
            <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
              <BookMarked className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <h3 className="mt-4 text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.curriculum.emptyTermTitle}
            </h3>
            <p className="mx-auto mt-2 max-w-[54ch] text-[14px] leading-[1.7] text-[var(--text-secondary)]">
              {copy.curriculum.emptyTermBody}
            </p>
          </div>
        )}
      </section>

      {/* 3. Calm Progress & Editorial Trust Strip (Strictly BELOW Subjects) */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-12 space-y-4">
        {/* 14-Day Study Pulse renders ONLY once >= 1 question has been answered */}
        {totalAnsweredQuestions >= 1 && <StudyPulse className="w-full" />}

        {/* Low-Profile Monochrome Editorial Trust Strip */}
        <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/70 px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-center sm:justify-between gap-x-6 gap-y-2 text-[12.5px] text-[var(--text-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <span
              dir="ltr"
              className="font-mono font-semibold text-[var(--text-primary)] tabular-nums"
            >
              {TOTAL_VERIFIED_QUESTIONS}+
            </span>
            <span>{copy.hero.trustQuestions}</span>
          </span>

          <span
            aria-hidden="true"
            className="hidden sm:inline text-[var(--border-strong)]"
          >
            ·
          </span>

          <span>{copy.hero.trustNoLogin}</span>

          <span
            aria-hidden="true"
            className="hidden sm:inline text-[var(--border-strong)]"
          >
            ·
          </span>

          <span>{copy.hero.trustOffline}</span>

          <span
            aria-hidden="true"
            className="hidden sm:inline text-[var(--border-strong)]"
          >
            ·
          </span>

          <Link
            href="/compiler"
            onClick={() => sound.tick()}
            className="hover:text-[var(--text-primary)] transition-colors"
          >
            {copy.hero.trustLab}
          </Link>
        </div>
      </section>

      {/* 4. Founder Colophon Band */}
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-24 md:pb-16">
        <FounderColophon />
      </div>
    </div>
  );
}
