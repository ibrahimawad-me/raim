"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Archive, ArrowLeft, ArrowRight, Calendar, Clock } from "lucide-react";
import {
  getExamScheduleState,
  getLiveSubjects,
  isSubjectOpen,
} from "@/content/registry";
import { getSubjectContent } from "@/content/subjects";
import type { WorkspaceTab } from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { OverviewTab } from "@/components/workspace/OverviewTab";
import { LearnTab } from "@/components/workspace/LearnTab";
import { BanksTab } from "@/components/workspace/BanksTab";
import { MistakesTab } from "@/components/workspace/MistakesTab";
import { ExamNightTab } from "@/components/workspace/ExamNightTab";
import { PracticalTab } from "@/components/workspace/PracticalTab";
import { SharedQuestionModal } from "@/components/modals/SharedQuestionModal";

interface SubjectWorkspaceClientProps {
  subjectId: string;
}

const ALL_TABS: readonly WorkspaceTab[] = [
  "overview",
  "learn",
  "banks",
  "mistakes",
  "exam-night",
  "practical",
] as const;

export function SubjectWorkspaceClient({
  subjectId,
}: SubjectWorkspaceClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    uiLang,
    copy,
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
  const liveSubjects = useMemo(() => getLiveSubjects(), []);

  const availableTabs = useMemo<WorkspaceTab[]>(() => {
    if (!bundle) return [];
    return ALL_TABS.filter(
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

  const initialTab = useMemo<WorkspaceTab>(() => {
    const paramTab = searchParams.get("tab") as WorkspaceTab | null;
    if (paramTab && availableTabs.includes(paramTab)) return paramTab;
    return "overview";
  }, [searchParams, availableTabs]);

  const initialLessonId = useMemo<string | null>(() => {
    const paramLesson = searchParams.get("lesson");
    if (paramLesson && allLessons.some((l) => l.id === paramLesson)) {
      return paramLesson;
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
  }, [searchParams, allLessons, lastVisited, bundle]);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(
    initialLessonId
  );
  const [smartLaunchNonce, setSmartLaunchNonce] = useState(0);
  const [lectureDrillRequest, setLectureDrillRequest] = useState<{
    lectureId: string;
    nonce: number;
  } | null>(null);
  const [dismissedSharedQId, setDismissedSharedQId] = useState<string | null>(
    null
  );

  const paramQuestionId = searchParams.get("q");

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
    setActiveTab("banks");
    router.replace(`/subjects/${subjectId}?tab=banks`, { scroll: false });
  }, [paramQuestionId, router, subjectId]);

  // Sync tab/lesson when navigating between subjects or query params change
  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, subjectId]);

  useEffect(() => {
    setActiveLessonId(initialLessonId);
  }, [initialLessonId, subjectId]);

  // Persist lastVisited on entry and whenever tab/lesson changes
  useEffect(() => {
    if (!bundle || !isSubjectOpen(bundle.subject.status)) return;
    recordVisit(bundle.subject.id, activeTab, activeLessonId ?? undefined);
  }, [bundle, activeTab, activeLessonId, recordVisit]);

  const handleSelectTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      if (bundle && isSubjectOpen(bundle.subject.status)) {
        recordVisit(bundle.subject.id, tab, activeLessonId ?? undefined);
      }
    },
    [bundle, activeLessonId, recordVisit]
  );

  const handleSelectLesson = useCallback(
    (lessonId: string) => {
      setActiveLessonId(lessonId);
      if (bundle && isSubjectOpen(bundle.subject.status)) {
        recordVisit(bundle.subject.id, "learn", lessonId);
      }
    },
    [bundle, recordVisit]
  );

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
    setActiveTab("learn");
    recordVisit(bundle.subject.id, "learn", targetLessonId ?? undefined);
  }, [bundle, allLessons, activeLessonId, isLessonRead, recordVisit]);

  const handleStartSmartSession = useCallback(() => {
    if (!bundle) return;
    setActiveTab("banks");
    setSmartLaunchNonce((n) => n + 1);
    recordVisit(bundle.subject.id, "banks", activeLessonId ?? undefined);
  }, [bundle, activeLessonId, recordVisit]);

  const handlePracticeLecture = useCallback(
    (lectureId: string) => {
      if (!bundle) return;
      sound.thock();
      setActiveTab("banks");
      setLectureDrillRequest((prev) => ({
        lectureId,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      recordVisit(bundle.subject.id, "banks", activeLessonId ?? undefined);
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
  const schedule = getExamScheduleState(subject.examDate, subject.status);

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
        focusMode ? "py-14 sm:py-16" : "py-8 sm:py-10"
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
                    recordVisit(nextId, "overview");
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

      {/* Workspace Sub-Navigation Bar (6 Tabs / 5 for non-programming) */}
      {isOpen ? (
        <>
          {!focusMode && (
            <div className="overflow-x-auto pb-1 no-print">
              <SegmentedControl<WorkspaceTab>
                options={tabOptions}
                value={activeTab}
                onChange={handleSelectTab}
                ariaLabel={displayTitle}
              />
            </div>
          )}

          {/* Active Tab Panel (Optical 160ms Settle) */}
          <div key={activeTab} className="route-settle">
            {activeTab === "overview" && (
              <OverviewTab
                bundle={bundle}
                onStartSmartSession={handleStartSmartSession}
              />
            )}

            {activeTab === "learn" && (
              <LearnTab
                bundle={bundle}
                activeLessonId={activeLessonId}
                onSelectLesson={handleSelectLesson}
                onPracticeLecture={handlePracticeLecture}
                onOpenBanks={() => handleSelectTab("banks")}
              />
            )}

            {activeTab === "exam-night" && <ExamNightTab bundle={bundle} />}

            {activeTab === "banks" && (
              <BanksTab
                bundle={bundle}
                smartLaunchNonce={smartLaunchNonce}
                lectureDrillRequest={lectureDrillRequest}
              />
            )}

            {activeTab === "mistakes" && <MistakesTab bundle={bundle} />}

            {activeTab === "practical" && <PracticalTab bundle={bundle} />}
          </div>
        </>
      ) : (
        <div className="surface-card rounded-2xl p-8 text-center text-[14px] text-[var(--text-secondary)]">
          {copy.workspace.comingSoonNotice}
        </div>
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
