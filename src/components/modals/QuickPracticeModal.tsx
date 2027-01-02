"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Check, X } from "lucide-react";
import {
  getExamScheduleState,
  getSubjectExamDate,
  getSubjectsForTrack,
  isExamFinished,
  isSubjectOpen,
  type ExamScheduleState,
} from "@/content/registry";
import type { Subject } from "@/types/curriculum";
import {
  useRaim,
  type QuickPracticeMode,
} from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { sound } from "@/lib/sound";

interface SubjectOptionSummary {
  subject: Subject;
  schedule: ExamScheduleState;
  unseenCount: number;
  activeMistakesCount: number;
  sortWeight: number;
}

function getScheduleSortWeight(
  schedule: ExamScheduleState,
  examDate?: string
): number {
  if (schedule.kind === "today") return 0;
  if (schedule.kind === "tomorrow") return 1;
  if (schedule.kind === "upcoming") return 10 + schedule.days;
  if (schedule.kind === "completed") {
    const ts = examDate ? new Date(examDate).getTime() : 0;
    return 10_000 - (Number.isFinite(ts) ? ts / 1e11 : 0);
  }
  return 20_000;
}

export function QuickPracticeModal() {
  const router = useRouter();
  const {
    quickPracticeModalState,
    closeQuickPracticeModal,
    hasGenuineHistory,
    lastVisited,
    selectedTrack,
    now,
    uiLang,
    copy,
    getSubjectMasteryState,
    recordVisit,
  } = useRaim();

  const { open, initialSubjectId, initialMode } = quickPracticeModalState;
  const isArUi = uiLang === "ar";

  const subjectSummaries = useMemo<SubjectOptionSummary[]>(() => {
    const live = getSubjectsForTrack(selectedTrack).filter(
      (s) => isSubjectOpen(s.status) && !s.comingSoon && s.questionCount > 0
    );
    const refNow = now ?? new Date();
    return live
      .map((subject) => {
        const examDate = getSubjectExamDate(subject, selectedTrack);
        const finished = isExamFinished(subject, selectedTrack, refNow);
        const schedule = getExamScheduleState(
          examDate,
          finished ? "completed" : subject.status,
          refNow
        );
        const masteryState = getSubjectMasteryState(subject.id);
        const attemptedCount = Object.keys(masteryState.questions).length;
        const unseenCount = Math.max(0, subject.questionCount - attemptedCount);
        const activeMistakesCount = Object.values(masteryState.questions).filter(
          (rec) => rec.inMistakeLog && rec.mastery !== "mastered"
        ).length;
        return {
          subject,
          schedule,
          unseenCount,
          activeMistakesCount,
          sortWeight: getScheduleSortWeight(schedule, examDate),
        };
      })
      .sort((a, b) => a.sortWeight - b.sortWeight);
  }, [getSubjectMasteryState, selectedTrack, now]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<string>("");
  const [selectedMode, setSelectedMode] =
    useState<QuickPracticeMode>("warmup");

  // Initialize selection cleanly each time the modal opens
  useEffect(() => {
    if (!open || subjectSummaries.length === 0) return;

    let defaultSubId = subjectSummaries[0].subject.id;
    if (
      initialSubjectId &&
      subjectSummaries.some((item) => item.subject.id === initialSubjectId)
    ) {
      defaultSubId = initialSubjectId;
    } else if (
      hasGenuineHistory &&
      lastVisited.subjectId &&
      subjectSummaries.some((item) => item.subject.id === lastVisited.subjectId)
    ) {
      defaultSubId = lastVisited.subjectId;
    }

    setSelectedSubjectId(defaultSubId);

    const chosenSummary =
      subjectSummaries.find((s) => s.subject.id === defaultSubId) ??
      subjectSummaries[0];

    if (initialMode === "mistakes" && chosenSummary.activeMistakesCount === 0) {
      setSelectedMode("warmup");
    } else if (initialMode) {
      setSelectedMode(initialMode);
    } else {
      setSelectedMode("warmup");
    }
  }, [
    open,
    initialSubjectId,
    initialMode,
    hasGenuineHistory,
    lastVisited.subjectId,
    subjectSummaries,
  ]);

  const activeSummary = useMemo(
    () =>
      subjectSummaries.find((s) => s.subject.id === selectedSubjectId) ??
      subjectSummaries[0] ??
      null,
    [subjectSummaries, selectedSubjectId]
  );

  // If user switches to a subject with 0 mistakes while "mistakes" mode was active, shift cleanly to "warmup"
  useEffect(() => {
    if (
      activeSummary &&
      selectedMode === "mistakes" &&
      activeSummary.activeMistakesCount === 0
    ) {
      setSelectedMode("warmup");
    }
  }, [activeSummary, selectedMode]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeQuickPracticeModal();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closeQuickPracticeModal]);

  if (!open || !activeSummary) return null;

  const handleStart = () => {
    sound.thock();
    const targetId = activeSummary.subject.id;
    recordVisit(targetId, "practice");
    closeQuickPracticeModal();
    router.push(`/subjects/${targetId}?tab=practice&quick=${selectedMode}`);
  };

  const renderExamBadge = (item: SubjectOptionSummary) => {
    const { schedule } = item;
    if (schedule.kind === "today") {
      const timeStr = isArUi ? schedule.timeAr : schedule.timeEn;
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--status-warning)] tabular-nums">
          <Calendar className="h-2.5 w-2.5" strokeWidth={1.6} />
          <span>{copy.curriculum.examToday(timeStr)}</span>
        </span>
      );
    }
    if (schedule.kind === "tomorrow") {
      const timeStr = isArUi ? schedule.timeAr : schedule.timeEn;
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--status-warning)] tabular-nums">
          <Calendar className="h-2.5 w-2.5" strokeWidth={1.6} />
          <span>{copy.curriculum.examTomorrow(timeStr)}</span>
        </span>
      );
    }
    if (schedule.kind === "upcoming") {
      return (
        <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] tabular-nums">
          <Calendar className="h-2.5 w-2.5" strokeWidth={1.6} />
          <span>{copy.curriculum.examDaysRemaining(schedule.days)}</span>
        </span>
      );
    }
    if (schedule.kind === "completed") {
      return (
        <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-tertiary)]">
          {copy.nav.archived}
        </span>
      );
    }
    return null;
  };

  const mistakesCount = activeSummary.activeMistakesCount;
  const mistakesDisabled = mistakesCount === 0;

  const modes: Array<{
    id: QuickPracticeMode;
    title: string;
    meta: string;
    desc: string;
    disabled?: boolean;
  }> = [
    {
      id: "warmup",
      title: copy.quickPractice.modeWarmupTitle,
      meta: copy.quickPractice.modeWarmupMeta,
      desc: copy.quickPractice.modeWarmupDesc,
    },
    {
      id: "rapid",
      title: copy.quickPractice.modeRapidTitle,
      meta: copy.quickPractice.modeRapidMeta,
      desc: copy.quickPractice.modeRapidDesc,
    },
    {
      id: "smart",
      title: copy.quickPractice.modeSmartTitle,
      meta: copy.quickPractice.modeSmartMeta,
      desc: copy.quickPractice.modeSmartDesc,
    },
    {
      id: "mistakes",
      title: copy.quickPractice.modeMistakesTitle,
      meta: mistakesDisabled
        ? copy.quickPractice.modeMistakesEmptyMeta
        : copy.quickPractice.modeMistakesActiveMeta(mistakesCount),
      desc: copy.quickPractice.modeMistakesDesc,
      disabled: mistakesDisabled,
    },
  ];

  const nearestExamId = subjectSummaries[0]?.subject.id;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-practice-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4 bg-black/15 dark:bg-black/75 backdrop-blur-md no-print"
        onClick={closeQuickPracticeModal}
      >
        <div
          className="relative overflow-hidden w-full max-w-[540px] max-h-[90dvh] flex flex-col rounded-[24px] surface-card anodized-grain shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-2xl dark:shadow-black/80"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] px-5 sm:px-6 py-4 shrink-0">
            <div>
              <p
                className={`text-[10.5px] font-medium text-[var(--text-tertiary)] ${
                  isArUi
                    ? "tracking-normal"
                    : "font-mono uppercase tracking-[0.16em]"
                }`}
              >
                {copy.quickPractice.eyebrow}
              </p>
              <h2
                id="quick-practice-modal-title"
                className="mt-0.5 text-[18px] sm:text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal"
              >
                {copy.quickPractice.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={closeQuickPracticeModal}
              aria-label={copy.quickPractice.close}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-5">
            {/* Top Section: Choose Subject */}
            <div>
              <div className="mb-2 text-[11.5px] font-medium text-[var(--text-secondary)]">
                {copy.quickPractice.chooseSubject}
              </div>

              <div
                role="radiogroup"
                aria-label={copy.quickPractice.chooseSubject}
                className="space-y-1.5"
              >
                {subjectSummaries.map((item) => {
                  const isSelected =
                    item.subject.id === activeSummary.subject.id;
                  const title = isArUi
                    ? item.subject.titleAr
                    : item.subject.title;
                  const isRecent =
                    hasGenuineHistory &&
                    lastVisited.subjectId === item.subject.id;
                  const isNextExam =
                    !isRecent &&
                    item.subject.id === nearestExamId &&
                    item.schedule.kind !== "completed";

                  return (
                    <button
                      key={item.subject.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => {
                        sound.detent();
                        setSelectedSubjectId(item.subject.id);
                      }}
                      className={`w-full rounded-[14px] border px-3.5 py-2.5 text-start flex items-center justify-between gap-3 transition-colors duration-150 active:scale-[0.992] cursor-pointer ${
                        isSelected
                          ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                          : "border-[var(--border-hairline)] bg-transparent hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/50 text-[var(--text-primary)]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                              : "border-[var(--border-strong)] bg-transparent"
                          }`}
                        >
                          {isSelected && (
                            <Check className="h-2.5 w-2.5" strokeWidth={2.4} />
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              dir="ltr"
                              className="font-mono text-[11px] font-semibold text-[var(--text-secondary)] tabular-nums"
                            >
                              {item.subject.code}
                            </span>
                            {isRecent && (
                              <span className="rounded px-1.5 py-0.2 text-[10px] font-medium border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-tertiary)]">
                                {copy.quickPractice.lastOpenedTag}
                              </span>
                            )}
                            {isNextExam && (
                              <span className="rounded px-1.5 py-0.2 text-[10px] font-medium border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-tertiary)]">
                                {copy.quickPractice.nextExamTag}
                              </span>
                            )}
                          </div>
                          <p
                            className={`mt-0.5 text-[13.5px] font-medium truncate ${
                              isArUi
                                ? "tracking-normal"
                                : "ltr:tracking-[-0.015em] rtl:tracking-normal"
                            }`}
                          >
                            <bdi
                              dir={isArUi ? "rtl" : "ltr"}
                              lang={isArUi ? "ar" : "en"}
                            >
                              {title}
                            </bdi>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col items-end gap-1 shrink-0">
                        {renderExamBadge(item)}
                        <span className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
                          {item.unseenCount > 0
                            ? copy.quickPractice.unseenCount(item.unseenCount)
                            : copy.quickPractice.allSeenCount(
                                item.subject.questionCount
                              )}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Section: Choose Mode */}
            <div>
              <div className="mb-2 text-[11.5px] font-medium text-[var(--text-secondary)]">
                {copy.quickPractice.chooseMode}
              </div>

              <div
                role="radiogroup"
                aria-label={copy.quickPractice.chooseMode}
                className="space-y-1.5"
              >
                {modes.map((m) => {
                  const isSelected = selectedMode === m.id && !m.disabled;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      disabled={m.disabled}
                      onClick={() => {
                        if (m.disabled) return;
                        sound.detent();
                        setSelectedMode(m.id);
                      }}
                      className={`w-full rounded-[14px] border px-3.5 py-2.5 text-start flex items-center justify-between gap-3 transition-colors duration-150 ${
                        m.disabled
                          ? "border-[var(--border-hairline)] opacity-45 cursor-not-allowed"
                          : isSelected
                            ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] cursor-pointer active:scale-[0.992]"
                            : "border-[var(--border-hairline)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-subtle)]/50 cursor-pointer active:scale-[0.992]"
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                            isSelected
                              ? "border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--bg-canvas)]"
                              : "border-[var(--border-strong)] bg-transparent"
                          }`}
                        >
                          {isSelected && (
                            <Check className="h-2.5 w-2.5" strokeWidth={2.4} />
                          )}
                        </span>

                        <div className="min-w-0 flex-1">
                          <div className="text-[13.5px] font-medium text-[var(--text-primary)]">
                            {m.title}
                          </div>
                          <div className="mt-0.5 text-[12px] text-[var(--text-secondary)]">
                            {m.desc}
                          </div>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums ${
                          isArUi ? "tracking-normal" : "font-mono"
                        }`}
                      >
                        {m.meta}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Footer CTA */}
          <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/25 px-5 sm:px-6 py-3.5 shrink-0">
            <span
              dir="ltr"
              className="hidden sm:inline-block font-mono text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums"
            >
              {activeSummary.subject.code}
            </span>

            <button
              type="button"
              onClick={handleStart}
              className="w-full sm:w-auto inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-6 text-[13.5px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <span>{copy.quickPractice.startCta}</span>
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
