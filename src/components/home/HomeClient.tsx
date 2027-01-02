"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  ChevronDown,
  Play,
  Terminal,
  Trash2,
} from "lucide-react";
import {
  ACADEMIC_LEVELS,
  ACADEMIC_SEMESTERS,
  ACADEMIC_TRACKS,
  SUBJECTS,
  TOTAL_VERIFIED_QUESTIONS,
  getSubjectById,
  getSubjectExamDate,
  getSubjectsForTrack,
  isExamFinished,
  isSubjectOpen,
} from "@/content/registry";
import {
  clearQuizDraft,
  readAllActiveQuizDrafts,
  type QuizDraft,
} from "@/lib/quiz-draft";
import type {
  AcademicLevel,
  AcademicSemester,
  AcademicTrack,
  Subject,
} from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { StudyPulse } from "@/components/ui/StudyPulse";
import { SubjectCard } from "@/components/home/SubjectCard";
import { FounderColophon } from "@/components/home/FounderColophon";

function getExamTimestamp(subject: Subject, track: AcademicTrack): number {
  const iso = getSubjectExamDate(subject, track);
  if (!iso) return Number.POSITIVE_INFINITY;
  const ts = Date.parse(iso);
  return Number.isNaN(ts) ? Number.POSITIVE_INFINITY : ts;
}

