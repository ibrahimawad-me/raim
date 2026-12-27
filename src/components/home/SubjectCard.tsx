"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock } from "lucide-react";
import type { Subject } from "@/types/curriculum";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";

interface SubjectCardProps {
  subject: Subject;
}

export function SubjectCard({ subject }: SubjectCardProps) {
  const { uiLang, copy, getSubjectMastery, recordVisit } = useRaim();

  const isLive = subject.status === "live";
  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  // Course content always renders in its native language & script direction
  const nativeTitle = isNativeAr ? subject.titleAr : subject.title;
  const secondaryTitle = isNativeAr
    ? uiLang === "en"
      ? subject.title
      : null
    : uiLang === "ar"
      ? subject.titleAr
      : null;
  const nativeDescription = isNativeAr
    ? subject.descriptionAr
    : subject.description;

  // UI chrome strictly follows active UI language (EN / AR)
  const verification =
    uiLang === "ar" ? subject.verificationBadgeAr : subject.verificationBadge;
  const langChip = isNativeAr
    ? copy.curriculum.nativeAr
    : copy.curriculum.nativeEn;
  const actionLabel = isLive
    ? copy.curriculum.openSubject
    : copy.curriculum.comingSoon;

  const masteryPercent = isLive
    ? getSubjectMastery(subject.id, subject.questionCount)
    : 0;

  const cardBody = (
    <SpecularCard
      as="article"
      className={`group flex h-full flex-col justify-between rounded-2xl p-6 sm:p-7 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isLive
          ? "hover:border-[var(--border-strong)] active:scale-[0.992]"
          : "opacity-75"
      }`}
    >
      <div>
        {/* Top UI Chrome Metadata Row (follows UI language direction) */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span
              dir="ltr"
              className="font-mono text-[12px] font-medium text-[var(--text-secondary)] tabular-nums"
            >
              {subject.code}
            </span>
            <span className="rounded-md bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--text-tertiary)]">
              {langChip}
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
              isLive
                ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                : "bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
            }`}
          >
            {isLive ? (
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            ) : (
              <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            )}
            <span>{verification}</span>
          </span>
        </div>

        {/* Native-Direction Course Content Block */}
        <div dir={contentDir} lang={subject.lang} className="mt-5 text-start">
          <h3
            className={`text-[19px] font-semibold text-[var(--text-primary)] leading-[1.25] ${
              isNativeAr ? "tracking-normal" : "tracking-[-0.02em]"
            }`}
          >
            {nativeTitle}
          </h3>
          {secondaryTitle && (
            <p
              lang={isNativeAr ? "en" : "ar"}
              className="mt-1 text-[13px] text-[var(--text-tertiary)]"
            >
              <bdi>{secondaryTitle}</bdi>
            </p>
          )}
          <p className="mt-2.5 text-[14px] leading-[1.7] text-[var(--text-secondary)] max-w-[68ch]">
            {nativeDescription}
          </p>
        </div>
      </div>

      {/* Bottom UI Chrome Stats & Mastery Bar */}
      <div className="mt-6 pt-5 border-t border-[var(--border-hairline)]">
        {isLive ? (
          <>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <div className="flex items-center gap-2.5 text-[var(--text-secondary)] tabular-nums">
                <span>
                  <span
                    dir="ltr"
                    className="font-mono font-medium text-[var(--text-primary)]"
                  >
                    {subject.questionCount}
                  </span>{" "}
                  {copy.curriculum.questionsUnit}
                </span>
                <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                  ·
                </span>
                <span>
                  <span
                    dir="ltr"
                    className="font-mono font-medium text-[var(--text-primary)]"
                  >
                    {subject.lectureCount}
                  </span>{" "}
                  {copy.curriculum.lecturesUnit}
                </span>
              </div>

              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] transition-colors duration-200">
                <span>{actionLabel}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </span>
            </div>

            <div className="mt-3.5">
              <div className="flex items-center justify-between text-[12px] text-[var(--text-tertiary)]">
                <span>{copy.curriculum.masteryLabel}</span>
                <span
                  dir="ltr"
                  className="font-mono tabular-nums text-[var(--text-secondary)]"
                >
                  {masteryPercent}%
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={masteryPercent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${nativeTitle} ${copy.curriculum.masteryLabel}`}
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]"
              >
                <div
                  className="h-full rounded-full bg-[var(--status-correct)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: `${masteryPercent}%` }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between text-[13px] text-[var(--text-tertiary)]">
            <span>{actionLabel}</span>
            <span dir="ltr" className="font-mono text-[12px] tabular-nums">
              {subject.code}
            </span>
          </div>
        )}
      </div>
    </SpecularCard>
  );

  if (!isLive) {
    return cardBody;
  }

  return (
    <Link
      href={`/subjects/${subject.id}`}
      onClick={() => recordVisit(subject.id, "overview")}
      className="block h-full rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
    >
      {cardBody}
    </Link>
  );
}
