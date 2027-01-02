"use client";

import React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  RotateCcw,
} from "lucide-react";
import {
  getExamScheduleState,
  getSubjectExamDate,
  isExamFinished,
  isSubjectOpen,
} from "@/content/registry";
import { getBiteSizedMilestone } from "@/lib/mastery";
import type { Subject } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { CourseMotif } from "@/components/ui/CourseMotif";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

interface SubjectCardProps {
  subject: Subject;
  isArchivedCard?: boolean;
}

export function SubjectCard({
  subject,
  isArchivedCard = false,
}: SubjectCardProps) {
  const {
    uiLang,
    copy,
    now,
    selectedTrack,
    getSubjectMastery,
    getSubjectMasteryState,
    getReadLessonCount,
    getMasteredLectureCount,
    isCourseManuallyDone,
    toggleManualCourseDone,
    recordVisit,
  } = useRaim();

  const isComingSoon =
    Boolean(subject.comingSoon) || subject.status === "coming_soon";
  const isOpen = !isComingSoon && isSubjectOpen(subject.status);
  const hasContent = subject.questionCount > 0 || subject.lectureCount > 0;
  const isArUi = uiLang === "ar";
  const displayTitle = isArUi ? subject.titleAr : subject.title;
  const textDir = isArUi ? "rtl" : "ltr";
  const textLang = isArUi ? "ar" : "en";

  const resolvedExamDate = getSubjectExamDate(subject, selectedTrack);
  const finishedByTime = now
    ? isExamFinished(subject, selectedTrack, now)
    : subject.status === "completed";
  const manuallyDone = isCourseManuallyDone(subject.id);
  const isCompletedState = isArchivedCard || finishedByTime || manuallyDone;

  const schedule = now
    ? getExamScheduleState(
        resolvedExamDate,
        finishedByTime ? "completed" : subject.status,
        now
      )
    : finishedByTime
      ? ({ kind: "completed" } as const)
      : ({ kind: "none" } as const);

  const masteryState = getSubjectMasteryState(subject.id);
  const answeredCount = isOpen ? Object.keys(masteryState.questions).length : 0;
  const readLessonsCount = isOpen ? getReadLessonCount(subject.id) : 0;
  const masteredLecturesCount = isOpen
    ? getMasteredLectureCount(subject.id)
    : 0;

  const hasStarted =
    isOpen &&
    (answeredCount > 0 ||
      readLessonsCount > 0 ||
      masteredLecturesCount > 0 ||
      masteryState.history.length > 0);

  const masteryPercent =
    isOpen && subject.questionCount > 0
      ? getSubjectMastery(subject.id, subject.questionCount)
      : 0;

  const solvedPercent =
    isOpen && subject.questionCount > 0
      ? Math.min(100, Math.round((answeredCount / subject.questionCount) * 100))
      : 0;

  const milestone = getBiteSizedMilestone(
    answeredCount,
    subject.questionCount,
    masteryPercent
  );

  const barPercent = hasStarted
    ? milestone.isEarly
      ? milestone.barPercent
      : Math.max(masteryPercent, solvedPercent, 4)
    : 0;

  const renderTopStatusPill = () => {
    if (isComingSoon) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
          <Clock className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.comingSoon}</span>
        </span>
      );
    }

    if (manuallyDone && !finishedByTime) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
          <CheckCircle2 className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.markedDoneBadge}</span>
        </span>
      );
    }

    if (finishedByTime || schedule.kind === "completed") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
          <Archive className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.completedArchive}</span>
        </span>
      );
    }

    if (schedule.kind === "today") {
      const timeStr = isArUi ? schedule.timeAr : schedule.timeEn;
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] tabular-nums">
          <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.examToday(timeStr)}</span>
        </span>
      );
    }

    if (schedule.kind === "tomorrow") {
      const timeStr = isArUi ? schedule.timeAr : schedule.timeEn;
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)] tabular-nums">
          <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.examTomorrow(timeStr)}</span>
        </span>
      );
    }

    if (schedule.kind === "upcoming") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] tabular-nums">
          <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.examDaysRemaining(schedule.days)}</span>
        </span>
      );
    }

    return null;
  };

  const renderQuietMetadata = () => {
    if (isComingSoon) {
      const badge = isArUi
        ? subject.verificationBadgeAr
        : subject.verificationBadge;
      if (schedule.kind === "upcoming") {
        return (
          <span className="tabular-nums">
            {badge} · {copy.curriculum.examDaysRemaining(schedule.days)}
          </span>
        );
      }
      return <span>{badge}</span>;
    }

    if (!hasContent) {
      return <span>{copy.curriculum.inPreparation}</span>;
    }

    return (
      <span className="inline-flex flex-wrap items-center gap-1.5 tabular-nums">
        <span>{copy.curriculum.questionsShort(subject.questionCount)}</span>
        <span aria-hidden="true" className="text-[var(--text-tertiary)]">
          ·
        </span>
        <span>{copy.curriculum.notesMeta(subject.lectureCount)}</span>
      </span>
    );
  };

  const canToggleManualDone = !isComingSoon && !finishedByTime;

  return (
    <SpecularCard
      as="article"
      className={`group relative overflow-hidden anodized-grain flex h-full flex-col justify-between gap-4 rounded-[20px] p-5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "hover:border-[var(--border-strong)]"
          : "opacity-65"
      }`}
    >
      {/* Top & Title Section */}
      <div className="relative z-10 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
          >
            {isOpen && !isCompletedState && (
              <span aria-hidden="true" className="telemetry-dot" />
            )}
            <span>{subject.code}</span>
          </span>

          {renderTopStatusPill()}
        </div>

        <div className="relative flex-1 text-start min-h-[60px]">
          {isOpen ? (
            <Link
              href={`/subjects/${subject.id}`}
              onClick={() => {
                sound.thock();
                recordVisit(subject.id, "overview");
              }}
              className="block relative z-10 pe-20 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)]"
            >
              <h3
                className={`text-[17px] font-semibold text-[var(--text-primary)] group-hover:opacity-90 leading-[1.28] ${
                  isArUi
                    ? "tracking-normal"
                    : "ltr:tracking-[-0.02em] rtl:tracking-normal"
                }`}
              >
                <bdi dir={textDir} lang={textLang}>
                  {displayTitle}
                </bdi>
              </h3>
              <p className="mt-1.5 text-[12.5px] text-[var(--text-secondary)]">
                {renderQuietMetadata()}
              </p>
            </Link>
          ) : (
            <div className="relative z-10 pe-20">
              <h3
                className={`text-[17px] font-semibold text-[var(--text-primary)] leading-[1.28] ${
                  isArUi
                    ? "tracking-normal"
                    : "ltr:tracking-[-0.02em] rtl:tracking-normal"
                }`}
              >
                <bdi dir={textDir} lang={textLang}>
                  {displayTitle}
                </bdi>
              </h3>
              <p className="mt-1.5 text-[12.5px] text-[var(--text-secondary)]">
                {renderQuietMetadata()}
              </p>
            </div>
          )}

          <CourseMotif
            subjectId={subject.id}
            className="absolute bottom-0 end-0 z-0 opacity-75"
          />
        </div>

        {/* Conditional Razor-Thin Monochrome Progress Bar */}
        {hasStarted && subject.questionCount > 0 && (
          <div className="relative z-10 mt-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-tertiary)] tabular-nums">
              <span className="truncate">
                {milestone.isEarly
                  ? milestone.isFirstMilestone
                    ? copy.curriculum.milestoneFirst(
                        milestone.current,
                        milestone.target
                      )
                    : copy.curriculum.milestoneNextGoal(
                        milestone.current,
                        milestone.target
                      )
                  : copy.curriculum.progressAnswered(
                      answeredCount,
                      subject.questionCount
                    )}
              </span>
              <span
                dir="ltr"
                className="shrink-0 font-mono font-medium text-[var(--text-secondary)]"
              >
                {milestone.isEarly
                  ? `${answeredCount}/${subject.questionCount}`
                  : masteryPercent > 0
                    ? `${masteryPercent}%`
                    : `${solvedPercent}%`}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={barPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${displayTitle} ${copy.curriculum.masteryLabel}`}
              className="w-full h-1 rounded-full recessed-well border-0 overflow-hidden"
            >
              <div
                className="h-full rounded-full bg-[var(--text-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${barPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Direct Action Row */}
      {isOpen && hasContent ? (
        <div className="relative z-10 pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <Link
              href={`/subjects/${subject.id}?tab=learn`}
              onClick={() => {
                sound.thock();
                recordVisit(subject.id, "learn");
              }}
              className="inline-flex h-8 items-center rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75 hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985]"
            >
              {copy.curriculum.actionNotes}
            </Link>

            <Link
              href={`/subjects/${subject.id}?tab=banks`}
              onClick={() => {
                sound.thock();
                recordVisit(subject.id, "banks");
              }}
              className="inline-flex h-8 items-center rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/75 hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985]"
            >
              {copy.curriculum.actionExamBank}
            </Link>
          </div>

          <div className="flex items-center gap-1.5">
            {canToggleManualDone && (
              <button
                type="button"
                onClick={() => toggleManualCourseDone(subject.id)}
                title={
                  manuallyDone
                    ? copy.curriculum.restoreCourse
                    : copy.curriculum.markDone
                }
                aria-label={
                  manuallyDone
                    ? copy.curriculum.restoreCourse
                    : copy.curriculum.markDone
                }
                className="inline-flex h-8 items-center gap-1 rounded-[9px] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-transparent hover:bg-[var(--surface-subtle)] px-2 text-[11.5px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {manuallyDone ? (
                  <>
                    <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                    <span>{copy.curriculum.restoreCourse}</span>
                  </>
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
              </button>
            )}

            {subject.questionCount > 0 && (
              <Link
                href={`/subjects/${subject.id}?tab=banks&quick=warmup`}
                onClick={() => {
                  sound.thock();
                  recordVisit(subject.id, "banks");
                }}
                className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--btn-primary-bg)] text-[var(--text-primary)] hover:text-[var(--btn-primary-fg)] px-3 text-[12px] font-medium transition-colors active:scale-[0.985]"
              >
                <span>{copy.curriculum.actionWarmup}</span>
                <ArrowRight
                  className="h-3 w-3 rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="relative z-10 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-tertiary)]">
          <span>
            {isComingSoon
              ? copy.curriculum.comingSoon
              : copy.curriculum.readyForDrop}
          </span>
          {canToggleManualDone && (
            <button
              type="button"
              onClick={() => toggleManualCourseDone(subject.id)}
              className="inline-flex h-7 items-center gap-1 rounded-[8px] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              {manuallyDone ? (
                <>
                  <RotateCcw className="h-3 w-3" strokeWidth={1.6} />
                  <span>{copy.curriculum.restoreCourse}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.6} />
                  <span>{copy.curriculum.markDone}</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
    </SpecularCard>
  );
}
