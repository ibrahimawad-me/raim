"use client";

import React from "react";
import Link from "next/link";
import { Archive, ArrowRight, Calendar, Clock } from "lucide-react";
import { getExamScheduleState, isSubjectOpen } from "@/content/registry";
import { getBiteSizedMilestone } from "@/lib/mastery";
import type { Subject } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { CourseMotif } from "@/components/ui/CourseMotif";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

interface SubjectCardProps {
  subject: Subject;
}

export function SubjectCard({ subject }: SubjectCardProps) {
  const {
    uiLang,
    copy,
    getSubjectMastery,
    getSubjectMasteryState,
    getReadLessonCount,
    getMasteredLectureCount,
    recordVisit,
  } = useRaim();

  const isOpen = isSubjectOpen(subject.status);
  const isArUi = uiLang === "ar";
  const displayTitle = isArUi ? subject.titleAr : subject.title;
  const textDir = isArUi ? "rtl" : "ltr";
  const textLang = isArUi ? "ar" : "en";

  const schedule = getExamScheduleState(subject.examDate, subject.status);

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
    if (subject.status === "coming_soon") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
          <Clock className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.comingSoon}</span>
        </span>
      );
    }

    if (schedule.kind === "completed") {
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
    if (!isOpen) {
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

    if (subject.questionCount === 0 && subject.lectureCount === 0) {
      return <span>{copy.curriculum.readyForDrop}</span>;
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

  return (
    <SpecularCard
      as="article"
      className={`group relative overflow-hidden anodized-grain flex h-full flex-col justify-between gap-4 rounded-[20px] p-5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "hover:border-[var(--border-strong)]"
          : "opacity-60"
      }`}
    >
      {/* Top & Title Section */}
      <div className="relative z-10 flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            dir="ltr"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
          >
            {subject.status === "active" && (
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

        {/* Conditional Razor-Thin Monochrome Progress Bar (Kinder bite-sized milestones early on) */}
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

      {/* Direct Action Row (Unmistakable Zero-Guesswork Entry Points) */}
      {isOpen && (subject.questionCount > 0 || subject.lectureCount > 0) ? (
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
      ) : (
        <div className="relative z-10 pt-3 border-t border-[var(--border-hairline)] text-[11.5px] text-[var(--text-tertiary)]">
          {copy.curriculum.comingSoon}
        </div>
      )}
    </SpecularCard>
  );
}
