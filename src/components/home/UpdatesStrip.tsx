"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Clock, Layers } from "lucide-react";
import { DROPPING_NEXT, LATEST_DROPS } from "@/content/registry";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";

export function UpdatesStrip() {
  const { uiLang, copy, recordVisit } = useRaim();

  return (
    <SpecularCard
      as="section"
      aria-label={copy.updates.latestDrops}
      className="rounded-2xl overflow-hidden"
    >
      <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[var(--border-hairline)]">
        {/* Latest Drops */}
        <div className="md:col-span-7 p-6 sm:p-7">
          <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-tertiary)]">
            <Layers className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{copy.updates.latestDrops}</span>
          </div>

          <ul className="mt-4 divide-y divide-[var(--border-hairline)]">
            {LATEST_DROPS.map((item) => {
              const title = uiLang === "ar" ? item.titleAr : item.title;
              const detail = uiLang === "ar" ? item.detailAr : item.detail;
              const dateLabel = uiLang === "ar" ? item.dateAr : item.date;
              const href = item.subjectId
                ? item.tab && item.tab !== "overview"
                  ? `/subjects/${item.subjectId}?tab=${item.tab}`
                  : `/subjects/${item.subjectId}`
                : null;

              const inner = (
                <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0 group">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="shrink-0 whitespace-nowrap font-mono text-[11px] font-medium text-[var(--text-tertiary)] tabular-nums"
                      >
                        {item.courseCode}
                      </span>
                      {item.isNew && (
                        <span
                          className={`inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)] ${
                            uiLang === "ar"
                              ? "tracking-normal"
                              : "font-mono tracking-[0.04em]"
                          }`}
                        >
                          {copy.updates.newBadge}
                        </span>
                      )}
                      <span className="text-[13.5px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
                        {title}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] text-[var(--text-secondary)] leading-relaxed">
                      {detail}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 pt-0.5 text-[12px] text-[var(--text-tertiary)] tabular-nums">
                    <span className="whitespace-nowrap">{dateLabel}</span>
                    {href && (
                      <ArrowRight
                        className="h-3.5 w-3.5 rtl:rotate-180 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                        strokeWidth={1.6}
                      />
                    )}
                  </div>
                </div>
              );

              return (
                <li key={item.id}>
                  {href && item.subjectId ? (
                    <Link
                      href={href}
                      onClick={() => recordVisit(item.subjectId!, item.tab)}
                      className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-lg"
                    >
                      {inner}
                    </Link>
                  ) : (
                    inner
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* Dropping Next */}
        <div className="md:col-span-5 p-6 sm:p-7 bg-[var(--surface-subtle)]/40 dark:bg-white/[0.015] flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--text-tertiary)]">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.updates.droppingNext}</span>
            </div>

            <ul className="mt-4 divide-y divide-[var(--border-hairline)]">
              {DROPPING_NEXT.map((item) => {
                const title = uiLang === "ar" ? item.titleAr : item.title;
                const detail = uiLang === "ar" ? item.detailAr : item.detail;
                const statusDate = uiLang === "ar" ? item.dateAr : item.date;

                return (
                  <li
                    key={item.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span
                          dir="ltr"
                          className="shrink-0 whitespace-nowrap font-mono text-[11px] font-medium text-[var(--text-tertiary)] tabular-nums"
                        >
                          {item.courseCode}
                        </span>
                        <span className="text-[13.5px] font-medium text-[var(--text-primary)]">
                          {title}
                        </span>
                      </div>
                      <p className="mt-1 text-[13px] text-[var(--text-secondary)] leading-relaxed">
                        {detail}
                      </p>
                    </div>
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-tertiary)] tabular-nums">
                      {statusDate}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="text-[12px] leading-[1.6] text-[var(--text-tertiary)] pt-3 border-t border-[var(--border-hairline)]">
            {copy.updates.stripFootnote}
          </p>
        </div>
      </div>
    </SpecularCard>
  );
}
