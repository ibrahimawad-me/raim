"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, BookMarked, Calendar, Zap } from "lucide-react";
import {
  ACADEMIC_LEVELS,
  ACADEMIC_SEMESTERS,
  DEFAULT_SUBJECT_ID,
  SUBJECTS,
  getDaysUntilExam,
  getSubjectById,
  getSubjectsByTerm,
} from "@/content/registry";
import { getSubjectContent } from "@/content/subjects";
import type { AcademicLevel, AcademicSemester } from "@/types/curriculum";
import { buildSmartSession } from "@/lib/mastery";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SectionDivider } from "@/components/ui/SectionDivider";
import { Reveal } from "@/components/ui/Reveal";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { StudyPulse } from "@/components/ui/StudyPulse";
import { formatSmartBreakdown } from "@/components/ui/SmartSessionBanner";
import { UpdatesStrip } from "@/components/home/UpdatesStrip";
import { SubjectCard } from "@/components/home/SubjectCard";
import { FounderColophon } from "@/components/home/FounderColophon";

export function HomeClient() {
  const { uiLang, copy, lastVisited, recordVisit, getSubjectMasteryState } =
    useRaim();
  const heroRecedeRef = useRef<HTMLDivElement>(null);

  // Scroll-Driven Hero Recede (0..320px -> scale 1.0..0.965, opacity 1.0..0.45 on GPU)
  useEffect(() => {
    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let rafId = 0;
    const applyHero = () => {
      rafId = 0;
      const el = heroRecedeRef.current;
      if (!el) return;
      const p = Math.min(1, Math.max(0, window.scrollY / 320));
      const scale = 1 - 0.035 * p;
      const opacity = 1 - 0.55 * p;
      el.style.transform = `scale(${scale.toFixed(4)})`;
      el.style.opacity = opacity.toFixed(4);
    };
    const onScroll = () => {
      if (!rafId) rafId = window.requestAnimationFrame(applyHero);
    };
    applyHero();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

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

  const resumeBundle = useMemo(
    () => getSubjectContent(resumeSubject.id),
    [resumeSubject.id]
  );

  const resumeMasteryState = getSubjectMasteryState(resumeSubject.id);

  const smartPlan = useMemo(() => {
    if (!resumeBundle) return null;
    return buildSmartSession(
      resumeSubject.id,
      resumeBundle.questions,
      resumeMasteryState,
      12
    );
  }, [resumeBundle, resumeSubject.id, resumeMasteryState]);

  const resumeDaysToExam = useMemo(
    () => getDaysUntilExam(resumeSubject.examDate),
    [resumeSubject.examDate]
  );

  const smartSessionCaption = useMemo(() => {
    if (!smartPlan || smartPlan.breakdown.total === 0) return null;
    return formatSmartBreakdown(smartPlan.breakdown, copy);
  }, [smartPlan, copy]);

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
      {/* Centered, Spacious Apple-Keynote Hero with Overhead Metallic Studio Sheen */}
      <section className="relative hero-studio-sheen anodized-grain overflow-hidden pt-16 pb-16 sm:pt-24 sm:pb-20 px-5">
        <div
          ref={heroRecedeRef}
          className="relative z-10 mx-auto max-w-[900px] text-center flex flex-col items-center will-change-[transform,opacity] origin-top"
        >
          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] mb-6 ${
              uiLang === "ar"
                ? "text-[12px] font-medium tracking-normal"
                : "font-mono text-[11px] uppercase tracking-[0.18em]"
            }`}
          >
            <span aria-hidden="true" className="telemetry-dot" />
            <span>{copy.hero.eyebrow}</span>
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

          <div className="flex flex-col items-center gap-3.5 mb-14">
            <div className="flex flex-wrap items-center justify-center gap-3">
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
                onClick={() => sound.thock()}
                className="h-11 px-6 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] inline-flex items-center gap-2 text-[14px] font-medium"
              >
                <span>{copy.hero.exploreCourses}</span>
              </a>
            </div>

            {/* One-Tap 10-Min Smart Session Quick Launch */}
            {smartSessionCaption && (
              <Link
                href={`/subjects/${resumeSubject.id}?tab=banks&smart=1`}
                onClick={() => {
                  sound.thock();
                  recordVisit(resumeSubject.id, "banks");
                }}
                className="group inline-flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/85 hover:border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] px-4 py-2 text-[12.5px] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--text-primary)]">
                  <Zap
                    className="h-3.5 w-3.5 text-[var(--accent)]"
                    strokeWidth={1.6}
                  />
                  <span>{copy.smartSession.shortTitle}</span>
                </span>
                <span
                  aria-hidden="true"
                  className="text-[var(--text-tertiary)]"
                >
                  ·
                </span>
                <span className="text-[var(--text-secondary)] tabular-nums">
                  {smartSessionCaption}
                </span>
                {resumeDaysToExam !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warning)] tabular-nums">
                    <Calendar className="h-3 w-3" strokeWidth={1.6} />
                    <span>
                      {resumeDaysToExam === 0
                        ? copy.smartSession.examToday
                        : copy.smartSession.daysToExam(resumeDaysToExam)}
                    </span>
                  </span>
                )}
                <ArrowRight
                  className="h-3.5 w-3.5 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </Link>
            )}
          </div>

          {/* 4-Column Centered KPI Strip */}
          <div className="w-full max-w-[820px] pt-7 border-t border-[var(--border-hairline)] grid grid-cols-2 sm:grid-cols-4 gap-y-5 sm:divide-x rtl:sm:divide-x-reverse divide-[var(--border-hairline)]">
            <div className="px-4">
              <div className="text-[22px] tracking-tight text-[var(--text-primary)]">
                <OdometerNumber value={totalVerifiedQuestions} suffix="+" />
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

          {/* Minimal 14-Day Study Pulse */}
          <StudyPulse compact className="mt-7" />
        </div>
      </section>

      <SectionDivider className="pb-14" />

      {/* Latest Drops & Dropping Next */}
      <div className="px-5 pb-14">
        <div className="mx-auto max-w-[1100px]">
          <Reveal>
            <UpdatesStrip />
          </Reveal>
        </div>
      </div>

      <SectionDivider className="pb-14" />

      {/* 4-Year Curriculum Grid */}
      <section id="curriculum" className="px-5 pb-16 scroll-mt-20">
        <div className="mx-auto max-w-[1100px]">
          <Reveal>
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
          </Reveal>

          {filteredSubjects.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSubjects.map((subject, idx) => (
                <Reveal key={subject.id} delayMs={idx * 65} className="h-full">
                  <SubjectCard subject={subject} />
                </Reveal>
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

      <SectionDivider className="pb-14" />

      {/* Founder Colophon Band */}
      <div className="px-5 pb-20">
        <div className="mx-auto max-w-[1100px]">
          <Reveal>
            <FounderColophon />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
