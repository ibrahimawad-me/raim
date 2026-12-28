"use client";

import React from "react";
import Link from "next/link";
import { DROPPING_NEXT, LATEST_DROPS } from "@/content/registry";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

export function UpdatesStrip() {
  const { uiLang, copy, recordVisit } = useRaim();

  return (
    <SpecularCard
      as="section"
      aria-label={copy.updates.latestDrops}
      className="relative overflow-hidden anodized-grain rounded-[20px] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-6"
    >
      {/* Latest Drops */}
      <div>
        <div
          className={`mb-3 text-[11px] font-medium text-[var(--text-tertiary)] ${
            uiLang === "ar"
              ? "tracking-normal"
              : "font-mono text-[10.5px] uppercase tracking-[0.16em]"
          }`}
        >
          {copy.updates.latestDrops}
        </div>

        <div className="space-y-2.5">
          {LATEST_DROPS.map((item) => {
            const title = uiLang === "ar" ? item.titleAr : item.title;
            const dateLabel = uiLang === "ar" ? item.dateAr : item.date;
            const href = item.subjectId
              ? item.tab && item.tab !== "overview"
                ? `/subjects/${item.subjectId}?tab=${item.tab}`
                : `/subjects/${item.subjectId}`
              : null;

            const rowContent = (
              <div className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--surface-subtle)]/70 hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] transition-colors duration-200 text-start">
                <div className="flex items-center gap-2.5 min-w-0">
                  {item.isNew && (
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium bg-[var(--accent-soft)] border border-[var(--accent-border)] text-[var(--accent)] ${
                        uiLang === "ar" ? "tracking-normal" : "font-mono"
                      }`}
                    >
                      {copy.updates.newBadge}
                    </span>
                  )}
                  <span
                    dir="ltr"
                    className="shrink-0 font-mono text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums"
                  >
                    {item.courseCode}
                  </span>
                  <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                    ·
                  </span>
                  <span className="text-[13px] font-medium text-[var(--text-primary)] truncate">
                    {title}
                  </span>
                </div>
                <span
                  className={`shrink-0 text-[11px] text-[var(--text-tertiary)] tabular-nums whitespace-nowrap ${
                    uiLang === "ar" ? "" : "font-mono"
                  }`}
                >
                  {dateLabel}
                </span>
              </div>
            );

            return href && item.subjectId ? (
              <Link
                key={item.id}
                href={href}
                onClick={() => {
                  sound.thock();
                  recordVisit(item.subjectId!, item.tab);
                }}
                className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
              >
                {rowContent}
              </Link>
            ) : (
              <div key={item.id}>{rowContent}</div>
            );
          })}
        </div>
      </div>

      {/* Dropping Next */}
      <div className="lg:ps-6 lg:border-s border-[var(--border-hairline)] flex flex-col justify-between">
        <div>
          <div
            className={`mb-3 text-[11px] font-medium text-[var(--text-tertiary)] ${
              uiLang === "ar"
                ? "tracking-normal"
                : "font-mono text-[10.5px] uppercase tracking-[0.16em]"
            }`}
          >
            {copy.updates.droppingNext}
          </div>

          <div className="space-y-2.5">
            {DROPPING_NEXT.map((item) => {
              const title = uiLang === "ar" ? item.titleAr : item.title;
              const statusDate = uiLang === "ar" ? item.dateAr : item.date;

              return (
                <div
                  key={item.id}
                  className="px-3.5 py-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/40 flex items-center justify-between gap-2"
                >
                  <span className="text-[13px] text-[var(--text-secondary)] truncate">
                    {title}
                  </span>
                  <span
                    className={`shrink-0 text-[10.5px] text-[var(--text-tertiary)] tabular-nums whitespace-nowrap ${
                      uiLang === "ar" ? "" : "font-mono"
                    }`}
                  >
                    {statusDate}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <p className="mt-4 text-[12px] leading-relaxed text-[var(--text-tertiary)]">
          {copy.updates.stripFootnote}
        </p>
      </div>
    </SpecularCard>
  );
}
