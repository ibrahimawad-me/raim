"use client";

import React from "react";
import { ArrowRight, Linkedin, Mail, MessageCircle } from "lucide-react";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { useRaim } from "@/lib/providers";

export function FounderColophon() {
  const { copy, uiLang, openAboutModal } = useRaim();

  return (
    <section aria-label={copy.colophon.eyebrow}>
      <SpecularCard className="relative overflow-hidden anodized-grain rounded-[24px] p-8 sm:p-10">
        <div className="flex flex-col gap-7 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-5 max-w-[660px]">
            <div
              dir="ltr"
              lang="en"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] recessed-well font-mono text-[14px] font-semibold tracking-[0.06em] text-[var(--text-primary)]"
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

          <div className="flex flex-col items-start md:items-end gap-3 shrink-0">
            <button
              type="button"
              onClick={openAboutModal}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] px-5 text-[13px] font-medium text-[var(--text-primary)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
            >
              <span>{copy.colophon.aboutButton}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </button>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--text-secondary)]">
              <a
                href="https://www.linkedin.com/in/ibrahim-awad-cs"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors duration-200"
              >
                <Linkedin className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.about.linkedinLabel}</span>
              </a>
              <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                ·
              </span>
              <a
                href="mailto:ibrahimawad.me@gmail.com"
                className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors duration-200"
              >
                <Mail className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.about.emailLabel}</span>
              </a>
              <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                ·
              </span>
              <a
                href="https://wa.me/201092756590"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] transition-colors duration-200"
              >
                <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.about.whatsappLabel}</span>
              </a>
            </div>
          </div>
        </div>
      </SpecularCard>
    </section>
  );
}
