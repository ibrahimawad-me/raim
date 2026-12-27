"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";

export function FounderColophon() {
  const { copy, uiLang, openAboutModal } = useRaim();

  return (
    <section aria-label={copy.colophon.eyebrow}>
      <SpecularCard className="rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-4 sm:gap-5 max-w-2xl">
            <div
              dir="ltr"
              lang="en"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] font-mono text-[13px] font-semibold tracking-[0.06em] text-[var(--text-primary)]"
            >
              IA
            </div>
            <div className="min-w-0">
              <p
                className={`text-[11.5px] font-medium text-[var(--text-tertiary)] ${
                  uiLang === "ar"
                    ? "tracking-normal"
                    : "font-mono uppercase tracking-[0.14em]"
                }`}
              >
                {copy.colophon.eyebrow}
              </p>
              <p className="mt-2 text-[15px] sm:text-[16px] font-medium leading-[1.6] text-[var(--text-primary)] max-w-[68ch]">
                {copy.colophon.statement}
              </p>
              <p className="mt-1.5 text-[13px] text-[var(--text-secondary)]">
                {copy.colophon.universityLine}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAboutModal}
            className="inline-flex h-10 shrink-0 self-start md:self-center items-center gap-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
          >
            <span>{copy.colophon.aboutButton}</span>
            <ArrowRight
              className="h-3.5 w-3.5 rtl:rotate-180"
              strokeWidth={1.6}
            />
          </button>
        </div>
      </SpecularCard>
    </section>
  );
}
