"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FileText,
  FolderOpen,
  Layers,
  Sparkles,
  Terminal,
} from "lucide-react";
import {
  getExamScheduleState,
  getSubjectExamDate,
  getSubjectsForTrack,
  isExamFinished,
  isSubjectOpen,
} from "@/content/registry";
import { getSubjectContent } from "@/content/subjects";
import type { WorkspaceTab } from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { LearnTab } from "@/components/workspace/LearnTab";
import { BanksTab } from "@/components/workspace/BanksTab";
import { MistakesTab } from "@/components/workspace/MistakesTab";
import { ExamNightTab } from "@/components/workspace/ExamNightTab";
import { PracticalTab } from "@/components/workspace/PracticalTab";
import { SharedQuestionModal } from "@/components/modals/SharedQuestionModal";

interface SubjectWorkspaceClientProps {
  subjectId: string;
}

const PRIMARY_TABS: readonly WorkspaceTab[] = [
  "learn",
  "practice",
  "review",
  "exam-night",
  "practical",
] as const;

function resolveTabIntent(
  rawTab: string | null,
  hasPracticalLab: boolean,
  hasUnitParam: boolean
): {
  tab: WorkspaceTab;
  showOverview: boolean;
  reviewInitialView?: "mistakes" | "flashcards";
} {
  if (hasUnitParam && (!rawTab || rawTab === "learn" || rawTab === "overview")) {
    return { tab: "learn", showOverview: false };
  }
  switch (rawTab) {
    case "overview":
      return { tab: "learn", showOverview: true };
    case "learn":
      return { tab: "learn", showOverview: false };
    case "practice":
    case "banks":
      return { tab: "practice", showOverview: false };
    case "review":
    case "mistakes":
      return { tab: "review", showOverview: false, reviewInitialView: "mistakes" };
    case "flashcards":
      return {
        tab: "review",
        showOverview: false,
        reviewInitialView: "flashcards",
      };
    case "exam-night":
      return { tab: "exam-night", showOverview: false };
    case "practical":
      return hasPracticalLab
        ? { tab: "practical", showOverview: false }
        : { tab: "learn", showOverview: false };
    default:
      return { tab: "learn", showOverview: false };
  }
}

