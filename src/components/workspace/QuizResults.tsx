"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Download,
  Flag,
  Loader2,
  RotateCcw,
  Target,
  XCircle,
} from "lucide-react";
import type { Lecture, Question, Subject } from "@/types/curriculum";
import { gradeAnswer, type AttemptHistoryRecord } from "@/lib/mastery";
import { saveOrShareResultCard } from "@/lib/resultCard";
import { sound } from "@/lib/sound";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { WatchBezelTicks } from "@/components/ui/WatchBezelTicks";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { ShareQuestionButton } from "@/components/ui/ShareQuestionButton";
import { RichText } from "@/components/workspace/RichText";
import { useRaim } from "@/lib/providers";
import { hasArabic } from "@/lib/text";

type ReviewFilter = "all" | "wrong" | "correct" | "bookmarked";

interface QuizResultsProps {
  subject: Subject;
  lectures: Lecture[];
  record: AttemptHistoryRecord;
  questions: Question[];
  onDrillMistakes: (wrongQuestions: Question[]) => void;
  onRetake: () => void;
  onBackToStudio: () => void;
}

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizResults({
  subject,
  lectures,
  record,
  questions,
  onDrillMistakes,
  onRetake,
  onBackToStudio,
}: QuizResultsProps) {
  const {
    uiLang,
    copy,
    getSubjectMasteryState,
    toggleBookmark,
    openReportModal,
    showToast,
  } = useRaim();

  const [filter, setFilter] = useState<ReviewFilter>("all");
  const [savingCard, setSavingCard] = useState(false);
  const masteryState = getSubjectMasteryState(subject.id);
  const bookmarkSet = useMemo(
    () => new Set(masteryState.bookmarks),
    [masteryState.bookmarks]
  );

  const lectureMap = useMemo(() => {
    const map = new Map<string, Lecture>();
    for (const lec of lectures) map.set(lec.id, lec);
    return map;
  }, [lectures]);

  const orderedQuestions = useMemo(() => {
    const qMap = new Map(questions.map((q) => [q.id, q]));
    return record.questionIds
      .map((id) => qMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [questions, record.questionIds]);

  const wrongQuestions = useMemo(
    () =>
      orderedQuestions.filter(
        (q) => !gradeAnswer(record.answers[q.id], q)
      ),
    [orderedQuestions, record.answers]
  );

  const lectureStats = useMemo(() => {
    const stats = new Map<
      string,
      { lectureId: string; title: string; correct: number; total: number }
    >();
    for (const q of orderedQuestions) {
      const lec = lectureMap.get(q.lectureId);
      const label = lec ? lec.title : q.lectureId;
      const entry = stats.get(q.lectureId) ?? {
        lectureId: q.lectureId,
        title: label,
        correct: 0,
        total: 0,
      };
      entry.total += 1;
      if (gradeAnswer(record.answers[q.id], q)) {
        entry.correct += 1;
      }
      stats.set(q.lectureId, entry);
    }
    return Array.from(stats.values());
  }, [orderedQuestions, lectureMap, record.answers]);

  const filteredQuestions = useMemo(() => {
    return orderedQuestions.filter((q) => {
      const isRight = gradeAnswer(record.answers[q.id], q);
      if (filter === "wrong") return !isRight;
      if (filter === "correct") return isRight;
      if (filter === "bookmarked") return bookmarkSet.has(q.id);
      return true;
    });
  }, [orderedQuestions, record.answers, filter, bookmarkSet]);

  const filterOptions = useMemo(
    () => [
      { value: "all" as const, label: copy.workspace.banks.results.filterAll },
      {
        value: "wrong" as const,
        label: `${copy.workspace.banks.results.filterWrong} (${wrongQuestions.length})`,
      },
      {
        value: "correct" as const,
        label: `${copy.workspace.banks.results.filterCorrect} (${record.correct})`,
      },
      {
        value: "bookmarked" as const,
        label: copy.workspace.banks.results.filterBookmarked,
      },
    ],
    [copy, wrongQuestions.length, record.correct]
  );

  const gradeText = useMemo(() => {
    const pct = record.accuracy;
    if (pct >= 95) return "A+";
    if (pct >= 90) return "A";
    if (pct >= 85) return "B+";
    if (pct >= 80) return "B";
    if (pct >= 70) return "C";
    return copy.workspace.banks.results.reviewGradeText;
  }, [record.accuracy, copy]);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - record.accuracy / 100);
  const ringStroke =
    record.accuracy >= 80
      ? "var(--status-correct)"
      : record.accuracy >= 60
        ? "var(--status-warning)"
        : "var(--status-wrong)";

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  const handleSaveResultCard = async () => {
    if (savingCard) return;
    sound.thock();
    setSavingCard(true);
    try {
      const dateStr = new Intl.DateTimeFormat(
        uiLang === "ar" ? "ar-EG" : "en-US",
        { month: "short", day: "numeric", year: "numeric" }
      ).format(new Date(record.date));

      const method = await saveOrShareResultCard({
        courseCode: subject.code,
        sessionTitle: record.title,
        modeLabel:
          record.mode === "exam"
            ? copy.workspace.banks.models.examModeShort
            : copy.workspace.banks.models.practiceModeShort,
        accuracy: record.accuracy,
        gradeLabel: copy.workspace.banks.results.gradeLabel(gradeText),
        correct: record.correct,
        incorrect: record.incorrect,
        total: record.total,
        durationFormatted: formatDuration(record.timeTakenSec),
        dateFormatted: dateStr,
        uiLang,
        labels: {
          accuracy: copy.workspace.banks.results.accuracyStat,
          correct: copy.workspace.banks.results.correctStat,
          incorrect: copy.workspace.banks.results.incorrectStat,
          time: copy.workspace.banks.results.timeStat,
          footerCredit: copy.footer.credit,
        },
      });

      sound.masteryLockIn();
      showToast(
        method === "shared"
          ? copy.sharing.resultCardSharedToast
          : copy.sharing.resultCardSavedToast
      );
    } finally {
      setSavingCard(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Summary Card */}
      <SpecularCard as="section" className="rounded-[22px] p-6 sm:p-8 space-y-6">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* SVG Score Ring */}
            <div className="relative h-32 w-32 shrink-0">
              <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                <WatchBezelTicks
                  cx={70}
                  cy={70}
                  innerRadius={59}
                  outerRadius={64}
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="var(--surface-subtle)"
                  strokeWidth="10"
                />
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={ringStroke}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[24px] tracking-tight text-[var(--text-primary)]">
                  <OdometerNumber value={record.accuracy} suffix="%" />
                </span>
                <span className="text-[11px] text-[var(--text-tertiary)]">
                  {copy.workspace.banks.results.accuracyStat}
                </span>
              </div>
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] px-2.5 py-0.5 text-[11.5px] font-semibold text-[var(--accent)]">
                  {copy.workspace.banks.results.gradeLabel(gradeText)}
                </span>
                <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--text-secondary)]">
                  {record.mode === "exam"
                    ? copy.workspace.banks.models.examModeShort
                    : copy.workspace.banks.models.practiceModeShort}
                </span>
              </div>

              <h2 className="mt-2.5 text-[22px] sm:text-[26px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal">
                {record.title}
              </h2>

              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[var(--text-secondary)] tabular-nums">
                <span>
                  <span
                    dir="ltr"
                    className="font-mono font-semibold text-[var(--status-correct)]"
                  >
                    {record.correct}
                  </span>{" "}
                  {copy.workspace.banks.results.correctStat}
                </span>
                <span>
                  <span
                    dir="ltr"
                    className="font-mono font-semibold text-[var(--status-wrong)]"
                  >
                    {record.incorrect}
                  </span>{" "}
                  {copy.workspace.banks.results.incorrectStat}
                </span>
                <span>
                  {copy.workspace.banks.results.timeStat}:{" "}
                  <span
                    dir="ltr"
                    className="font-mono font-semibold text-[var(--text-primary)]"
                  >
                    {formatDuration(record.timeTakenSec)}
                  </span>
                </span>
              </div>
            </div>
          </div>

          {/* Primary Result Actions */}
          <div className="flex flex-wrap items-center gap-2.5 no-print">
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => onDrillMistakes(wrongQuestions)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[var(--status-wrong-bg)] border border-[var(--status-wrong-border)] px-4 text-[13px] font-medium text-[var(--status-wrong)] hover:opacity-90 transition-opacity active:scale-[0.985] cursor-pointer"
              >
                <Target className="h-4 w-4" strokeWidth={1.6} />
                <span>
                  {copy.workspace.banks.results.drillMistakes(
                    wrongQuestions.length
                  )}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveResultCard}
              disabled={savingCard}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] disabled:opacity-55 px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              {savingCard ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
              ) : (
                <Download className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span>
                {savingCard
                  ? copy.sharing.savingResultCard
                  : copy.sharing.saveResultCard}
              </span>
            </button>

            <button
              type="button"
              onClick={onRetake}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.workspace.banks.results.retakeSession}</span>
            </button>

            <button
              type="button"
              onClick={onBackToStudio}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
              <span>{copy.workspace.banks.results.backToStudio}</span>
            </button>
          </div>
        </div>

        {/* Per-Lecture Accuracy Bars */}
        {lectureStats.length > 0 && (
          <div className="pt-6 border-t border-[var(--border-hairline)] space-y-3">
            <h3 className="text-[12.5px] font-semibold text-[var(--text-tertiary)]">
              {copy.workspace.banks.results.lectureBreakdownTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {lectureStats.map((stat) => {
                const pct =
                  stat.total > 0
                    ? Math.round((stat.correct / stat.total) * 100)
                    : 0;
                const barColor =
                  pct >= 80
                    ? "var(--status-correct)"
                    : pct >= 60
                      ? "var(--status-warning)"
                      : "var(--status-wrong)";
                return (
                  <div
                    key={stat.lectureId}
                    className="rounded-xl bg-[var(--surface-subtle)]/70 p-4"
                  >
                    <div className="flex items-center justify-between gap-3 text-[13px]">
                      <span
                        dir={contentDir}
                        lang={subject.lang}
                        className="font-medium text-[var(--text-primary)] truncate"
                      >
                        {stat.title}
                      </span>
                      <span
                        dir="ltr"
                        className="shrink-0 font-mono text-[12px] tabular-nums text-[var(--text-secondary)]"
                      >
                        {stat.correct}/{stat.total} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)]">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </SpecularCard>

      {/* Filterable Full Review */}
      <section className="surface-card rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-[18px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
            {copy.workspace.banks.results.reviewTitle}
          </h3>
          <div className="overflow-x-auto max-w-full no-print">
            <SegmentedControl<ReviewFilter>
              options={filterOptions}
              value={filter}
              onChange={setFilter}
              ariaLabel={copy.workspace.banks.results.reviewTitle}
              size="sm"
            />
          </div>
        </div>

        {filteredQuestions.length > 0 ? (
          <div className="space-y-4">
            {filteredQuestions.map((question) => {
              const chosen = record.answers[question.id];
              const isRight = gradeAnswer(chosen, question);
              const isBookmarked = bookmarkSet.has(question.id);
              const lec = lectureMap.get(question.lectureId);

              return (
                <article
                  key={question.id}
                  className="rounded-2xl bg-[var(--surface-subtle)]/55 p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                          isRight
                            ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                            : "bg-[var(--status-wrong-bg)] text-[var(--status-wrong)]"
                        }`}
                      >
                        {isRight ? (
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        ) : (
                          <XCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
                        )}
                        <span>
                          {isRight
                            ? copy.workspace.banks.results.correctStat
                            : copy.workspace.banks.results.incorrectStat}
                        </span>
                      </span>

                      <span
                        dir="ltr"
                        className="font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]"
                      >
                        {question.id}
                      </span>

                      {lec && (
                        <span
                          dir={contentDir}
                          lang={subject.lang}
                          className="text-[var(--text-secondary)]"
                        >
                          {lec.title}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 no-print">
                      <ShareQuestionButton
                        subjectId={subject.id}
                        questionId={question.id}
                        questionPreview={question.question}
                        className="bg-[var(--surface-elevated)]"
                      />

                      <button
                        type="button"
                        onClick={() => {
                          const nowBm = toggleBookmark(subject.id, question.id);
                          showToast(
                            nowBm
                              ? copy.workspace.banks.runner.bookmarkAddedToast
                              : copy.workspace.banks.runner.bookmarkRemovedToast
                          );
                        }}
                        className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                          isBookmarked
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <Bookmark className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>
                          {isBookmarked
                            ? copy.workspace.banks.runner.bookmarked
                            : copy.workspace.banks.runner.bookmark}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openReportModal(`${subject.code} · ${question.id}`)
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--surface-elevated)] px-2.5 text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                      >
                        <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>{copy.workspace.banks.runner.reportMistake}</span>
                      </button>
                    </div>
                  </div>

                  {/* Native-direction Question & Answers */}
                  <div dir={contentDir} lang={subject.lang} className="space-y-3 text-start">
                    <p className="text-[15px] font-medium leading-[1.65] text-[var(--text-primary)] max-w-[68ch]">
                      <RichText text={question.question} />
                    </p>

                    {question.code && (
                      <pre
                        dir="ltr"
                        lang="en"
                        className="overflow-x-auto rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] p-3.5 font-mono text-[12.5px] leading-[1.6] text-[var(--text-primary)] text-left"
                      >
                        <code>{question.code}</code>
                      </pre>
                    )}

                    <div
                      dir={uiLang === "ar" ? "rtl" : "ltr"}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1 text-[13px]"
                    >
                      <div
                        className={`rounded-xl p-3 ${
                          isRight
                            ? "bg-[var(--status-correct-bg)]"
                            : "bg-[var(--status-wrong-bg)]"
                        }`}
                      >
                        <span className="block text-[11.5px] text-[var(--text-secondary)]">
                          {copy.workspace.banks.results.yourAnswer}
                        </span>
                        <span
                          dir={contentDir}
                          lang={subject.lang}
                          className={`mt-1 block font-medium text-start ${
                            isRight
                              ? "text-[var(--status-correct)]"
                              : "text-[var(--status-wrong)]"
                          }`}
                        >
                          {chosen ? (
                            <RichText text={chosen} />
                          ) : (
                            copy.workspace.banks.results.unanswered
                          )}
                        </span>
                      </div>

                      <div className="rounded-xl bg-[var(--status-correct-bg)] p-3">
                        <span className="block text-[11.5px] text-[var(--text-secondary)]">
                          {copy.workspace.banks.results.correctAnswer}
                        </span>
                        <span
                          dir={contentDir}
                          lang={subject.lang}
                          className="mt-1 block font-medium text-[var(--status-correct)] text-start"
                        >
                          <RichText text={question.correctAnswerText} />
                        </span>
                      </div>
                    </div>

                    {(() => {
                      const explIsAr = hasArabic(question.explanation);
                      return (
                        <p
                          dir={explIsAr ? "rtl" : contentDir}
                          lang={explIsAr ? "ar" : subject.lang}
                          className={`w-full text-[13.5px] leading-[1.7] text-[var(--text-secondary)] ${
                            explIsAr
                              ? "text-right tracking-normal"
                              : "text-start max-w-[68ch]"
                          }`}
                        >
                          <RichText text={question.explanation} />
                        </p>
                      );
                    })()}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-[13.5px] text-[var(--text-secondary)]">
            {copy.workspace.banks.results.noFilterItems}
          </div>
        )}
      </section>
    </div>
  );
}
