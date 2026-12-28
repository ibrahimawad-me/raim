"use client";

import React from "react";
import Link from "next/link";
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

  const isLive = subject.status === "live";
  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  const nativeTitle = isNativeAr ? subject.titleAr : subject.title;
  const nativeDescription = isNativeAr
    ? subject.descriptionAr
    : subject.description;

  const verification =
    uiLang === "ar" ? subject.verificationBadgeAr : subject.verificationBadge;

  const masteryPercent = isLive
    ? getSubjectMastery(subject.id, subject.questionCount)
    : 0;

  const cardBody = (
    <SpecularCard
      as="article"
      className={`group relative overflow-hidden anodized-grain flex h-full flex-col justify-between gap-5 rounded-[20px] p-6 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isLive
          ? "hover:border-[var(--border-strong)] active:scale-[0.992] cursor-pointer"
          : "opacity-60"
      }`}
    >
      <div className="relative z-10 flex-1">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <span
            dir="ltr"
            className="font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
          >
            {subject.code}
          </span>
          <span
            className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
              isLive
                ? "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
            }`}
          >
            {verification}
          </span>
        </div>

        <div className="relative text-start min-h-[68px]">
          <h3
            className={`relative z-10 pe-24 text-[18px] font-semibold text-[var(--text-primary)] mb-1 leading-[1.25] ${
              isNativeAr ? "tracking-normal" : "ltr:tracking-[-0.02em] rtl:tracking-normal"
            }`}
          >
            <bdi dir={contentDir} lang={subject.lang}>
              {nativeTitle}
            </bdi>
          </h3>
          <p className="relative z-10 pe-28 text-[13px] leading-[1.6] text-[var(--text-secondary)] max-w-[68ch]">
            <bdi dir={contentDir} lang={subject.lang}>
              {nativeDescription}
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
            {isLive ? (
              <>
                <span dir="ltr" className="font-mono text-[var(--text-primary)] font-medium">
                  {subject.questionCount}
                </span>{" "}
                {copy.curriculum.questionsUnit}
                {" · "}
                <span dir="ltr" className="font-mono text-[var(--text-primary)] font-medium">
                  {subject.lectureCount}
                </span>{" "}
                {copy.curriculum.lecturesUnit}
              </>
            ) : (
              copy.curriculum.comingSoon
            )}
          </span>
          <span
            dir="ltr"
            className="font-mono font-medium text-[var(--text-primary)]"
          >
            {isLive ? `${masteryPercent}%` : "—"}
          </span>
        </div>
        <div
          role="progressbar"
          aria-valuenow={isLive ? masteryPercent : 0}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${nativeTitle} ${copy.curriculum.masteryLabel}`}
          className="w-full h-1.5 rounded-full recessed-well border-0 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-[var(--text-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${isLive ? masteryPercent : 0}%` }}
          />
        </div>
      </div>
    </SpecularCard>
  );

  if (!isLive) {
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
