"use client";

import React, { useMemo } from "react";
import { ArrowRight, Calendar, Zap } from "lucide-react";
import type { Question, Subject } from "@/types/curriculum";
import { getDaysUntilExam, getSubjectExamDate } from "@/content/registry";
import { buildSmartSession, type SmartSessionBreakdown } from "@/lib/mastery";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import type { UiCopy } from "@/lib/i18n";

export function formatSmartBreakdown(
  breakdown: SmartSessionBreakdown,
  copy: UiCopy
): string {
  const parts: string[] = [];
  if (breakdown.mistakes > 0) {
    parts.push(copy.smartSession.mistakesUnit(breakdown.mistakes));
  }
  if (breakdown.difficult > 0) {
    parts.push(copy.smartSession.difficultUnit(breakdown.difficult));
  }
  if (breakdown.unseenDoctor > 0) {
    parts.push(copy.smartSession.unseenUnit(breakdown.unseenDoctor));
  }
  if (breakdown.weakestLecture > 0) {
    parts.push(copy.smartSession.reviewUnit(breakdown.weakestLecture));
  }
  return parts.join(" · ");
}

interface SmartSessionBannerProps {
  subject: Subject;
  questions: Question[];
  onStart: () => void;
  compact?: boolean;
}

export function SmartSessionBanner({
  subject,
  questions,
  onStart,
  compact = false,
}: SmartSessionBannerProps) {
  const { copy, uiLang, selectedTrack, now, getSubjectMasteryState } =
    useRaim();
  const masteryState = getSubjectMasteryState(subject.id);

  const plan = useMemo(
    () => buildSmartSession(subject.id, questions, masteryState, 12),
    [subject.id, questions, masteryState]
  );

  const daysToExam = useMemo(() => {
    if (!now) return null;
    return getDaysUntilExam(getSubjectExamDate(subject, selectedTrack), now);
  }, [subject, selectedTrack, now]);

  if (plan.breakdown.total === 0) return null;

  const caption = formatSmartBreakdown(plan.breakdown, copy);

  return (
    <SpecularCard
      as="section"
      className={`rounded-[20px] anodized-grain relative overflow-hidden ${
        compact ? "px-5 py-4" : "p-5 sm:px-6 sm:py-5"
      }`}
    >
      <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] recessed-well text-[var(--accent)]">
            <Zap className="h-4.5 w-4.5" strokeWidth={1.6} />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.015em] rtl:tracking-normal">
                {copy.smartSession.title}
              </h3>

              <span
                className={`rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums ${
                  uiLang === "ar" ? "tracking-normal" : "font-mono"
                }`}
              >
                {copy.smartSession.durationBadge}
              </span>

              {daysToExam !== null && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--status-warning)] tabular-nums">
                  <Calendar className="h-3 w-3" strokeWidth={1.6} />
                  <span>
                    {daysToExam === 0
                      ? copy.smartSession.examToday
                      : copy.smartSession.daysToExam(daysToExam)}
                  </span>
                </span>
              )}
            </div>

            <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)] tabular-nums">
              {caption}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            sound.thock();
            onStart();
          }}
          className="inline-flex h-9 shrink-0 self-start sm:self-center items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4.5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
        >
          <span>{copy.smartSession.startBtn}</span>
          <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" strokeWidth={1.6} />
        </button>
      </div>
    </SpecularCard>
  );
}
