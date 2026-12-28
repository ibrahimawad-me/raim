"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock } from "lucide-react";
import { getLiveSubjects } from "@/content/registry";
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
      lastVisited.subjectId === subjectId &&
      lastVisited.lessonId &&
      allLessons.some((l) => l.id === lastVisited.lessonId)
    ) {
      return lastVisited.lessonId;
    }
    return allLessons[0]?.id ?? null;
  }, [searchParams, allLessons, lastVisited, subjectId]);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>(initialTab);
  const [activeLessonId, setActiveLessonId] = useState<string | null>(
    initialLessonId
  );
  const [smartLaunchNonce, setSmartLaunchNonce] = useState(0);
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
    if (!bundle || bundle.subject.status !== "live") return;
    recordVisit(bundle.subject.id, activeTab, activeLessonId ?? undefined);
  }, [bundle, activeTab, activeLessonId, recordVisit]);

  const handleSelectTab = useCallback(
    (tab: WorkspaceTab) => {
      setActiveTab(tab);
      if (bundle && bundle.subject.status === "live") {
        recordVisit(bundle.subject.id, tab, activeLessonId ?? undefined);
      }
    },
    [bundle, activeLessonId, recordVisit]
  );

  const handleSelectLesson = useCallback(
    (lessonId: string) => {
      setActiveLessonId(lessonId);
      if (bundle && bundle.subject.status === "live") {
        recordVisit(bundle.subject.id, "learn", lessonId);
      }
    },
    [bundle, recordVisit]
  );

  const handleContinueLearning = useCallback(() => {
    if (!bundle) return;
    sound.thock();
    // Pick last visited lesson for this subject, else first unread, else first lesson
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
  const isLive = subject.status === "live";
  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";
  const nativeTitle = isNativeAr ? subject.titleAr : subject.title;
  const nativeDescription = isNativeAr
    ? subject.descriptionAr
    : subject.description;
  const verification =
    uiLang === "ar" ? subject.verificationBadgeAr : subject.verificationBadge;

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
    label:
      s.id === "cs-101"
        ? "CS 101 · C++"
        : s.id === "arabic-101"
          ? "ARABIC 101 · العربية"
          : s.id === "mgt-101"
            ? "MGT 101 · Management"
            : s.code,
  }));

  return (
    <div
      className={`mx-auto max-w-7xl px-4 sm:px-6 space-y-6 ${
        focusMode ? "py-14 sm:py-16" : "py-8 sm:py-10"
      }`}
    >
      {/* Unified Subject Switcher & Header Card (Hidden in Studio Focus Mode) */}
      {!focusMode && (
        <SpecularCard as="section" className="rounded-[22px] p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
          <div className="overflow-x-auto max-w-full no-print">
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

          <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium ${
                isLive
                  ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--status-correct)]"
                  : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-tertiary)]"
              }`}
            >
              {isLive ? (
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

            {isLive && (
              <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                <span dir="ltr" className="font-mono font-medium text-[var(--text-primary)]">
                  {subject.mcqCount}
                </span>{" "}
                {copy.workspace.mcqLabel}
                {" · "}
                <span dir="ltr" className="font-mono font-medium text-[var(--text-primary)]">
                  {subject.tfCount}
                </span>{" "}
                {copy.workspace.tfLabel}
                {" · "}
                <span dir="ltr" className="font-mono font-medium text-[var(--text-primary)]">
                  {pdfs.length}
                </span>{" "}
                {copy.workspace.pdfsLabel}
              </span>
            )}
          </div>
        </div>

        {/* Symmetric UI-Direction Header + Native-Script <bdi> Title + Action Row */}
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
                isNativeAr ? "tracking-normal" : "ltr:tracking-[-0.025em] rtl:tracking-normal"
              }`}
            >
              <bdi dir={contentDir} lang={subject.lang}>
                {nativeTitle}
              </bdi>
            </h1>
            <p className="mt-1 text-[13.5px] leading-[1.65] text-[var(--text-secondary)] max-w-[68ch]">
              <bdi dir={contentDir} lang={subject.lang}>
                {nativeDescription}
              </bdi>
            </p>
          </div>

          {isLive && allLessons.length > 0 && (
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
      {isLive ? (
        <>
          {!focusMode && (
            <div className="overflow-x-auto pb-1 no-print">
              <SegmentedControl<WorkspaceTab>
                options={tabOptions}
                value={activeTab}
                onChange={handleSelectTab}
                ariaLabel={nativeTitle}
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
              />
            )}

            {activeTab === "exam-night" && <ExamNightTab bundle={bundle} />}

            {activeTab === "banks" && (
              <BanksTab bundle={bundle} smartLaunchNonce={smartLaunchNonce} />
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
