"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Terminal,
} from "lucide-react";
import {
  CSE014_CODING_ESSAYS,
  type CodingEssayItem,
} from "@/data/cse014-essays";
import { setCompilerHandoff } from "@/lib/compiler";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { HighlightedCode } from "@/components/ui/CodeEditor";
import { RichText } from "@/components/workspace/RichText";

function EssayCard({ essay }: { essay: CodingEssayItem }) {
  const router = useRouter();
  const { uiLang, copy } = useRaim();
  const isArUi = uiLang === "ar";
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [walkthroughLang, setWalkthroughLang] = useState<"ar" | "en">("ar");

  const handleSolveInCompiler = () => {
    sound.thock();
    setCompilerHandoff({
      language: "csharp",
      code: essay.starterCode,
      sourceTitle: `CSE014 · Essay ${essay.number}`,
      filename: `Essay${essay.number}.cs`,
    });
    router.push("/compiler");
  };

  const walkthroughSteps =
    walkthroughLang === "ar" ? essay.walkthroughAr : essay.walkthroughEn;

  return (
    <SpecularCard
      as="article"
      className="rounded-2xl p-5 sm:p-6 space-y-4 anodized-grain"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              dir="ltr"
              className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono font-semibold text-[var(--text-primary)] tabular-nums"
            >
              Essay {String(essay.number).padStart(2, "0")}
            </span>
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
              {isArUi ? essay.sourceRefAr : essay.sourceRef}
            </span>
            <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-medium text-[var(--text-tertiary)]">
              {copy.workspace.banks.browser.essayNoLinqTag}
            </span>
          </div>

          <h4 className="text-[16px] sm:text-[17px] font-semibold text-[var(--text-primary)] leading-snug pt-0.5">
            <bdi dir={isArUi ? "rtl" : "ltr"} lang={isArUi ? "ar" : "en"}>
              {isArUi ? essay.titleAr : essay.title}
            </bdi>
          </h4>
          <p className="text-[12px] text-[var(--text-tertiary)]">
            {isArUi ? essay.topicAr : essay.topic}
          </p>
        </div>

        <button
          type="button"
          onClick={handleSolveInCompiler}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 text-[12.5px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
        >
          <Terminal className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
          <span>{copy.workspace.banks.browser.essaySolveInCompiler}</span>
          <ArrowRight
            className="h-3.5 w-3.5 shrink-0 rtl:rotate-180"
            strokeWidth={1.6}
          />
        </button>
      </div>

      {/* Prompt */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 p-4 space-y-1.5">
        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-tertiary)]">
          {copy.workspace.banks.browser.essayPromptLabel}
        </div>
        <p
          dir={isArUi ? "rtl" : "ltr"}
          lang={isArUi ? "ar" : "en"}
          className="text-[13.5px] leading-[1.7] text-[var(--text-primary)]"
        >
          <RichText text={isArUi ? essay.promptAr : essay.prompt} />
        </p>
      </div>

      {/* Expected Output (and optional Sample Input) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {essay.sampleInput && (
          <div className="rounded-xl code-slate p-3.5 space-y-1">
            <div className="text-[11px] font-medium text-[var(--text-tertiary)]">
              {copy.workspace.practical.sampleInput}
            </div>
            <pre
              dir="ltr"
              translate="no"
              className="font-mono text-[12.5px] leading-[1.55] text-[var(--text-primary)] text-left whitespace-pre-wrap"
            >
              {essay.sampleInput}
            </pre>
          </div>
        )}

        <div
          className={`rounded-xl code-slate p-3.5 space-y-1 ${
            essay.sampleInput ? "" : "sm:col-span-2"
          }`}
        >
          <div className="text-[11px] font-medium text-[var(--text-tertiary)]">
            {copy.workspace.banks.browser.essayExpectedOutputLabel}
          </div>
          <pre
            dir="ltr"
            translate="no"
            className="font-mono text-[12.5px] leading-[1.55] text-[var(--status-correct)] text-left whitespace-pre-wrap"
          >
            {essay.expectedOutput}
          </pre>
        </div>
      </div>

      {/* Collapsible Verified Solution & Bilingual Walkthrough */}
      <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
        <button
          type="button"
          onClick={() => {
            sound.tick();
            setSolutionOpen((prev) => !prev);
          }}
          aria-expanded={solutionOpen}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 bg-[var(--surface-subtle)]/45 hover:bg-[var(--surface-subtle)]/80 text-[13px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <span className="inline-flex items-center gap-2">
            <Code2 className="h-4 w-4 text-[var(--text-secondary)]" strokeWidth={1.6} />
            <span>
              {solutionOpen
                ? copy.workspace.banks.browser.essayHideSolution
                : copy.workspace.banks.browser.essayShowSolution}
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-[var(--text-secondary)] transition-transform duration-200 ${
              solutionOpen ? "rotate-180" : ""
            }`}
            strokeWidth={1.6}
          />
        </button>

        {solutionOpen && (
          <div className="border-t border-[var(--border-hairline)] p-4 space-y-4">
            <div
              dir="ltr"
              lang="en"
              translate="no"
              className="rounded-xl code-slate overflow-hidden"
            >
              <pre
                translate="no"
                className="overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.65] text-[var(--text-primary)] text-left"
              >
                <HighlightedCode code={essay.solutionCode} />
              </pre>
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                  {copy.workspace.banks.browser.essayWalkthroughLabel}
                </span>

                <div
                  dir="ltr"
                  role="group"
                  className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-0.5 text-[10.5px] font-medium"
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.tick();
                      setWalkthroughLang("ar");
                    }}
                    className={`rounded-md px-2 py-0.5 transition-colors cursor-pointer ${
                      walkthroughLang === "ar"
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
                      setWalkthroughLang("en");
                    }}
                    className={`rounded-md px-2 py-0.5 transition-colors cursor-pointer ${
                      walkthroughLang === "en"
                        ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)]"
                        : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {copy.workspace.banks.browser.explanationEnLabel}
                  </button>
                </div>
              </div>

              <ol
                dir={walkthroughLang === "ar" ? "rtl" : "ltr"}
                lang={walkthroughLang}
                className="space-y-1.5 text-[13px] leading-[1.7] text-[var(--text-secondary)] list-decimal ps-5"
              >
                {walkthroughSteps.map((step, idx) => (
                  <li key={idx}>
                    <RichText text={step} />
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </div>
    </SpecularCard>
  );
}

export function CodingEssayCards() {
  const { uiLang, copy } = useRaim();
  const [sourceFilter, setSourceFilter] = useState<"all" | "doctor" | "labs">(
    "all"
  );

  const doctorCount = CSE014_CODING_ESSAYS.filter(
    (e) => e.sourceTag === "doctor"
  ).length;
  const labsCount = CSE014_CODING_ESSAYS.length - doctorCount;

  const visibleEssays =
    sourceFilter === "all"
      ? CSE014_CODING_ESSAYS
      : sourceFilter === "doctor"
        ? CSE014_CODING_ESSAYS.filter((e) => e.sourceTag === "doctor")
        : CSE014_CODING_ESSAYS.filter((e) => e.sourceTag !== "doctor");

  const filterPillClass = (active: boolean) =>
    `h-8 rounded-full border px-3 text-[12px] font-medium tabular-nums transition-colors active:scale-[0.985] cursor-pointer ${
      active
        ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent-fg,var(--accent))]"
        : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
    }`;

  return (
    <section className="space-y-3.5 pt-2">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-[15.5px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
            {copy.workspace.banks.browser.essaysHeading}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
            {copy.workspace.banks.browser.essaysSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              sound.tick();
              setSourceFilter("all");
            }}
            className={filterPillClass(sourceFilter === "all")}
          >
            {uiLang === "ar"
              ? `الكل (${CSE014_CODING_ESSAYS.length})`
              : `All (${CSE014_CODING_ESSAYS.length})`}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.tick();
              setSourceFilter("doctor");
            }}
            className={filterPillClass(sourceFilter === "doctor")}
          >
            {uiLang === "ar"
              ? `مسائل الدكتور (${doctorCount})`
              : `Doctor's Bank (${doctorCount})`}
          </button>
          <button
            type="button"
            onClick={() => {
              sound.tick();
              setSourceFilter("labs");
            }}
            className={filterPillClass(sourceFilter === "labs")}
          >
            {uiLang === "ar"
              ? `المعامل 5–10 والكتاب (${labsCount})`
              : `Labs 5–10 & Book (${labsCount})`}
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {visibleEssays.map((essay) => (
          <EssayCard key={essay.id} essay={essay} />
        ))}
      </div>
    </section>
  );
}