export function HomeClient() {
  const {
    uiLang,
    copy,
    now,
    selectedTrack,
    setSelectedTrack,
    manualCompletedSubjectIds,
    hasGenuineHistory,
    totalAnsweredQuestions,
    lastVisited,
    recordVisit,
    openQuickPracticeModal,
    showToast,
  } = useRaim();

  const [selectedLevel, setSelectedLevel] = useState<AcademicLevel>(1);
  const [selectedSemester, setSelectedSemester] =
    useState<AcademicSemester>(1);
  const [completedDrawerOpen, setCompletedDrawerOpen] = useState(false);
  const [activeDrafts, setActiveDrafts] = useState<QuizDraft[]>([]);

  useEffect(() => {
    setActiveDrafts(readAllActiveQuizDrafts(SUBJECTS.map((s) => s.id)));
  }, []);

  const primaryDraft = activeDrafts[0] ?? null;
  const primaryDraftSubject = useMemo(
    () => (primaryDraft ? getSubjectById(primaryDraft.courseId) ?? null : null),
    [primaryDraft]
  );

  const handleDiscardHomeDraft = (courseId: string) => {
    sound.tick();
    clearQuizDraft(courseId);
    setActiveDrafts((prev) => prev.filter((d) => d.courseId !== courseId));
    showToast(copy.workspace.banks.browser.draftDiscardedToast);
  };

  // Returning user subject ONLY when genuine history exists in localStorage
  const resumeSubject = useMemo(() => {
    if (!hasGenuineHistory) return null;
    const candidate = getSubjectById(lastVisited.subjectId);
    if (candidate && isSubjectOpen(candidate.status) && !candidate.comingSoon) {
      return candidate;
    }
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

  const trackOptions = useMemo(
    () =>
      ACADEMIC_TRACKS.map((track) => ({
        value: track,
        label: track,
      })),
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

  const trackSubjects = useMemo(
    () => getSubjectsForTrack(selectedTrack, selectedLevel, selectedSemester),
    [selectedTrack, selectedLevel, selectedSemester]
  );

  const { activeSubjects, completedSubjects } = useMemo(() => {
    const manualSet = new Set(manualCompletedSubjectIds);
    const active: Subject[] = [];
    const completed: Subject[] = [];

    for (const subject of trackSubjects) {
      const finishedByTime = now
        ? isExamFinished(subject, selectedTrack, now)
        : subject.status === "completed";
      const manuallyDone = manualSet.has(subject.id);

      if (finishedByTime || manuallyDone) {
        completed.push(subject);
      } else {
        active.push(subject);
      }
    }

    // Active courses sorted by soonest exam end time first
    active.sort(
      (a, b) =>
        getExamTimestamp(a, selectedTrack) - getExamTimestamp(b, selectedTrack)
    );

    // Completed courses sorted by most recent exam first
    completed.sort(
      (a, b) =>
        getExamTimestamp(b, selectedTrack) - getExamTimestamp(a, selectedTrack)
    );

    return { activeSubjects: active, completedSubjects: completed };
  }, [trackSubjects, selectedTrack, manualCompletedSubjectIds, now]);

  return (
    <div className="w-full">
      {/* 1. Poised Editorial Masthead */}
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

      {/* 2. Multi-Track Active Subject Grid + Collapsible Completed Courses Drawer */}
      <section
        id="curriculum"
        className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-5 pb-10 sm:pt-7 sm:pb-12 scroll-mt-16"
      >
        {/* Returning User: Clean "Continue Studying" Card (Active Quiz Draft OR Last Course) */}
        {primaryDraft && primaryDraftSubject ? (
          <div className="mb-5 rounded-[18px] surface-card px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                dir="ltr"
                className="shrink-0 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-fg,var(--accent))] tabular-nums"
              >
                {primaryDraftSubject.code}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--text-tertiary)]">
                  {uiLang === "ar" ? "كمّل مذاكرة" : "Continue Studying"}
                </p>
                <p className="text-[13.5px] font-semibold text-[var(--text-primary)] tabular-nums truncate">
                  {copy.workspace.banks.browser.draftBannerTitle(
                    Object.keys(primaryDraft.answers).length,
                    primaryDraft.questionIds.length
                  )}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Link
                href={`/subjects/${primaryDraft.courseId}?tab=practice&resumeDraft=1`}
                onClick={() => {
                  sound.thock();
                  recordVisit(primaryDraft.courseId, "practice");
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 text-[12.5px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985]"
              >
                <Play
                  className="h-3 w-3 fill-current rtl:rotate-180"
                  strokeWidth={1.6}
                />
                <span>{copy.workspace.banks.browser.draftResumeBtn}</span>
              </Link>

              <button
                type="button"
                onClick={() => handleDiscardHomeDraft(primaryDraft.courseId)}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-transparent hover:bg-[var(--surface-subtle)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.workspace.banks.browser.draftDiscardBtn}</span>
              </button>
            </div>
          </div>
        ) : resumeSubject ? (
          <Link
            href={resumeHref}
            onClick={() => {
              sound.thock();
              recordVisit(
                resumeSubject.id,
                lastVisited.tab ?? "learn",
                lastVisited.lessonId
              );
            }}
            className="mb-5 rounded-[18px] surface-card px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 hover:border-[var(--border-strong)] transition-colors active:scale-[0.995]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                dir="ltr"
                className="shrink-0 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--accent-fg,var(--accent))] tabular-nums"
              >
                {resumeSubject.code}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[var(--text-tertiary)]">
                  {uiLang === "ar" ? "كمّل مذاكرة" : "Continue Studying"}
                </p>
                <p className="text-[14px] font-semibold text-[var(--text-primary)] truncate">
                  {uiLang === "ar" ? resumeSubject.titleAr : resumeSubject.title}
                </p>
              </div>
            </div>

            <span className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] px-4 text-[12.5px] font-medium text-[var(--btn-primary-fg)]">
              <span>{copy.hero.resumePrefix}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </span>
          </Link>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] sm:text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.curriculum.activeCoursesHeading}
            </h2>
            <span
              dir="ltr"
              className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.2 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
            >
              {activeSubjects.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div dir="ltr">
              <SegmentedControl<AcademicTrack>
                options={trackOptions}
                value={selectedTrack}
                onChange={setSelectedTrack}
                ariaLabel={copy.curriculum.trackLabel}
                size="sm"
              />
            </div>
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

        {trackSubjects.length === 0 ? (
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
        ) : (
          <div className="space-y-5">
            {activeSubjects.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
                {activeSubjects.map((subject) => (
                  <SubjectCard key={subject.id} subject={subject} />
                ))}
              </div>
            ) : (
              <div className="rounded-[20px] surface-card p-8 text-center">
                <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                  <CheckCircle2 className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <h3 className="mt-3 text-[15px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.015em] rtl:tracking-normal">
                  {copy.curriculum.allActiveDoneTitle}
                </h3>
                <p className="mx-auto mt-1.5 max-w-[52ch] text-[13.5px] text-[var(--text-secondary)]">
                  {copy.curriculum.allActiveDoneBody}
                </p>
              </div>
            )}

            {/* Collapsible Completed Courses Drawer */}
            {completedSubjects.length > 0 && (
              <div className="rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/45 overflow-hidden">
                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setCompletedDrawerOpen((prev) => !prev);
                  }}
                  aria-expanded={completedDrawerOpen}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 text-start hover:bg-[var(--surface-subtle)]/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
                      <Archive className="h-3.5 w-3.5" strokeWidth={1.6} />
                    </span>
                    <span className="text-[13.5px] sm:text-[14px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.015em] rtl:tracking-normal">
                      {copy.curriculum.completedDrawerTitle}
                    </span>
                    <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
                      {copy.curriculum.completedDrawerCount(
                        completedSubjects.length
                      )}
                    </span>
                  </div>

                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ${
                      completedDrawerOpen ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.6}
                  />
                </button>

                {completedDrawerOpen && (
                  <div className="border-t border-[var(--border-hairline)] p-4 sm:p-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4 items-stretch">
                      {completedSubjects.map((subject) => (
                        <SubjectCard
                          key={subject.id}
                          subject={subject}
                          isArchivedCard
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 3. Calm Progress & Editorial Trust Strip (Strictly BELOW Subjects) */}
      <section className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-12 space-y-4">
        {totalAnsweredQuestions >= 1 && <StudyPulse className="w-full" />}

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
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-12 md:pb-16">
        <FounderColophon />
      </div>
    </div>
  );
}
