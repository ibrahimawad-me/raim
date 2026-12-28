"use client";

import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  Lightbulb,
  X,
  XCircle,
} from "lucide-react";
import type { Lecture, Question, Subject } from "@/types/curriculum";
import { gradeAnswer } from "@/lib/mastery";
import { tokenizeCode, tokenColorVar } from "@/lib/syntax";
import { hasArabic } from "@/lib/text";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { ShareQuestionButton } from "@/components/ui/ShareQuestionButton";
import { RichText } from "@/components/workspace/RichText";

interface SharedQuestionModalProps {
  subject: Subject;
  question: Question | null;
  lecture?: Lecture;
  onClose: () => void;
  onPracticeFullBank: () => void;
}

const LATIN_LETTERS = ["A", "B", "C", "D", "E", "F"];
const ARABIC_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];

export function SharedQuestionModal({
  subject,
  question,
  lecture,
  onClose,
  onPracticeFullBank,
}: SharedQuestionModalProps) {
  const { uiLang, copy } = useRaim();
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    setSelectedOption(null);
    setRevealed(false);
    setShowHint(false);
  }, [question?.id]);

  useEffect(() => {
    if (!question) return;
    sound.bloom(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        sound.bloom(false);
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [question, onClose]);

  if (!question) return null;

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";
  const letters = isNativeAr ? ARABIC_LETTERS : LATIN_LETTERS;
  const showFeedback = selectedOption !== null || revealed;
  const isCorrect =
    selectedOption !== null && gradeAnswer(selectedOption, question);
  const explIsAr = hasArabic(question.explanation);

  const handleSelect = (opt: string) => {
    if (selectedOption !== null) return;
    setSelectedOption(opt);
    setRevealed(true);
    if (gradeAnswer(opt, question)) {
      sound.correct(1);
    } else {
      sound.wrong();
    }
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="shared-question-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
        onClick={() => {
          sound.bloom(false);
          onClose();
        }}
      >
        <div
          className="relative z-10 w-full max-w-2xl max-h-[88dvh] overflow-y-auto rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/75 space-y-5"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Eyebrow & Controls */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[11px] font-medium text-[var(--text-tertiary)] ${
                  uiLang === "ar"
                    ? "tracking-normal"
                    : "font-mono uppercase tracking-[0.14em]"
                }`}
              >
                {copy.sharing.sharedModalEyebrow}
              </span>
              <span aria-hidden="true" className="text-[var(--text-tertiary)]">
                ·
              </span>
              <span
                dir="ltr"
                className="font-mono text-[11px] font-medium text-[var(--text-secondary)] tabular-nums"
              >
                {subject.code}
              </span>
              <span
                dir="ltr"
                className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
              >
                {question.id}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <ShareQuestionButton
                subjectId={subject.id}
                questionId={question.id}
                questionPreview={question.question}
                size="md"
              />
              <button
                type="button"
                onClick={() => {
                  sound.bloom(false);
                  onClose();
                }}
                aria-label={copy.sharing.close}
                className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          {/* Badges Row */}
          <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
            {lecture && (
              <span
                dir={contentDir}
                lang={subject.lang}
                className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]"
              >
                {lecture.title}
              </span>
            )}
            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
              {question.type === "mcq"
                ? copy.workspace.banks.badges.mcq
                : copy.workspace.banks.badges.tf}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-medium ${
                question.sourceBadge === "doctor"
                  ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                  : question.sourceBadge === "past-exam"
                    ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {copy.workspace.banks.badges[question.sourceBadge]}
            </span>
          </div>

          {/* Question Body in Native Direction */}
          <div
            dir={contentDir}
            lang={subject.lang}
            className="space-y-4 text-start"
          >
            {question.conflictNote && (
              <div className="rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-3.5 flex items-start gap-2 text-[12.5px] leading-relaxed">
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                  strokeWidth={1.6}
                />
                <span className="text-[var(--text-primary)]">
                  <strong className="text-[var(--status-warning)] me-1">
                    {copy.workspace.banks.badges.conflictTitle}:
                  </strong>
                  <RichText text={question.conflictNote} />
                </span>
              </div>
            )}

            <h2
              id="shared-question-modal-title"
              className={`text-[17px] sm:text-[18px] font-semibold leading-[1.6] text-[var(--text-primary)] ${
                isNativeAr
                  ? "tracking-normal"
                  : "ltr:tracking-[-0.015em] rtl:tracking-normal"
              }`}
            >
              <RichText text={question.question} />
            </h2>

            {question.code && (
              <pre
                dir="ltr"
                lang="en"
                className="overflow-x-auto rounded-[12px] recessed-well p-4 font-mono text-[12.5px] leading-[1.65] text-[var(--text-primary)] text-left"
              >
                <code>
                  {tokenizeCode(question.code).map((tok, i) => (
                    <span
                      key={i}
                      style={{ color: tokenColorVar(tok.type) }}
                    >
                      {tok.value}
                    </span>
                  ))}
                </code>
              </pre>
            )}

            {/* Collapsible Arabic Hint */}
            {question.hintAr && (
              <div className="rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] px-3.5 py-2.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.toggle(!showHint);
                    setShowHint((v) => !v);
                  }}
                  className="flex w-full items-center justify-between gap-2 text-[12px] font-semibold text-[var(--status-warning)] cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>
                      {showHint
                        ? copy.workspace.banks.runner.hideHint
                        : copy.workspace.banks.runner.showHint}
                    </span>
                  </span>
                </button>
                {showHint && (
                  <p
                    dir="rtl"
                    lang="ar"
                    className="mt-2 text-[13px] leading-[1.7] text-[var(--text-primary)] text-right tracking-normal"
                  >
                    {question.hintAr}
                  </p>
                )}
              </div>
            )}

            {/* Interactive Options */}
            <div className="space-y-2.5">
              {!showFeedback && (
                <p
                  dir={uiLang === "ar" ? "rtl" : "ltr"}
                  className="text-[12px] text-[var(--text-tertiary)] text-start"
                >
                  {copy.sharing.tryOptionsHint}
                </p>
              )}

              {question.options.map((opt, idx) => {
                const isChosen = selectedOption === opt;
                const isRightOption = gradeAnswer(opt, question);

                let style =
                  "bg-[var(--surface-subtle)]/55 border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)]";
                if (showFeedback) {
                  if (isRightOption) {
                    style =
                      "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--text-primary)] font-medium";
                  } else if (isChosen && !isRightOption) {
                    style =
                      "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)] text-[var(--text-primary)]";
                  } else {
                    style =
                      "bg-[var(--surface-subtle)]/35 border-[var(--border-hairline)] text-[var(--text-secondary)] opacity-75";
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={selectedOption !== null}
                    onClick={() => handleSelect(opt)}
                    className={`w-full rounded-[12px] border px-4 py-3 text-start text-[14px] leading-[1.55] flex items-center justify-between gap-3 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] ${style} ${
                      selectedOption === null ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[11.5px] font-medium text-[var(--text-secondary)] ${
                          isNativeAr ? "tracking-normal" : "font-mono"
                        }`}
                      >
                        {letters[idx] ?? idx + 1}
                      </span>
                      <span className="min-w-0">
                        <RichText text={opt} />
                      </span>
                    </span>

                    {showFeedback && isRightOption && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[var(--status-correct)]"
                        strokeWidth={1.8}
                      />
                    )}
                    {showFeedback && isChosen && !isRightOption && (
                      <XCircle
                        className="h-4 w-4 shrink-0 text-[var(--status-wrong)]"
                        strokeWidth={1.8}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Verified Feedback & Explanation */}
            {showFeedback ? (
              <div
                dir={explIsAr ? "rtl" : contentDir}
                lang={explIsAr ? "ar" : subject.lang}
                className={`rounded-[14px] recessed-well p-4 space-y-2 ${
                  explIsAr ? "text-right tracking-normal" : "text-start"
                }`}
              >
                {selectedOption !== null && (
                  <div
                    dir={uiLang === "ar" ? "rtl" : "ltr"}
                    className={`text-[12.5px] font-semibold ${
                      isCorrect
                        ? "text-[var(--status-correct)]"
                        : "text-[var(--status-wrong)]"
                    }`}
                  >
                    {isCorrect
                      ? copy.workspace.banks.runner.correctFeedback
                      : copy.workspace.banks.runner.correctAnswerIs}
                  </div>
                )}
                <p className="text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                  <span
                    dir={uiLang === "ar" ? "rtl" : "ltr"}
                    className="font-semibold text-[var(--text-primary)] me-1.5"
                  >
                    {copy.workspace.banks.browser.explanationLabel}:
                  </span>
                  <RichText text={question.explanation} />
                </p>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  setRevealed(true);
                }}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--accent)] hover:opacity-80 transition-opacity cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.sharing.revealAnswer}</span>
              </button>
            )}
          </div>

          {/* Modal Footer Actions */}
          <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => {
                sound.bloom(false);
                onClose();
              }}
              className="inline-flex h-9 items-center rounded-full px-4 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              {copy.sharing.close}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.thock();
                onPracticeFullBank();
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
            >
              <span>{copy.sharing.practiceFullBank}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
