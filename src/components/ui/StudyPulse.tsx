"use client";

import React, { useMemo, useState } from "react";
import { computeStudyDayStreak, getLocalDateKey } from "@/lib/mastery";
import { useRaim } from "@/lib/providers";

interface StudyPulseProps {
  compact?: boolean;
  className?: string;
}

interface PulseDay {
  key: string;
  label: string;
  count: number;
  isToday: boolean;
}

export function StudyPulse({ compact = false, className = "" }: StudyPulseProps) {
  const { dailyActivity, uiLang, copy } = useRaim();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const days = useMemo<PulseDay[]>(() => {
    const now = new Date();
    const list: PulseDay[] = [];
    const locale = uiLang === "ar" ? "ar-EG" : "en-US";
    const formatter = new Intl.DateTimeFormat(locale, {
      month: "short",
      day: "numeric",
    });

    for (let offset = 13; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
      const key = getLocalDateKey(d);
      list.push({
        key,
        label: formatter.format(d),
        count: dailyActivity[key] ?? 0,
        isToday: offset === 0,
      });
    }
    return list;
  }, [dailyActivity, uiLang]);

  const dayStreak = useMemo(
    () => computeStudyDayStreak(dailyActivity),
    [dailyActivity]
  );

  const todayCount = days[days.length - 1]?.count ?? 0;

  const cellClasses = (count: number, isToday: boolean) => {
    const ring = isToday
      ? "ring-1 ring-[var(--border-strong)] ring-offset-1 ring-offset-[var(--well-bg)]"
      : "";
    if (count >= 5) {
      return `bg-[#059669] dark:bg-[#34D399] shadow-[inset_0_1px_0_rgba(255,255,255,0.35)] ${ring}`;
    }
    if (count >= 1) {
      return `bg-[rgba(52,211,153,0.28)] border border-[rgba(52,211,153,0.38)] ${ring}`;
    }
    return `bg-[var(--surface-subtle)] border border-[var(--border-hairline)] ${ring}`;
  };

  return (
    <div
      className={`inline-flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[16px] surface-card px-4 py-3 ${
        compact ? "w-full max-w-[760px]" : "w-full"
      } ${className}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
        <span className="font-medium text-[var(--text-primary)]">
          {copy.pulse.title}
        </span>
        <span aria-hidden="true" className="text-[var(--text-tertiary)]">
          ·
        </span>
        <span className="text-[var(--text-secondary)] tabular-nums">
          {copy.pulse.streakLabel(dayStreak)}
        </span>
        <span aria-hidden="true" className="text-[var(--text-tertiary)]">
          ·
        </span>
        <span className="text-[var(--text-secondary)] tabular-nums">
          {copy.pulse.todayCount(todayCount)}
        </span>
      </div>

      {/* 14-Day Recessed Well Micro-Squares */}
      <div className="flex items-center gap-2.5 self-start sm:self-center">
        <div
          dir="ltr"
          role="list"
          aria-label={copy.pulse.title}
          className="inline-flex items-center gap-1 rounded-[10px] recessed-well p-1.5"
        >
          {days.map((day) => {
            const isHovered = hoveredKey === day.key;
            const tooltipText = copy.pulse.tooltip(day.label, day.count);
            return (
              <div key={day.key} role="listitem" className="relative">
                <button
                  type="button"
                  aria-label={tooltipText}
                  onMouseEnter={() => setHoveredKey(day.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  onFocus={() => setHoveredKey(day.key)}
                  onBlur={() => setHoveredKey(null)}
                  className={`block h-3.5 w-3.5 rounded-[4px] transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-115 focus-visible:outline-none focus-visible:scale-115 cursor-pointer ${cellClasses(
                    day.count,
                    day.isToday
                  )}`}
                />
                {isHovered && (
                  <div
                    role="tooltip"
                    dir={uiLang === "ar" ? "rtl" : "ltr"}
                    className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 -translate-x-1/2 whitespace-nowrap rounded-[8px] surface-card px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] shadow-lg shadow-black/20 tabular-nums"
                  >
                    {tooltipText}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <span
          dir="ltr"
          className="hidden md:inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-tertiary)] tabular-nums"
        >
          <span>{copy.pulse.less}</span>
          <span className="h-2 w-2 rounded-[2px] bg-[var(--surface-subtle)] border border-[var(--border-hairline)]" />
          <span className="h-2 w-2 rounded-[2px] bg-[rgba(52,211,153,0.28)]" />
          <span className="h-2 w-2 rounded-[2px] bg-[#059669] dark:bg-[#34D399]" />
          <span>{copy.pulse.more}</span>
        </span>
      </div>
    </div>
  );
}
