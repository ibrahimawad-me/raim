"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Flag,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";
import type { PracticalProblem, SubjectContentBundle } from "@/types/curriculum";
import {
  evaluatePracticalLive,
  type PracticalEvaluationResult,
} from "@/lib/compiler";
import { sound } from "@/lib/sound";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CodeEditor } from "@/components/ui/CodeEditor";
import { RichText } from "@/components/workspace/RichText";
import { useRaim } from "@/lib/providers";

type StatusFilter = "all" | "solved" | "unsolved";

interface PracticalTabProps {
  bundle: SubjectContentBundle;
}

export function PracticalTab({ bundle }: PracticalTabProps) {
  const { subject, practicalProblems = [] } = bundle;
  const searchParams = useSearchParams();
  const {
    uiLang,
    copy,
    getSubjectMasteryState,
    markPracticalSolved,
    openReportModal,
    showToast,
  } = useRaim();

  const [topicFilter, setTopicFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [activeProblem, setActiveProblem] = useState<PracticalProblem | null>(
    null
  );
  const [code, setCode] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [runningMode, setRunningMode] = useState<"sample" | "submit" | null>(
    null
  );
  const [evaluation, setEvaluation] =
    useState<PracticalEvaluationResult | null>(null);

  const paramProblemId = searchParams.get("problem");
  useEffect(() => {
    if (!paramProblemId) return;
    const match = practicalProblems.find((p) => p.id === paramProblemId);
    if (match) {
      setActiveProblem(match);
      setCode(match.starterCode);
      setShowHint(false);
      setEvaluation(null);
    }
  }, [paramProblemId, practicalProblems]);

  const masteryState = getSubjectMasteryState(subject.id);
  const solvedSet = useMemo(
    () => new Set(masteryState.solvedPracticalIds),
    [masteryState.solvedPracticalIds]
  );

  const topics = useMemo(
    () => Array.from(new Set(practicalProblems.map((p) => p.topic))),
    [practicalProblems]
  );

  const statusOptions = useMemo(
    () => [
      { value: "all" as const, label: copy.workspace.practical.statusAll },
      {
        value: "solved" as const,
        label: copy.workspace.practical.statusSolved,
      },
      {
        value: "unsolved" as const,
        label: copy.workspace.practical.statusUnsolved,
      },
    ],
    [copy]
  );

  const filteredProblems = useMemo(() => {
    return practicalProblems.filter((problem) => {
      if (topicFilter === "expected" && !problem.expected) return false;
      if (
        topicFilter !== "all" &&
        topicFilter !== "expected" &&
        problem.topic !== topicFilter
      ) {
        return false;
      }
      const isSolved = solvedSet.has(problem.id);
      if (statusFilter === "solved" && !isSolved) return false;
      if (statusFilter === "unsolved" && isSolved) return false;
      return true;
    });
  }, [practicalProblems, topicFilter, statusFilter, solvedSet]);

  const openProblem = (problem: PracticalProblem) => {
    sound.thock();
    setActiveProblem(problem);
    setCode(problem.starterCode);
    setShowHint(false);
    setEvaluation(null);
  };

  const handleCopy = async (text: string, key: string) => {
    sound.tick();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedKey(key);
    showToast(copy.workspace.practical.copied);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1600);
  };

  const handleEvaluate = async (mode: "sample" | "submit") => {
    if (!activeProblem || runningMode) return;
    sound.compileRun();
    setRunningMode(mode);
    try {
      const res = await evaluatePracticalLive(activeProblem, code, mode);
      setEvaluation(res);
      if (res.passed) {
        sound.compilePass();
        if (mode === "submit") {
          markPracticalSolved(subject.id, activeProblem.id, true);
          showToast(copy.workspace.practical.solvedToast);
        }
      } else {
        sound.wrong();
      }
    } finally {
      setRunningMode(null);
    }
  };

  const pillClass = (active: boolean) =>
    `h-8 rounded-full border px-3 text-[12px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer whitespace-nowrap ${
      active
        ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]"
        : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
    }`;

  // Split-Screen Problem Workspace
  if (activeProblem) {
    const isSolved = solvedSet.has(activeProblem.id);

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveProblem(null)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft
              className="h-4 w-4 rtl:rotate-180"
              strokeWidth={1.6}
            />
            <span>{copy.workspace.practical.allProblems}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              openReportModal(`${subject.code} · ${activeProblem.id}`)
            }
            className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{copy.workspace.learn.reportMistake}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          {/* Start Pane: Brief, I/O Contract, Sample I/O, Hint */}
          <SpecularCard as="section" className="rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {activeProblem.expected && (
                  <span className="rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                    {copy.workspace.practical.expectedBadge}
                  </span>
                )}
                <span
                  dir="ltr"
                  className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                >
                  {activeProblem.topic}
                </span>
              </div>

              <span
                className={`inline-flex items-center gap-1 text-[12px] font-medium ${
                  isSolved
                    ? "text-[var(--status-correct)]"
                    : "text-[var(--text-tertiary)]"
                }`}
              >
                {isSolved && (
                  <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                )}
                <span>
                  {isSolved
                    ? copy.workspace.practical.solvedBadge
                    : copy.workspace.practical.unsolvedBadge}
                </span>
              </span>
            </div>

            <div dir="ltr" lang="en" className="text-left space-y-2">
              <h2 className="text-[21px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                {activeProblem.title}
              </h2>
              <p className="text-[14px] leading-[1.7] text-[var(--text-secondary)] max-w-[68ch]">
                <RichText text={activeProblem.brief} />
              </p>
            </div>

            {/* I/O Contract */}
            <div className="rounded-xl bg-[var(--surface-subtle)]/70 p-4 space-y-1.5">
              <div className="text-[11.5px] font-semibold text-[var(--text-tertiary)]">
                {copy.workspace.practical.ioContract}
              </div>
              <pre
                dir="ltr"
                lang="en"
                translate="no"
                className="font-mono text-[12.5px] leading-[1.65] text-[var(--text-primary)] whitespace-pre-wrap text-left"
              >
                {activeProblem.ioContract}
              </pre>
            </div>

            {/* Sample Input & Expected Output */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-tertiary)]">
                  <span>{copy.workspace.practical.sampleInput}</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(activeProblem.sampleInput, "sample-in")
                    }
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {copiedKey === "sample-in" ? (
                      <Check
                        className="h-3 w-3 text-[var(--status-correct)]"
                        strokeWidth={1.8}
                      />
                    ) : (
                      <Copy className="h-3 w-3" strokeWidth={1.6} />
                    )}
                    <span>
                      {copiedKey === "sample-in"
                        ? copy.workspace.practical.copied
                        : copy.workspace.practical.copy}
                    </span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  translate="no"
                  className="font-mono text-[12.5px] leading-[1.6] text-[var(--text-primary)] text-left overflow-x-auto"
                >
                  {activeProblem.sampleInput}
                </pre>
              </div>

              <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-tertiary)]">
                  <span>{copy.workspace.practical.expectedOutput}</span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(activeProblem.sampleOutput, "sample-out")
                    }
                    className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    {copiedKey === "sample-out" ? (
                      <Check
                        className="h-3 w-3 text-[var(--status-correct)]"
                        strokeWidth={1.8}
                      />
                    ) : (
                      <Copy className="h-3 w-3" strokeWidth={1.6} />
                    )}
                    <span>
                      {copiedKey === "sample-out"
                        ? copy.workspace.practical.copied
                        : copy.workspace.practical.copy}
                    </span>
                  </button>
                </div>
                <pre
                  dir="ltr"
                  translate="no"
                  className="font-mono text-[12.5px] leading-[1.6] text-[var(--status-correct)] text-left overflow-x-auto"
                >
                  {activeProblem.sampleOutput}
                </pre>
              </div>
            </div>

            {/* Collapsible Hint */}
            <div className="rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-4">
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="flex w-full items-center justify-between gap-2 text-[12.5px] font-semibold text-[var(--status-warning)] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Lightbulb className="h-4 w-4" strokeWidth={1.6} />
                  <span>
                    {showHint
                      ? copy.workspace.practical.hideHint
                      : copy.workspace.practical.showHint}
                  </span>
                </span>
              </button>
              {showHint && (
                <p
                  dir="ltr"
                  lang="en"
                  className="mt-2.5 text-[13.5px] leading-[1.65] text-[var(--text-primary)] text-left"
                >
                  <RichText text={activeProblem.hint} />
                </p>
              )}
            </div>
          </SpecularCard>

          {/* End Pane: C++ Code Editor + Actions */}
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                dir="ltr"
                className="font-mono text-[12px] font-medium text-[var(--text-primary)]"
              >
                solution.cpp · C++ 20
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleCopy(code, "editor")}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {copiedKey === "editor" ? (
                    <Check
                      className="h-3.5 w-3.5 text-[var(--status-correct)]"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                  )}
                  <span>
                    {copiedKey === "editor"
                      ? copy.workspace.practical.copied
                      : copy.workspace.practical.copy}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCode(activeProblem.starterCode);
                    setEvaluation(null);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.practical.resetCode}</span>
                </button>
              </div>
            </div>

            {/* Synchronized Obsidian Studio Syntax Code Editor (Always LTR) */}
            <CodeEditor
              value={code}
              onChange={setCode}
              ariaLabel="C++ code editor"
              minHeightClass="min-h-[290px]"
            />

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(runningMode)}
                onClick={() => handleEvaluate("sample")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-55 transition-colors active:scale-[0.985] cursor-pointer"
              >
                {runningMode === "sample" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
                ) : (
                  <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>
                  {runningMode === "sample"
                    ? copy.workspace.practical.running
                    : copy.workspace.practical.runSample}
                </span>
              </button>

              <button
                type="button"
                disabled={Boolean(runningMode)}
                onClick={() => handleEvaluate("submit")}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-55 px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
              >
                {runningMode === "submit" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
                ) : (
                  <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>
                  {runningMode === "submit"
                    ? copy.workspace.practical.running
                    : copy.workspace.practical.submitSolution}
                </span>
              </button>
            </div>

            {evaluation && (
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  evaluation.passed
                    ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)]"
                    : "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)]"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        evaluation.passed
                          ? "text-[var(--status-correct)]"
                          : "text-[var(--status-wrong)]"
                      }`}
                    >
                      {evaluation.passed ? (
                        <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
                      ) : (
                        <XCircle className="h-4 w-4" strokeWidth={1.8} />
                      )}
                      <span>
                        {evaluation.passed
                          ? copy.workspace.practical.passedBanner
                          : copy.workspace.practical.failedBanner}
                      </span>
                    </span>

                    <span
                      dir={
                        evaluation.provider === "local-preview" && uiLang === "ar"
                          ? "rtl"
                          : "ltr"
                      }
                      className={`rounded-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-2 py-0.5 text-[10.5px] font-medium text-[var(--text-secondary)] ${
                        evaluation.provider === "local-preview" && uiLang === "ar"
                          ? "tracking-normal"
                          : "font-mono"
                      }`}
                    >
                      {evaluation.provider === "local-preview"
                        ? copy.compilerPage.offlinePreviewBadge
                        : evaluation.engineLabel}
                    </span>
                  </div>

                  <span className="text-[11.5px] font-normal text-[var(--text-secondary)] tabular-nums">
                    {copy.workspace.practical.casesSummary(
                      evaluation.passedCases,
                      evaluation.totalCases,
                      evaluation.runtimeMs
                    )}
                  </span>
                </div>

                <p className="text-[12.5px] text-[var(--text-secondary)]">
                  {evaluation.message}
                </p>

                {evaluation.compileError ? (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-[var(--status-wrong)]">
                      {copy.workspace.practical.compilerErrorLabel}
                    </div>
                    <pre
                      dir="ltr"
                      translate="no"
                      className="overflow-x-auto rounded-lg bg-[var(--bg-canvas)]/80 p-3 font-mono text-[12px] text-[var(--status-wrong)] text-left whitespace-pre-wrap"
                    >
                      {evaluation.compileError}
                    </pre>
                  </div>
                ) : evaluation.cases && evaluation.cases.length > 0 ? (
                  <div className="space-y-2">
                    {evaluation.cases.map((tc) => (
                      <div
                        key={tc.index}
                        className="rounded-lg bg-[var(--bg-canvas)]/75 border border-[var(--border-hairline)] p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11.5px]">
                          <span className="font-medium text-[var(--text-primary)] tabular-nums">
                            {copy.workspace.practical.testCaseLabel(tc.index)}
                            {tc.isHidden && (
                              <span className="ms-1.5 text-[var(--text-tertiary)] font-normal">
                                · {copy.workspace.practical.hiddenCaseLabel}
                              </span>
                            )}
                          </span>
                          <span
                            className={`font-medium ${
                              tc.passed
                                ? "text-[var(--status-correct)]"
                                : "text-[var(--status-wrong)]"
                            }`}
                          >
                            {tc.passed
                              ? copy.workspace.practical.passedBanner
                              : copy.workspace.practical.failedBanner}
                          </span>
                        </div>

                        {!tc.passed && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11.5px]">
                            <div className="rounded-md bg-[var(--surface-subtle)]/70 p-2">
                              <div className="text-[10.5px] text-[var(--text-tertiary)] mb-1">
                                {copy.workspace.practical.expectedOutput}
                              </div>
                              <pre
                                dir="ltr"
                                translate="no"
                                className="font-mono text-[11.5px] text-[var(--status-correct)] text-left whitespace-pre-wrap"
                              >
                                {tc.expected || "(empty)"}
                              </pre>
                            </div>
                            <div className="rounded-md bg-[var(--surface-subtle)]/70 p-2">
                              <div className="text-[10.5px] text-[var(--text-tertiary)] mb-1">
                                {copy.workspace.practical.actualOutput}
                              </div>
                              <pre
                                dir="ltr"
                                translate="no"
                                className="font-mono text-[11.5px] text-[var(--status-wrong)] text-left whitespace-pre-wrap"
                              >
                                {tc.actual || "(empty)"}
                              </pre>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <pre
                    dir="ltr"
                    translate="no"
                    className="overflow-x-auto rounded-lg bg-[var(--bg-canvas)]/70 p-3 font-mono text-[12px] text-[var(--text-primary)] text-left whitespace-pre-wrap"
                  >
                    {evaluation.output}
                  </pre>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Challenge Directory View
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTopicFilter("all")}
            className={pillClass(topicFilter === "all")}
          >
            {copy.workspace.practical.filterAll}
          </button>
          <button
            type="button"
            onClick={() => setTopicFilter("expected")}
            className={pillClass(topicFilter === "expected")}
          >
            {copy.workspace.practical.filterExpected}
          </button>
          {topics.map((topic) => (
            <button
              key={topic}
              type="button"
              onClick={() => setTopicFilter(topic)}
              className={pillClass(topicFilter === topic)}
            >
              <span dir="ltr">{topic}</span>
            </button>
          ))}
        </div>

        <SegmentedControl<StatusFilter>
          options={statusOptions}
          value={statusFilter}
          onChange={setStatusFilter}
          ariaLabel={copy.workspace.tabs.practical}
          size="sm"
        />
      </div>

      {filteredProblems.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredProblems.map((problem) => {
            const isSolved = solvedSet.has(problem.id);
            return (
              <SpecularCard
                key={problem.id}
                as="article"
                onClick={() => openProblem(problem)}
                className="group rounded-2xl p-6 flex flex-col justify-between gap-5 cursor-pointer hover:border-[var(--border-strong)] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {problem.expected && (
                        <span className="rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                          {copy.workspace.practical.expectedBadge}
                        </span>
                      )}
                      <span
                        dir="ltr"
                        className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-mono text-[11px] text-[var(--text-secondary)]"
                      >
                        {problem.topic}
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-[11.5px] font-medium ${
                        isSolved
                          ? "text-[var(--status-correct)]"
                          : "text-[var(--text-tertiary)]"
                      }`}
                    >
                      {isSolved && (
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                      )}
                      <span>
                        {isSolved
                          ? copy.workspace.practical.solvedBadge
                          : copy.workspace.practical.unsolvedBadge}
                      </span>
                    </span>
                  </div>

                  <div dir="ltr" lang="en" className="mt-4 text-left">
                    <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                      {problem.title}
                    </h3>
                    <p className="mt-2 text-[13.5px] leading-[1.65] text-[var(--text-secondary)]">
                      {problem.brief}
                    </p>
                  </div>
                </div>

                <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between text-[12.5px] font-medium text-[var(--accent)]">
                  <span>{copy.workspace.practical.openProblem}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    strokeWidth={1.6}
                  />
                </div>
              </SpecularCard>
            );
          })}
        </div>
      ) : (
        <div className="surface-card rounded-2xl p-10 text-center">
          <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
            <Code2 className="h-5 w-5" strokeWidth={1.6} />
          </div>
          <p className="mt-4 text-[14px] text-[var(--text-secondary)]">
            {copy.workspace.practical.emptyFiltered}
          </p>
        </div>
      )}
    </div>
  );
}