export function SubjectWorkspaceClient({
  subjectId,
}: SubjectWorkspaceClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    uiLang,
    copy,
    now,
    selectedTrack,
    focusMode,
    setFocusMode,
    lastVisited,
    recordVisit,
    isLessonRead,
    getReadLessonCount,
  } = useRaim();

  // Exit Focus Mode cleanly if user leaves the subject workspace
  useEffect(() => {
    return () => setFocusMode(false);
  }, [setFocusMode]);

  const bundle = useMemo(() => getSubjectContent(subjectId), [subjectId]);
  const liveSubjects = useMemo(() => {
    const list = getSubjectsForTrack(selectedTrack).filter(
      (s) => isSubjectOpen(s.status) && !s.comingSoon
    );
    return [...list].sort((a, b) => {
      const aDone = now
        ? isExamFinished(a, selectedTrack, now)
        : a.status === "completed";
      const bDone = now
        ? isExamFinished(b, selectedTrack, now)
        : b.status === "completed";
      if (aDone !== bDone) return aDone ? 1 : -1;
      const aTs =
        Date.parse(getSubjectExamDate(a, selectedTrack) ?? "") ||
        Number.POSITIVE_INFINITY;
      const bTs =
        Date.parse(getSubjectExamDate(b, selectedTrack) ?? "") ||
        Number.POSITIVE_INFINITY;
      return aDone ? bTs - aTs : aTs - bTs;
    });
  }, [selectedTrack, now]);

  const availableTabs = useMemo<WorkspaceTab[]>(() => {
    if (!bundle) return [];
    return PRIMARY_TABS.filter(
      (tab) => tab !== "practical" || Boolean(bundle.subject.hasPracticalLab)
    );
  }, [bundle]);

  const allLessons = useMemo(
    () =>
      bundle
        ? bundle.lectures.flatMap((chapter) => chapter.sections)
        : [],
    [bundle]
  );

  const paramUnit = searchParams.get("unit");
  const paramLesson = searchParams.get("lesson");
  const paramTab = searchParams.get("tab");

  const initialIntent = useMemo(() => {
    return resolveTabIntent(
      paramTab,
      Boolean(bundle?.subject.hasPracticalLab),
      Boolean(paramUnit || paramLesson)
    );
  }, [paramTab, bundle?.subject.hasPracticalLab, paramUnit, paramLesson]);

  const initialLessonId = useMemo<string | null>(() => {
    const rawTarget = paramUnit || paramLesson;
    if (rawTarget && bundle) {
      const lowered = rawTarget.trim().toLowerCase();
      const matchedSection = allLessons.find(
        (l) => l.id.toLowerCase() === lowered
      );
      if (matchedSection) return matchedSection.id;

      const matchedLecture = bundle.lectures.find(
        (lec) =>
          lec.id.toLowerCase() === lowered || String(lec.number) === lowered
      );
      if (matchedLecture) {
        return matchedLecture.sections[0]?.id ?? matchedLecture.id;
      }
    }
    if (
      bundle &&
      lastVisited.subjectId === bundle.subject.id &&
      lastVisited.lessonId &&
      allLessons.some((l) => l.id === lastVisited.lessonId)
    ) {
      return lastVisited.lessonId;
    }
    return allLessons[0]?.id ?? null;
  }, [paramUnit, paramLesson, allLessons, lastVisited, bundle]);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialIntent.tab);
  const [showOverview, setShowOverview] = useState<boolean>(
    initialIntent.showOverview
  );
  const [activeLessonId, setActiveLessonId] = useState<string | null>(
    initialLessonId
  );
  const [smartLaunchNonce, setSmartLaunchNonce] = useState(0);
  const [isQuizActive, setIsQuizActive] = useState(false);
  const [lectureDrillRequest, setLectureDrillRequest] = useState<{
    lectureId: string;
    nonce: number;
  } | null>(null);
  const [dismissedSharedQId, setDismissedSharedQId] = useState<string | null>(
    null
  );

  const paramQuestionId =
    searchParams.get("q") || searchParams.get("question");

  useEffect(() => {
    if (!paramQuestionId) {
      setDismissedSharedQId(null);
    }
  }, [paramQuestionId]);

  const sharedQuestion = useMemo(() => {
    if (!bundle || !paramQuestionId || paramQuestionId === dismissedSharedQId) {
      return null;
    }
    return (
      bundle.questions.find(
        (q) => q.id.toLowerCase() === paramQuestionId.trim().toLowerCase()
      ) ?? null
    );
  }, [bundle, paramQuestionId, dismissedSharedQId]);

  const sharedQuestionLecture = useMemo(() => {
    if (!bundle || !sharedQuestion) return undefined;
    return bundle.lectures.find((l) => l.id === sharedQuestion.lectureId);
  }, [bundle, sharedQuestion]);

  const handleCloseSharedQuestion = useCallback(() => {
    if (paramQuestionId) {
      setDismissedSharedQId(paramQuestionId);
    }
    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("q");
    nextParams.delete("question");
    const qs = nextParams.toString();
    router.replace(
      qs ? `/subjects/${subjectId}?${qs}` : `/subjects/${subjectId}`,
      { scroll: false }
    );
  }, [paramQuestionId, searchParams, router, subjectId]);

  const handlePracticeFullBankFromShared = useCallback(() => {
    if (paramQuestionId) {
      setDismissedSharedQId(paramQuestionId);
    }
    setActiveTab("practice");
    router.replace(`/subjects/${subjectId}?tab=practice`, { scroll: false });
  }, [paramQuestionId, router, subjectId]);

  // Sync tab/overview/lesson when navigating between subjects or query params change
  useEffect(() => {
    setActiveTab(initialIntent.tab);
    setShowOverview(initialIntent.showOverview);
  }, [initialIntent.tab, initialIntent.showOverview, subjectId]);

  useEffect(() => {
    setActiveLessonId(initialLessonId);
  }, [initialLessonId, subjectId]);

  // Persist lastVisited on entry and whenever tab/lesson changes
  useEffect(() => {
    if (!bundle || !isSubjectOpen(bundle.subject.status)) return;
    const visitTab: WorkspaceTab =
      activeTab === "learn" && showOverview ? "overview" : activeTab;
    recordVisit(bundle.subject.id, visitTab, activeLessonId ?? undefined);
  }, [bundle, activeTab, showOverview, activeLessonId, recordVisit]);

  const handleSelectTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      if (tab === "learn") {
        setShowOverview(false);
      }
      if (bundle && isSubjectOpen(bundle.subject.status)) {
        recordVisit(bundle.subject.id, tab, activeLessonId ?? undefined);
      }
    },
    [bundle, activeLessonId, recordVisit]
  );

  const handleSelectLesson = useCallback(
    (lessonId: string) => {
      setShowOverview(false);
      setActiveLessonId(lessonId);
      if (bundle && isSubjectOpen(bundle.subject.status)) {
        recordVisit(bundle.subject.id, "learn", lessonId);
      }
    },
    [bundle, recordVisit]
  );

  const handleSelectOverview = useCallback(() => {
    setShowOverview(true);
    setActiveTab("learn");
    if (bundle && isSubjectOpen(bundle.subject.status)) {
      recordVisit(bundle.subject.id, "overview", activeLessonId ?? undefined);
    }
  }, [bundle, activeLessonId, recordVisit]);

  const handleContinueLearning = useCallback(() => {
    if (!bundle) return;
    sound.thock();
    const firstUnread = allLessons.find(
      (lesson) => !isLessonRead(bundle.subject.id, lesson.id)
    );
    const targetLessonId =
      activeLessonId ?? firstUnread?.id ?? allLessons[0]?.id ?? null;
    if (targetLessonId) {
      setActiveLessonId(targetLessonId);
    }
    setShowOverview(false);
    setActiveTab("learn");
    recordVisit(bundle.subject.id, "learn", targetLessonId ?? undefined);
  }, [bundle, allLessons, activeLessonId, isLessonRead, recordVisit]);

  const handleStartSmartSession = useCallback(() => {
    if (!bundle) return;
    setActiveTab("practice");
    setSmartLaunchNonce((n) => n + 1);
    recordVisit(bundle.subject.id, "practice", activeLessonId ?? undefined);
  }, [bundle, activeLessonId, recordVisit]);

  const handlePracticeLecture = useCallback(
    (lectureId: string) => {
      if (!bundle) return;
      sound.thock();
      setActiveTab("practice");
      setLectureDrillRequest((prev) => ({
        lectureId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      recordVisit(bundle.subject.id, "practice", activeLessonId ?? undefined);
    },
    [bundle, activeLessonId, recordVisit]
  );

  if (!bundle) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <div className="surface-card rounded-2xl p-8">
          <h1 className="text-[22px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal">
            {copy.workspace.notFoundTitle}
          </h1>
          <p className="mt-2 text-[14px] text-[var(--text-secondary)]">
            {copy.workspace.notFoundBody}
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 text-[14px] font-medium text-[var(--accent)]"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.6} />
            <span>{copy.workspace.backToCurriculum}</span>
          </Link>
        </div>
      </div>
    );
  }

  const { subject, pdfs } = bundle;
  const isOpen = isSubjectOpen(subject.status);
  const isArUi = uiLang === "ar";
  const displayTitle = isArUi ? subject.titleAr : subject.title;
  const displayDescription = isArUi
    ? subject.descriptionAr
    : subject.description;
  const titleDir = isArUi ? "rtl" : "ltr";
  const titleLang = isArUi ? "ar" : "en";
  const verification = isArUi
    ? subject.verificationBadgeAr
    : subject.verificationBadge;
  const resolvedExamDate = getSubjectExamDate(subject, selectedTrack);
  const finishedByTime = now
    ? isExamFinished(subject, selectedTrack, now)
    : subject.status === "completed";
  const schedule = now
    ? getExamScheduleState(
        resolvedExamDate,
        finishedByTime ? "completed" : subject.status,
        now
      )
    : finishedByTime
      ? ({ kind: "completed" } as const)
      : ({ kind: "none" } as const);

  const readLessonCount = getReadLessonCount(
    subject.id,
    allLessons.map((l) => l.id)
  );

  const tabOptions = availableTabs.map((tab) => ({
    value: tab,
    label: copy.workspace.tabs[tab],
  }));

  const subjectSwitcherOptions = liveSubjects.map((s) => ({
    value: s.id,
    label: s.code,
  }));

  const renderExamScheduleBadge = () => {
    if (subject.status === "coming_soon") return null;
    if (schedule.kind === "completed") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--text-secondary)]">
          <Archive className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{copy.curriculum.completedArchive}</span>
        </span>
      );
    }
    if (schedule.kind === "today") {
      const timeStr = isArUi ? schedule.timeAr : schedule.timeEn;
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--status-warning)] tabular-nums">
          <Calendar className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{copy.curriculum.examToday(timeStr)}</span>
        </span>
      );
    }
    if (schedule.kind === "tomorrow") {
      const timeStr = isArUi ? schedule.timeAr : schedule.timeEn;
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--status-warning)] tabular-nums">
          <Calendar className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{copy.curriculum.examTomorrow(timeStr)}</span>
        </span>
      );
    }
    if (schedule.kind === "upcoming") {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--accent)] tabular-nums">
          <Calendar className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{copy.curriculum.examDaysRemaining(schedule.days)}</span>
        </span>
      );
    }
    return null;
  };

  return (
    <div
      className={`mx-auto max-w-7xl px-4 sm:px-6 space-y-6 ${
        focusMode ? "py-14 sm:py-16" : "pt-6 pb-28 sm:pt-10 md:pb-10"
      }`}
    >
      {/* Unified Subject Switcher & Header Card (Hidden in Studio Focus Mode & Learn Print) */}
      {!focusMode && (
        <SpecularCard
          as="section"
          className={`rounded-[22px] p-5 sm:p-6 ${
            activeTab === "learn" ? "no-print" : ""
          }`}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
            {isOpen && (
              <div dir="ltr" className="overflow-x-auto max-w-full no-print">
                <SegmentedControl<string>
                  options={subjectSwitcherOptions}
                  value={subject.id}
                  onChange={(nextId) => {
                    recordVisit(nextId, "learn");
                    router.push(`/subjects/${nextId}`);
                  }}
                  ariaLabel={copy.workspace.switchSubject}
                  size="sm"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
              {renderExamScheduleBadge()}

              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${
                  isOpen
                    ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--status-correct)]"
                    : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-tertiary)]"
                }`}
              >
                {isOpen ? (
                  <span aria-hidden="true" className="telemetry-dot" />
                ) : (
                  <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>{verification}</span>
              </span>

              <span className="text-[var(--text-secondary)]">
                {copy.workspace.updatedLabel}{" "}
                <span dir="ltr" className="font-mono text-[11px] tabular-nums">
                  {subject.updatedAt}
                </span>
              </span>

              {isOpen && (
                <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span
                    dir="ltr"
                    className="font-mono font-medium text-[var(--text-primary)]"
                  >
                    {subject.mcqCount}
                  </span>{" "}
                  {copy.workspace.mcqLabel}
                  {" · "}
                  <span
                    dir="ltr"
                    className="font-mono font-medium text-[var(--text-primary)]"
                  >
                    {subject.tfCount}
                  </span>{" "}
                  {copy.workspace.tfLabel}
                  {" · "}
                  <span
                    dir="ltr"
                    className="font-mono font-medium text-[var(--text-primary)]"
                  >
                    {pdfs.length}
                  </span>{" "}
                  {copy.workspace.pdfsLabel}
                </span>
              )}
            </div>
          </div>

          {/* Symmetric UI-Direction Header + Bilingual Title + Action Row */}
          <div className="pt-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="min-w-0 flex-1 text-start">
              <div className="mb-1 text-[11.5px] text-[var(--text-tertiary)]">
                <span dir="ltr" className="font-mono tabular-nums">
                  {subject.code}
                </span>
                {" · "}
                <span>
                  {copy.workspace.levelPrefix}{" "}
                  <span dir="ltr" className="font-mono tabular-nums">
                    {subject.level}
                  </span>
                </span>
                {" · "}
                <span>
                  {copy.workspace.semesterPrefix}{" "}
                  <span dir="ltr" className="font-mono tabular-nums">
                    {subject.semester}
                  </span>
                </span>
              </div>

              <h1
                className={`text-[24px] sm:text-[28px] font-semibold leading-[1.2] text-[var(--text-primary)] ${
                  isArUi
                    ? "tracking-normal"
                    : "ltr:tracking-[-0.025em] rtl:tracking-normal"
                }`}
              >
                <bdi dir={titleDir} lang={titleLang}>
                  {displayTitle}
                </bdi>
              </h1>
              <p className="mt-1 text-[13.5px] leading-[1.65] text-[var(--text-secondary)] max-w-[68ch]">
                <bdi dir={titleDir} lang={titleLang}>
                  {displayDescription}
                </bdi>
              </p>
            </div>

            {isOpen && allLessons.length > 0 && (
              <button
                type="button"
                onClick={handleContinueLearning}
                className="inline-flex h-10 shrink-0 self-start sm:self-end items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer no-print"
              >
                <span>
                  {readLessonCount > 0
                    ? copy.workspace.continueLesson
                    : copy.workspace.startLearning}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </button>
            )}
          </div>
        </SpecularCard>
      )}

      {/* Workspace Sub-Navigation Bar (4 Crisp Tabs: Learn · Practice · Review · Exam Night) */}
      {isOpen ? (
        <>
          {!focusMode && (
            <>
              {/* Desktop 4-Tab Segmented Control */}
              <div className="hidden md:block overflow-x-auto pb-1 no-print">
                <SegmentedControl<WorkspaceTab>
                  options={tabOptions}
                  value={activeTab}
                  onChange={handleSelectTab}
                  ariaLabel={displayTitle}
                />
              </div>

              {/* Mobile Compact Course Sub-Bar for Review (Mistakes/Flashcards) & Exam Night */}
              <div className="md:hidden flex items-center gap-2 overflow-x-auto pb-0.5 no-print">
                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    handleSelectTab("review");
                  }}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer ${
                    activeTab === "review"
                      ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-fg,var(--accent))]"
                      : "bg-[var(--surface-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.tabs.review}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    handleSelectTab("exam-night");
                  }}
                  className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer ${
                    activeTab === "exam-night"
                      ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-fg,var(--accent))]"
                      : "bg-[var(--surface-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
                  }`}
                >
                  <FileText className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.tabs["exam-night"]}</span>
                </button>
              </div>
            </>
          )}

          {/* Active Tab Panel (Optical 160ms Settle) */}
          <div key={activeTab} className="route-settle">
            {activeTab === "learn" && (
              <LearnTab
                bundle={bundle}
                activeLessonId={activeLessonId}
                showOverview={showOverview}
                onSelectOverview={handleSelectOverview}
                onSelectLesson={handleSelectLesson}
                onStartSmartSession={handleStartSmartSession}
                onPracticeLecture={handlePracticeLecture}
                onOpenBanks={() => handleSelectTab("practice")}
              />
            )}

            {activeTab === "practice" && (
              <BanksTab
                bundle={bundle}
                smartLaunchNonce={smartLaunchNonce}
                lectureDrillRequest={lectureDrillRequest}
                onQuizActiveChange={setIsQuizActive}
              />
            )}

            {activeTab === "review" && (
              <MistakesTab
                bundle={bundle}
                initialTopView={initialIntent.reviewInitialView}
              />
            )}

            {activeTab === "exam-night" && <ExamNightTab bundle={bundle} />}

            {activeTab === "practical" && <PracticalTab bundle={bundle} />}
          </div>
        </>
      ) : (
        <div className="surface-card rounded-2xl p-8 text-center text-[14px] text-[var(--text-secondary)]">
          {copy.workspace.comingSoonNotice}
        </div>
      )}

      {/* Translucent Mobile Course Floating Bottom Bar (<768px Thumb Zone) */}
      {isOpen && !focusMode && !isQuizActive && (
        <ModalPortal lockScroll={false}>
          <nav
            aria-label="Course navigation"
            className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 z-40 mx-auto max-w-[420px] no-print"
          >
          <div
            className={`ios-dock-glass rounded-[22px] p-1.5 grid gap-1 text-center ${
              subject.hasCompiler ? "grid-cols-4" : "grid-cols-3"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                sound.tick();
                setShowOverview(false);
                handleSelectTab("learn");
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-2 transition-colors active:scale-[0.97] cursor-pointer ${
                activeTab === "learn" && !showOverview
                  ? "bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.7} />
              <span className="text-[10.5px] font-medium leading-none truncate max-w-full px-1">
                {uiLang === "ar" ? "الشرح" : "Learn"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.tick();
                handleSelectTab("practice");
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-2 transition-colors active:scale-[0.97] cursor-pointer ${
                activeTab === "practice"
                  ? "bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Layers className="h-4 w-4" strokeWidth={1.7} />
              <span className="text-[10.5px] font-medium leading-none truncate max-w-full px-1">
                {uiLang === "ar" ? "البنك" : "Bank"}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.tick();
                handleSelectOverview();
              }}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-2 transition-colors active:scale-[0.97] cursor-pointer ${
                activeTab === "learn" && showOverview
                  ? "bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <FolderOpen className="h-4 w-4" strokeWidth={1.7} />
              <span className="text-[10.5px] font-medium leading-none truncate max-w-full px-1">
                {uiLang === "ar" ? "الملفات" : "Files"}
              </span>
            </button>

            {subject.hasCompiler && (
              <Link
                href="/compiler"
                onClick={() => sound.thock()}
                className="flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.97]"
              >
                <Terminal className="h-4 w-4" strokeWidth={1.7} />
                <span className="text-[10.5px] font-medium leading-none truncate max-w-full px-1">
                  {uiLang === "ar" ? "الكومبايلر" : "Compiler"}
                </span>
              </Link>
            )}
          </div>
          </nav>
        </ModalPortal>
      )}

      {/* Deep-Link Shared Question Preview Modal (?q=<questionId>) */}
      <SharedQuestionModal
        subject={subject}
        question={sharedQuestion}
        lecture={sharedQuestionLecture}
        onClose={handleCloseSharedQuestion}
        onPracticeFullBank={handlePracticeFullBankFromShared}
      />
    </div>
  );
}
