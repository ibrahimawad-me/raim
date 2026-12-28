"use client";

import React from "react";
import Link from "next/link";
import { Archive, Calendar, Clock } from "lucide-react";
import { getExamScheduleState, isSubjectOpen } from "@/content/registry";
import type { Subject } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { CourseMotif } from "@/components/ui/CourseMotif";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

interface SubjectCardProps {
  subject: Subject;
}

export function SubjectCard({ subject }: SubjectCardProps) {
  const { uiLang, copy, getSubjectMastery, recordVisit } = useRaim();

  const isOpen = isSubjectOpen(subject.status);
  const isArUi = uiLang === "ar";
  const displayTitle = isArUi ? subject.titleAr : subject.title;
  const displayDescription = isArUi
    ? subject.descriptionAr
    : subject.description;
  const textDir = isArUi ? "rtl" : "ltr";
  const textLang = isArUi ? "ar" : "en";

  const schedule = getExamScheduleState(subject.examDate, subject.status);

  const masteryPercent =
    isOpen && subject.questionCount > 0
      ? getSubjectMastery(subject.id, subject.questionCount)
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
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)] tabular-nums">
          <Calendar className="h-3 w-3 shrink-0" strokeWidth={1.6} />
          <span>{copy.curriculum.examDaysRemaining(schedule.days)}</span>
        </span>
      );
    }

    const verification = isArUi
      ? subject.verificationBadgeAr
      : subject.verificationBadge;
    return (
      <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)]">
        {verification}
      </span>
    );
  };

  const renderBottomMetaLeft = () => {
    if (!isOpen) {
      if (schedule.kind === "upcoming") {
        return (
          <span className="tabular-nums">
            {copy.curriculum.comingSoon} ·{" "}
            {copy.curriculum.examDaysRemaining(schedule.days)}
          </span>
        );
      }
      return copy.curriculum.comingSoon;
    }

    if (subject.questionCount === 0 && subject.lectureCount === 0) {
      return <span>{copy.curriculum.readyForDrop}</span>;
    }

    return (
      <>
        <span
          dir="ltr"
          className="font-mono text-[var(--text-primary)] font-medium"
        >
          {subject.questionCount}
        </span>{" "}
        {copy.curriculum.questionsUnit}
        {" · "}
        <span
          dir="ltr"
          className="font-mono text-[var(--text-primary)] font-medium"
        >
          {subject.lectureCount}
        </span>{" "}
        {copy.curriculum.lecturesUnit}
      </>
    );
  };

  const cardBody = (
    <SpecularCard
      as="article"
      className={`group relative overflow-hidden anodized-grain flex h-full flex-col justify-between gap-5 rounded-[20px] p-6 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isOpen
          ? "hover:border-[var(--border-strong)] active:scale-[0.992] cursor-pointer"
          : "opacity-60"
      }`}
    >
      <div className="relative z-10 flex-1">
        <div className="flex items-center justify-between gap-2 mb-3.5">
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

        <div className="relative text-start min-h-[72px]">
          <h3
            className={`relative z-10 pe-24 text-[18px] font-semibold text-[var(--text-primary)] mb-1 leading-[1.25] ${
              isArUi
                ? "tracking-normal"
                : "ltr:tracking-[-0.02em] rtl:tracking-normal"
            }`}
          >
            <bdi dir={textDir} lang={textLang}>
              {displayTitle}
            </bdi>
          </h3>
          <p className="relative z-10 pe-28 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[68ch]">
            <bdi dir={textDir} lang={textLang}>
              {displayDescription}
            </bdi>
          </p>

          <CourseMotif
            subjectId={subject.id}
            className="absolute bottom-0 end-0 z-0"
          />
        </div>
      </div>

      <div className="relative z-10 pt-4 border-t border-[var(--border-hairline)]">
        <div className="flex items-center justify-between text-[12px] tabular-nums mb-2">
          <span className="text-[var(--text-secondary)]">
            {renderBottomMetaLeft()}
          </span>
          <span
            dir="ltr"
            className="font-mono font-medium text-[var(--text-primary)]"
          >
            {isOpen && subject.questionCount > 0 ? `${masteryPercent}%` : "—"}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={isOpen ? masteryPercent : 0}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${displayTitle} ${copy.curriculum.masteryLabel}`}
          className="w-full h-1.5 rounded-full recessed-well border-0 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[var(--text-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${isOpen ? masteryPercent : 0}%` }}
          />
        </div>
      </div>
    </SpecularCard>
  );

  if (!isOpen) {
    return cardBody;
  }

  return (
    <Link
      href={`/subjects/${subject.id}`}
      onClick={() => {
        sound.thock();
        recordVisit(subject.id, "overview");
      }}
      className="block h-full rounded-[20px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
    >
      {cardBody}
    </Link>
  );
}
