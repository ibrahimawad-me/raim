"use client";

import React, { useEffect, useState } from "react";
import type { ContentLanguage, Question } from "@/types/curriculum";
import { resolveQuestionExplanation } from "@/lib/i18n";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { RichText } from "@/components/workspace/RichText";

interface QuestionExplanationProps {
  question: Pick<
    Question,
    "explanation" | "explanationAr" | "explanationEn" | "traceTable"
  >;
  fallbackDir: "ltr" | "rtl";
  fallbackLang: ContentLanguage;
  showLabel?: boolean;
  className?: string;
  constrainWidth?: boolean;
}

/**
 * Renders bilingual question explanations synced to the global persistent
 * `explanationLang` (default Masri `"ar"`), with a subtle per-card inline
 * `Show EN` / `مصري` override toggle whenever both languages exist, and an
 * optional compact variable `traceTable` underneath.
 */
export function QuestionExplanation({
  question,
  fallbackDir,
  fallbackLang,
  showLabel = false,
  className = "text-[13.5px] leading-[1.7] text-[var(--text-secondary)]",
  constrainWidth = true,
}: QuestionExplanationProps) {
  const { uiLang, explanationLang, copy } = useRaim();
  const [localOverride, setLocalOverride] = useState<"ar" | "en" | null>(null);

  // Reset per-card override whenever the global explanation preference changes
  useEffect(() => {
    setLocalOverride(null);
  }, [explanationLang]);

  const activeLang = localOverride ?? explanationLang;
  const resolved = resolveQuestionExplanation(question, activeLang);
  if (!resolved.text && !question.traceTable) return null;

  const isAr = resolved.lang === "ar";
  const dir = isAr ? "rtl" : fallbackDir;
  const lang = isAr ? "ar" : fallbackLang;

  const handleToggleCardLang = () => {
    sound.tick();
    setLocalOverride(activeLang === "ar" ? "en" : "ar");
  };

  return (
    <div className="w-full space-y-2.5">
      {resolved.hasBoth && (
        <div className="flex items-center justify-end gap-1 no-print">
          <button
            type="button"
            onClick={handleToggleCardLang}
            dir={activeLang === "ar" ? "ltr" : "rtl"}
            aria-label={copy.workspace.banks.browser.explanationLabel}
            className="inline-flex h-6 items-center gap-1 rounded-full border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            {activeLang === "ar"
              ? "Show EN"
              : copy.workspace.banks.browser.explanationMasriLabel}
          </button>
        </div>
      )}

      {resolved.text && (
        <p
          dir={dir}
          lang={lang}
          className={`w-full ${className} ${
            isAr
              ? "text-right tracking-normal"
              : constrainWidth
                ? "text-start max-w-[68ch]"
                : "text-start"
          }`}
        >
          {showLabel && (
            <span
              dir={uiLang === "ar" ? "rtl" : "ltr"}
              className="font-semibold text-[var(--text-primary)] me-1.5"
            >
              {copy.workspace.banks.browser.explanationLabel}:
            </span>
          )}
          <RichText text={resolved.text} />
        </p>
      )}

      {question.traceTable && question.traceTable.rows.length > 0 && (
        <div
          dir="ltr"
          lang="en"
          translate="no"
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 overflow-hidden"
        >
          <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-3 py-1.5 flex items-center justify-between">
            <span
              dir={uiLang === "ar" ? "rtl" : "ltr"}
              className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]"
            >
              {copy.workspace.banks.browser.traceTableLabel}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left font-mono text-[11.5px] tabular-nums">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/35 text-[var(--text-secondary)]">
                  {question.traceTable.headers.map((header, idx) => (
                    <th
                      key={idx}
                      className="px-3 py-1.5 font-semibold whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {question.traceTable.rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className="border-b last:border-b-0 border-[var(--border-hairline)]/60 text-[var(--text-primary)]"
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="px-3 py-1.5 whitespace-nowrap text-[var(--text-secondary)] first:text-[var(--text-primary)]"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
