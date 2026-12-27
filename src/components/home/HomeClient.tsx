"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookMarked } from "lucide-react";
import {
  ACADEMIC_LEVELS,
  ACADEMIC_SEMESTERS,
  DEFAULT_SUBJECT_ID,
  SUBJECTS,
  getSubjectById,
  getSubjectsByTerm,
} from "@/content/registry";
import type { AcademicLevel, AcademicSemester } from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { UpdatesStrip } from "@/components/home/UpdatesStrip";
import { SubjectCard } from "@/components/home/SubjectCard";
import { FounderColophon } from "@/components/home/FounderColophon";

export function HomeClient() {
  const { uiLang, copy, lastVisited, recordVisit } = useRaim();

  const [selectedLevel, setSelectedLevel] = useState<AcademicLevel>(1);
  const [selectedSemester, setSelectedSemester] =
    useState<AcademicSemester>(1);

  const resumeSubject = useMemo(() => {
    const candidate = getSubjectById(lastVisited.subjectId);
    if (candidate && candidate.status === "live") return candidate;
    return getSubjectById(DEFAULT_SUBJECT_ID)!;
  }, [lastVisited.subjectId]);

  const resumeHref = useMemo(() => {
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
  }, [lastVisited.tab, lastVisited.lessonId, resumeSubject.id]);

  const totalVerifiedQuestions = useMemo(
    () => SUBJECTS.reduce((sum, s) => sum + s.questionCount, 0),
    []
  );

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
    <div className="mx-auto max-w-5xl px-4 sm:px-6 pt-14 sm:pt-20 pb-8 space-y-14 sm:space-y-16">
      {/* Centered, Spacious Apple-Keynote Hero */}
      <section className="mx-auto max-w-3xl text-center flex flex-col items-center">
        <p
          className={`inline-flex items-center rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-3.5 py-1.5 text-[11.5px] font-medium text-[var(--text-secondary)] ${
            uiLang === "ar"
              ? "tracking-normal"
              : "font-mono uppercase tracking-[0.16em]"
          }`}
        >
          {copy.hero.eyebrow}
        </p>

        <h1 className="hero-headline mt-6 text-[34px] sm:text-[52px] font-semibold leading-[1.08] ltr:tracking-[-0.03em] rtl:tracking-normal">
          {copy.hero.title}
        </h1>

        <p className="mt-5 text-[16px] sm:text-[17.5px] leading-[1.7] text-[var(--text-secondary)] max-w-[60ch]">
          {copy.hero.subtitle}
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href={resumeHref}
            onClick={() =>
              recordVisit(
                resumeSubject.id,
                lastVisited.tab ?? "overview",
                lastVisited.lessonId
              )
            }
            className="inline-flex h-11 items-center gap-2.5 rounded-full bg-[var(--btn-primary-bg)] px-6 text-[14px] font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
          >
            <span>{copy.hero.continueLearning}</span>
            <span aria-hidden="true" className="opacity-45">
              ·
            </span>
            <span dir="ltr" className="font-mono text-[13px] tabular-nums">
              {resumeSubject.code}
            </span>
            <ArrowRight
              className="h-4 w-4 rtl:rotate-180"
              strokeWidth={1.6}
            />
          </Link>

          <a
            href="#curriculum"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] px-6 text-[14px] font-medium text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985]"
          >
            <span>{copy.hero.exploreCourses}</span>
          </a>
        </div>

        {/* Centered 4-Metric KPI Strip */}
        <div className="mt-12 w-full max-w-3xl pt-7 border-t border-[var(--border-hairline)] grid grid-cols-2 sm:grid-cols-4 gap-y-5 sm:divide-x rtl:sm:divide-x-reverse divide-[var(--border-hairline)]">
          <div className="px-4">
            <div
              dir="ltr"
              className="inline-block font-mono tabular-nums text-[20px] font-semibold text-[var(--text-primary)]"
            >
              {totalVerifiedQuestions}+
            </div>
            <div className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
              {copy.hero.statQuestionsLabel}
            </div>
          </div>
          <div className="px-4">
            <div
              className={`text-[20px] font-semibold text-[var(--text-primary)] tabular-nums ${
                uiLang === "ar" ? "" : "font-mono"
              }`}
            >
              {copy.hero.statYearsValue}
            </div>
            <div className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
              {copy.hero.statYearsLabel}
            </div>
          </div>
          <div className="px-4">
            <div
              className={`text-[20px] font-semibold text-[var(--text-primary)] ${
                uiLang === "ar" ? "" : "font-mono"
              }`}
            >
              {copy.hero.statAccessValue}
            </div>
            <div className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
              {copy.hero.statAccessLabel}
            </div>
          </div>
          <div className="px-4">
            <div
              className={`text-[20px] font-semibold text-[var(--text-primary)] ${
                uiLang === "ar" ? "" : "font-mono"
              }`}
            >
              {copy.hero.statStorageValue}
            </div>
            <div className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
              {copy.hero.statStorageLabel}
            </div>
          </div>
        </div>
      </section>

      {/* Latest Drops & Dropping Next Strip */}
      <UpdatesStrip />

      {/* 4-Year Curriculum Grid */}
      <section id="curriculum" className="space-y-6 scroll-mt-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p
              className={`text-[11.5px] font-medium text-[var(--text-tertiary)] ${
                uiLang === "ar"
                  ? "tracking-normal"
                  : "font-mono uppercase tracking-[0.14em]"
              }`}
            >
              {copy.curriculum.sectionEyebrow}
            </p>
            <h2 className="mt-1.5 text-[24px] sm:text-[28px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal">
              {copy.curriculum.sectionTitle}
            </h2>
            <p className="mt-1 text-[14px] text-[var(--text-secondary)]">
              {copy.curriculum.sectionSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl<AcademicLevel>
              options={levelOptions}
              value={selectedLevel}
              onChange={setSelectedLevel}
              ariaLabel={copy.curriculum.levelLabel}
            />
            <SegmentedControl<AcademicSemester>
              options={semesterOptions}
              value={selectedSemester}
              onChange={setSelectedSemester}
              ariaLabel={copy.curriculum.semesterLabel}
            />
          </div>
        </div>

        {filteredSubjects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredSubjects.map((subject) => (
              <SubjectCard key={subject.id} subject={subject} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl surface-card p-8 sm:p-10 text-center">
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

      {/* Founder Colophon Band */}
      <FounderColophon />
    </div>
  );
}
