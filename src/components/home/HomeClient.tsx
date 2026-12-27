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
    <div className="w-full">
      {/* Centered, Spacious Apple-Keynote Hero */}
      <section className="pt-16 pb-16 sm:pt-24 sm:pb-20 px-5">
        <div className="mx-auto max-w-[900px] text-center flex flex-col items-center">
          <div
            className={`px-3.5 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] mb-6 ${
              uiLang === "ar"
                ? "text-[12px] font-medium tracking-normal"
                : "font-mono text-[11px] uppercase tracking-[0.18em]"
            }`}
          >
            {copy.hero.eyebrow}
          </div>

          <h1
            className={`hero-headline font-semibold mb-5 ${
              uiLang === "ar"
                ? "text-[clamp(2.1rem,4.8vw,3.6rem)] leading-[1.22] tracking-normal"
                : "text-[clamp(2.4rem,5.6vw,4.3rem)] leading-[1.06] tracking-[-0.03em]"
            }`}
          >
            {copy.hero.title}
          </h1>

          <p className="text-[16px] sm:text-[18px] leading-[1.6] text-[var(--text-secondary)] max-w-[600px] mb-9">
            {copy.hero.subtitle}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 mb-14">
            <Link
              href={resumeHref}
              onClick={() =>
                recordVisit(
                  resumeSubject.id,
                  lastVisited.tab ?? "overview",
                  lastVisited.lessonId
                )
              }
              className="h-11 px-6 rounded-full bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] inline-flex items-center gap-2 text-[14px] font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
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
              className="h-11 px-6 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] inline-flex items-center gap-2 text-[14px] font-medium"
            >
              <span>{copy.hero.exploreCourses}</span>
            </a>
          </div>

          {/* 4-Column Centered KPI Strip */}
          <div className="w-full max-w-[820px] pt-7 border-t border-[var(--border-hairline)] grid grid-cols-2 sm:grid-cols-4 gap-y-5 sm:divide-x rtl:sm:divide-x-reverse divide-[var(--border-hairline)]">
            <div className="px-4">
              <div
                dir="ltr"
                className="inline-block font-sans font-semibold tracking-tight tabular-nums text-[22px] text-[var(--text-primary)]"
              >
                {totalVerifiedQuestions}+
              </div>
              <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                {copy.hero.statQuestionsLabel}
              </div>
            </div>
            <div className="px-4">
              <div
                className={`font-sans font-semibold tabular-nums text-[22px] text-[var(--text-primary)] ${
                  uiLang === "ar" ? "tracking-normal" : "tracking-tight"
                }`}
              >
                {copy.hero.statYearsValue}
              </div>
              <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                {copy.hero.statYearsLabel}
              </div>
            </div>
            <div className="px-4">
              <div
                className={`font-sans font-semibold tabular-nums text-[22px] text-[var(--text-primary)] ${
                  uiLang === "ar" ? "tracking-normal" : "tracking-tight"
                }`}
              >
                {copy.hero.statAccessValue}
              </div>
              <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                {copy.hero.statAccessLabel}
              </div>
            </div>
            <div className="px-4">
              <div
                className={`font-sans font-semibold tabular-nums text-[22px] text-[var(--text-primary)] ${
                  uiLang === "ar" ? "tracking-normal" : "tracking-tight"
                }`}
              >
                {copy.hero.statStorageValue}
              </div>
              <div className="text-[12px] text-[var(--text-secondary)] mt-0.5">
                {copy.hero.statStorageLabel}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Drops & Dropping Next */}
      <div className="px-5 pb-16">
        <div className="mx-auto max-w-[1100px]">
          <UpdatesStrip />
        </div>
      </div>

      {/* 4-Year Curriculum Grid */}
      <section id="curriculum" className="px-5 pb-20 scroll-mt-20">
        <div className="mx-auto max-w-[1100px]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-8">
            <div>
              <div
                className={`mb-1.5 text-[11px] font-medium text-[var(--text-tertiary)] ${
                  uiLang === "ar"
                    ? "tracking-normal"
                    : "font-mono uppercase tracking-[0.16em]"
                }`}
              >
                {copy.curriculum.sectionEyebrow}
              </div>
              <h2 className="text-[26px] sm:text-[32px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.03em] rtl:tracking-normal">
                {copy.curriculum.sectionTitle}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
        </div>
      </section>

      {/* Founder Colophon Band */}
      <div className="px-5 pb-20">
        <div className="mx-auto max-w-[1100px]">
          <FounderColophon />
        </div>
      </div>
    </div>
  );
}
