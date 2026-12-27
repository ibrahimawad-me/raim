"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { getLiveSubjects } from "@/content/registry";
import { getSubjectContent } from "@/content/subjects";
import type { WorkspaceTab } from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { OverviewTab } from "@/components/workspace/OverviewTab";
import { LearnTab } from "@/components/workspace/LearnTab";
import { BanksTab } from "@/components/workspace/BanksTab";
import { MistakesTab } from "@/components/workspace/MistakesTab";
import { ExamNightTab } from "@/components/workspace/ExamNightTab";
import { PracticalTab } from "@/components/workspace/PracticalTab";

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
    lastVisited,
    recordVisit,
    isLessonRead,
    getReadLessonCount,
  } = useRaim();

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
    label: s.code,
  }));

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Top Breadcrumb + Quick Subject Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-200"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" strokeWidth={1.6} />
          <span>{copy.workspace.backToCurriculum}</span>
        </Link>

        <div dir="ltr" className="overflow-x-auto max-w-full">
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
      </div>

      {/* Subject Workspace Header Card */}
      <SpecularCard as="section" className="rounded-2xl p-6 sm:p-7">
        {/* Top Metadata Strip (UI language) */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border-hairline)]">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span
              dir="ltr"
              className="rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1 font-mono font-medium text-[var(--text-primary)] tabular-nums"
            >
              {subject.code}
            </span>
            <span className="text-[var(--text-secondary)] tabular-nums">
              {copy.workspace.levelPrefix}{" "}
              <span dir="ltr" className="font-mono">
                {subject.level}
              </span>{" "}
              · {copy.workspace.semesterPrefix}{" "}
              <span dir="ltr" className="font-mono">
                {subject.semester}
              </span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-[12px]">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] font-medium ${
                isLive
                  ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                  : "bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
              }`}
            >
              {isLive ? (
                <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
              ) : (
                <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>{verification}</span>
            </span>

            <span className="text-[var(--text-tertiary)]">
              {copy.workspace.updatedLabel}{" "}
              <span dir="ltr" className="font-mono tabular-nums">
                {subject.updatedAt}
              </span>
            </span>
          </div>
        </div>

        {/* Native-Direction Title + Action Row */}
        <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div
            dir={contentDir}
            lang={subject.lang}
            className="min-w-0 flex-1 text-start"
          >
            <h1
              className={`text-[26px] sm:text-[32px] font-semibold leading-[1.18] text-[var(--text-primary)] ${
                isNativeAr ? "tracking-normal" : "tracking-[-0.025em]"
              }`}
            >
              {nativeTitle}
            </h1>
            <p className="mt-2 text-[14.5px] leading-[1.7] text-[var(--text-secondary)] max-w-[68ch]">
              {nativeDescription}
            </p>

            {isLive && (
              <div
                dir={uiLang === "ar" ? "rtl" : "ltr"}
                className="mt-3.5 flex flex-wrap items-center gap-2 text-[12px] text-[var(--text-secondary)]"
              >
                <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 tabular-nums">
                  <span dir="ltr" className="font-mono font-medium text-[var(--text-primary)]">
                    {subject.mcqCount}
                  </span>{" "}
                  {copy.workspace.mcqLabel}
                </span>
                <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 tabular-nums">
                  <span dir="ltr" className="font-mono font-medium text-[var(--text-primary)]">
                    {subject.tfCount}
                  </span>{" "}
                  {copy.workspace.tfLabel}
                </span>
                <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 tabular-nums">
                  <span dir="ltr" className="font-mono font-medium text-[var(--text-primary)]">
                    {pdfs.length}
                  </span>{" "}
                  {copy.workspace.pdfsLabel}
                </span>
              </div>
            )}
          </div>

          {isLive && allLessons.length > 0 && (
            <button
              type="button"
              onClick={handleContinueLearning}
              className="inline-flex h-11 shrink-0 self-start sm:self-end items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13.5px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer no-print"
            >
              <span>
                {readLessonCount > 0
                  ? copy.workspace.continueLesson
                  : copy.workspace.startLearning}
              </span>
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </button>
          )}
        </div>
      </SpecularCard>

      {/* Workspace Sub-Navigation Bar (6 Tabs / 5 for non-programming) */}
      {isLive ? (
        <>
          <div className="overflow-x-auto pb-1 no-print">
            <SegmentedControl<WorkspaceTab>
              options={tabOptions}
              value={activeTab}
              onChange={handleSelectTab}
              ariaLabel={nativeTitle}
            />
          </div>

          {/* Active Tab Panel */}
          <div>
            {activeTab === "overview" && <OverviewTab bundle={bundle} />}

            {activeTab === "learn" && (
              <LearnTab
                bundle={bundle}
                activeLessonId={activeLessonId}
                onSelectLesson={handleSelectLesson}
              />
            )}

            {activeTab === "exam-night" && <ExamNightTab bundle={bundle} />}

            {activeTab === "banks" && <BanksTab bundle={bundle} />}

            {activeTab === "mistakes" && <MistakesTab bundle={bundle} />}

            {activeTab === "practical" && <PracticalTab bundle={bundle} />}
          </div>
        </>
      ) : (
        <div className="surface-card rounded-2xl p-8 text-center text-[14px] text-[var(--text-secondary)]">
          {copy.workspace.comingSoonNotice}
        </div>
      )}
    </div>
  );
}
