"use client";

import React, { useState } from "react";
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
 * Renders bilingual question explanations with Masri (`explanationAr`) as default
 * when available, safe fallback when only one language exists, a subtle inline
 * `مصري | EN` toggle whenever both exist, and an optional compact variable
 * `traceTable` underneath.
 */
export function QuestionExplanation({
  question,
  fallbackDir,
  fallbackLang,
  showLabel = false,
  className = "text-[13.5px] leading-[1.7] text-[var(--text-secondary)]",
  constrainWidth = true,
}: QuestionExplanationProps) {
  const { uiLang, copy } = useRaim();
  const [preferredLang, setPreferredLang] = useState<"ar" | "en">("ar");

  const resolved = resolveQuestionExplanation(question, preferredLang);
  if (!resolved.text && !question.traceTable) return null;

  const isAr = resolved.lang === "ar";
  const dir = isAr ? "rtl" : fallbackDir;
  const lang = isAr ? "ar" : fallbackLang;

  return (
    <div className="w-full space-y-2.5">
      {resolved.hasBoth && (
        <div className="flex items-center justify-end gap-1 no-print">
          <div
            dir="ltr"
            role="group"
            aria-label={copy.workspace.banks.browser.explanationLabel}
            className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-0.5 text-[10.5px] font-medium"
          >
            <button
              type="button"
              onClick={() => {
                sound.tick();
                setPreferredLang("ar");
              }}
              className={`rounded-md px-2 py-0.5 transition-colors cursor-pointer ${
                preferredLang === "ar"
                  ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)]"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {copy.workspace.banks.browser.explanationMasriLabel}
            </button>
            <button
              type="button"
              onClick={() => {
                sound.tick();
                setPreferredLang("en");
              }}
              className={`rounded-md px-2 py-0.5 transition-colors cursor-pointer ${
                preferredLang === "en"
                  ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)]"
                  : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {copy.workspace.banks.browser.explanationEnLabel}
            </button>
          </div>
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
