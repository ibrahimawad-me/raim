"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, FileText } from "lucide-react";
import type { Lecture, WrittenProblem } from "@/types/curriculum";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { QuestionFigure } from "@/components/ui/QuestionFigure";
import { RichText } from "@/components/workspace/RichText";

interface WrittenProblemCardProps {
  problem: WrittenProblem;
  lecture?: Lecture;
}

function WrittenProblemCard({ problem, lecture }: WrittenProblemCardProps) {
  const { uiLang, explanationLang, copy } = useRaim();
  const isArUi = uiLang === "ar";
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [localLang, setLocalLang] = useState<"ar" | "en">(explanationLang);

  useEffect(() => {
    setLocalLang(explanationLang);
  }, [explanationLang]);

  const activeSteps =
    localLang === "ar" && problem.solutionStepsAr.length > 0
      ? problem.solutionStepsAr
      : problem.solutionStepsEn;
  const activeFinal =
    localLang === "ar" && problem.finalAnswerAr
      ? problem.finalAnswerAr
      : problem.finalAnswer;

  const displayTitle =
    isArUi && problem.titleAr ? problem.titleAr : problem.title;
  const displayPrompt =
    localLang === "ar" && problem.promptAr ? problem.promptAr : problem.prompt;
  const promptDir = localLang === "ar" && problem.promptAr ? "rtl" : "ltr";

  return (
    <SpecularCard
      as="article"
      className="rounded-2xl p-5 sm:p-6 space-y-4 anodized-grain"
    >
      {/* Header */}
      <div className="space-y-1.5 min-w-0">
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span
            dir="ltr"
            className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono font-semibold text-[var(--text-primary)] tabular-nums"
          >
            {uiLang === "ar"
              ? `مسألة ${String(problem.number).padStart(2, "0")}`
              : `Problem ${String(problem.number).padStart(2, "0")}`}
          </span>

          <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
            {isArUi && problem.sourceRefAr
              ? problem.sourceRefAr
              : problem.sourceRef}
          </span>

          <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-0.5 font-medium text-[var(--text-tertiary)]">
            {copy.workspace.banks.badges[problem.sourceBadge]}
          </span>

          {lecture && (
            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[var(--text-tertiary)] truncate max-w-[220px]">
              {copy.workspace.banks.builder.lecturePrefix} {lecture.number}
            </span>
          )}
        </div>

        <h4 className="text-[16px] sm:text-[17px] font-semibold text-[var(--text-primary)] leading-snug pt-0.5">
          <bdi dir={isArUi && problem.titleAr ? "rtl" : "ltr"}>
            {displayTitle}
          </bdi>
        </h4>
      </div>

      {/* Prompt */}
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 p-4 space-y-3">
        <p
          dir={promptDir}
          lang={promptDir === "rtl" ? "ar" : "en"}
          className="text-[13.5px] leading-[1.72] text-[var(--text-primary)]"
        >
          <RichText text={displayPrompt} />
        </p>

        {problem.imageUrl && (
          <QuestionFigure
            imageUrl={problem.imageUrl}
            imageAlt={problem.imageAlt ?? problem.title}
          />
        )}
      </div>

      {/* Collapsible Step-by-Step Solution */}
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
            <FileText
              className="h-4 w-4 text-[var(--text-secondary)]"
              strokeWidth={1.6}
            />
            <span>
              {solutionOpen
                ? isArUi
                  ? "إخفاء الحل التفصيلي"
                  : "Hide Step-by-Step Solution"
                : isArUi
                  ? "عرض الحل التفصيلي خطوة بخطوة"
                  : "Show Step-by-Step Solution"}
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
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11.5px] font-semibold text-[var(--text-secondary)]">
                {isArUi ? "خطوات الحل" : "Solution Walkthrough"}
              </span>

              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  setLocalLang((prev) => (prev === "ar" ? "en" : "ar"));
                }}
                className="inline-flex h-6 items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {localLang === "ar" ? "Show EN" : "مصري"}
              </button>
            </div>

            <ol
              dir={localLang === "ar" ? "rtl" : "ltr"}
              lang={localLang}
              className="space-y-2 text-[13.5px] leading-[1.75] text-[var(--text-secondary)] list-decimal ps-5"
            >
              {activeSteps.map((step, idx) => (
                <li key={idx}>
                  <RichText text={step} />
                </li>
              ))}
            </ol>

            {activeFinal && (
              <div
                dir={localLang === "ar" ? "rtl" : "ltr"}
                lang={localLang}
                className="rounded-xl border border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] px-3.5 py-2.5 flex items-start gap-2 text-[13px] leading-[1.65] text-[var(--text-primary)]"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-correct)]"
                  strokeWidth={1.8}
                />
                <span>
                  <RichText text={activeFinal} />
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </SpecularCard>
  );
}

interface WrittenProblemsSectionProps {
  problems: WrittenProblem[];
  lectures: Lecture[];
}

export function WrittenProblemsSection({
  problems,
  lectures,
}: WrittenProblemsSectionProps) {
  const { uiLang, copy } = useRaim();
  const [selectedLectureId, setSelectedLectureId] = useState<string>("all");

  const lectureMap = useMemo(() => {
    const map = new Map<string, Lecture>();
    for (const lec of lectures) map.set(lec.id, lec);
    return map;
  }, [lectures]);

  const presentLectureIds = useMemo(
    () => Array.from(new Set(problems.map((p) => p.lectureId))),
    [problems]
  );

  const visibleProblems =
    selectedLectureId === "all"
      ? problems
      : problems.filter((p) => p.lectureId === selectedLectureId);

  if (problems.length === 0) return null;

  const pillClass = (active: boolean) =>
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
            {uiLang === "ar"
              ? "مسائل الحل المقالي والرسم الموثّقة"
              : "Verified Written & Sketching Problems"}
          </h3>
          <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">
            {uiLang === "ar"
              ? "مسائل الشيتات والبنوك التي تتطلب خطوات حل ورسم كامل (مع حل تفصيلي بالمصري والإنجليزي)."
              : "Open-ended bank and sheet problems solved step-by-step in Masri & English."}
          </p>
        </div>

        {presentLectureIds.length > 1 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                sound.tick();
                setSelectedLectureId("all");
              }}
              className={pillClass(selectedLectureId === "all")}
            >
              {uiLang === "ar"
                ? `الكل (${problems.length})`
                : `All (${problems.length})`}
            </button>
            {presentLectureIds.map((lecId) => {
              const lec = lectureMap.get(lecId);
              return (
                <button
                  key={lecId}
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setSelectedLectureId(lecId);
                  }}
                  className={pillClass(selectedLectureId === lecId)}
                >
                  {lec
                    ? `${copy.workspace.banks.builder.lecturePrefix} ${lec.number}`
                    : lecId}
                </button>
              );
            })}
          </div>
        ) : (
          <span
            dir="ltr"
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
          >
            {problems.length}{" "}
            {problems.length === 1 ? "Written Problem" : "Written Problems"}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {visibleProblems.map((problem) => (
          <WrittenProblemCard
            key={problem.id}
            problem={problem}
            lecture={lectureMap.get(problem.lectureId)}
          />
        ))}
      </div>
    </section>
  );
}
