"use client";

import React from "react";
import { ArrowRight } from "lucide-react";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";

export function FounderColophon() {
  const { copy, uiLang, openAboutModal } = useRaim();

  return (
    <section aria-label={copy.colophon.eyebrow}>
      <SpecularCard className="rounded-[24px] p-8 sm:p-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-5 max-w-[660px]">
            <div
              dir="ltr"
              lang="en"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-subtle)] font-mono text-[14px] font-semibold tracking-[0.06em] text-[var(--text-primary)]"
            >
              IA
            </div>
            <div className="min-w-0">
              <p
                className={`text-[11px] font-medium text-[var(--text-tertiary)] mb-2 ${
                  uiLang === "ar"
                    ? "tracking-normal"
                    : "font-mono text-[10.5px] uppercase tracking-[0.18em]"
                }`}
              >
                {copy.colophon.eyebrow}
              </p>
              <p className="text-[16px] sm:text-[18px] font-medium leading-[1.55] text-[var(--text-primary)]">
                {copy.colophon.statement}
              </p>
              <p className="mt-1.5 text-[12.5px] text-[var(--text-secondary)]">
                {copy.colophon.universityLine}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={openAboutModal}
            className="inline-flex h-10 shrink-0 self-start md:self-center items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] px-5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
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
