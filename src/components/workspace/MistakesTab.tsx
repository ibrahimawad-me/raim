"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  History,
  Play,
  RotateCcw,
  Shuffle,
  Target,
  Trash2,
} from "lucide-react";
import type { Question, SubjectContentBundle } from "@/types/curriculum";
import {
  shuffleArray,
  type AttemptHistoryRecord,
} from "@/lib/mastery";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { WatchBezelTicks } from "@/components/ui/WatchBezelTicks";
import { OdometerNumber } from "@/components/ui/OdometerNumber";
import { StudyPulse } from "@/components/ui/StudyPulse";
import { ShareQuestionButton } from "@/components/ui/ShareQuestionButton";
import { CodeSnippetCard } from "@/components/ui/CodeSnippetCard";
import { QuestionFigure } from "@/components/ui/QuestionFigure";
import { RichText } from "@/components/workspace/RichText";
import {
  QuizRunner,
  type ActiveQuizSession,
} from "@/components/workspace/QuizRunner";
import { QuizResults } from "@/components/workspace/QuizResults";
import { useRaim } from "@/lib/providers";
import { QuestionExplanation } from "@/components/workspace/QuestionExplanation";
import { sound } from "@/lib/sound";
import { useSwipe } from "@/lib/useSwipe";

type ReviewTopView = "mistakes" | "flashcards";
type MistakesSubView = "analytics" | "bookmarks" | "history";
type FlashcardScope = "all" | "mistakes" | "bookmarked" | `lec:${string}`;

interface MistakesTabProps {
  bundle: SubjectContentBundle;
  initialTopView?: ReviewTopView;
}

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatShortDate(iso: string, uiLang: "en" | "ar"): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(uiLang === "ar" ? "ar-EG" : "en-US", {
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export function MistakesTab({
  bundle,
  initialTopView = "mistakes",
}: MistakesTabProps) {
  const { subject, lectures, questions } = bundle;
  const {
    uiLang,
    copy,
    getSubjectMasteryState,
    toggleBookmark,
    recordFlashcardReview,
    showToast,
  } = useRaim();

  const [topView, setTopView] = useState<ReviewTopView>(initialTopView);
  const [subView, setSubView] = useState<MistakesSubView>("analytics");
  const [activeDrill, setActiveDrill] = useState<ActiveQuizSession | null>(
    null
  );

  useEffect(() => {
    setTopView(initialTopView);
  }, [initialTopView]);
  const [reviewRecord, setReviewRecord] = useState<AttemptHistoryRecord | null>(
    null
  );

  // Flashcards state
  const [fcScope, setFcScope] = useState<FlashcardScope>("all");
  const [fcIndex, setFcIndex] = useState(0);
  const [fcFlipped, setFcFlipped] = useState(false);
  const [fcShowOptions, setFcShowOptions] = useState(false);
  const [fcLockInPulse, setFcLockInPulse] = useState(0);

  const masteryState = getSubjectMasteryState(subject.id);
  const questionMap = useMemo(
    () => new Map(questions.map((q) => [q.id, q])),
    [questions]
  );
  const lectureMap = useMemo(
    () => new Map(lectures.map((l) => [l.id, l])),
    [lectures]
  );
  const bookmarkSet = useMemo(
    () => new Set(masteryState.bookmarks),
    [masteryState.bookmarks]
  );

  const trackedRecords = useMemo(
    () => Object.values(masteryState.questions),
    [masteryState.questions]
  );

  const mistakeRecords = useMemo(
    () =>
      trackedRecords
        .filter((r) => r.inMistakeLog && questionMap.has(r.questionId))
        .sort((a, b) => {
          const rank = { needs_practice: 0, improving: 1, mastered: 2 };
          if (rank[a.mastery] !== rank[b.mastery]) {
            return rank[a.mastery] - rank[b.mastery];
          }
          return b.wrongCount - a.wrongCount;
        }),
    [trackedRecords, questionMap]
  );

  const needsPracticeCount = mistakeRecords.filter(
    (r) => r.mastery === "needs_practice"
  ).length;
  const improvingCount = mistakeRecords.filter(
    (r) => r.mastery === "improving"
  ).length;
  const masteredMistakesCount = mistakeRecords.filter(
    (r) => r.mastery === "mastered"
  ).length;
  const unmasteredMistakes = useMemo(
    () => mistakeRecords.filter((r) => r.mastery !== "mastered"),
    [mistakeRecords]
  );
  const difficultMistakes = useMemo(
    () => mistakeRecords.filter((r) => r.isDifficult),
    [mistakeRecords]
  );

  // Analytics KPIs
  const totalSolved = trackedRecords.length;
  const currentlyCorrect = trackedRecords.filter((r) => r.isCorrect).length;
  const currentAccuracy =
    totalSolved > 0 ? Math.round((currentlyCorrect / totalSolved) * 100) : 0;
  const masteredTotal = trackedRecords.filter(
    (r) => r.mastery === "mastered"
  ).length;
  const masteryPct =
    questions.length > 0
      ? Math.min(100, Math.round((masteredTotal / questions.length) * 100))
      : 0;

  // Per-lecture accuracy analytics
  const lectureAnalytics = useMemo(() => {
    return lectures.map((lec) => {
      const lecQs = questions.filter((q) => q.lectureId === lec.id);
      const attempted = lecQs
        .map((q) => masteryState.questions[q.id])
        .filter((r): r is NonNullable<typeof r> => Boolean(r));
      const correct = attempted.filter((r) => r.isCorrect).length;
      const accuracy =
        attempted.length > 0
          ? Math.round((correct / attempted.length) * 100)
          : null;
      return {
        lecture: lec,
        total: lecQs.length,
        attempted: attempted.length,
        correct,
        accuracy,
      };
    });
  }, [lectures, questions, masteryState.questions]);

  const attemptedLectures = useMemo(
    () =>
      lectureAnalytics.filter(
        (item) => item.attempted > 0 && item.accuracy !== null
      ),
    [lectureAnalytics]
  );

  // Strongest: strictly highest accuracy %, tie-broken by most solved, then most correct
  const strongestLecture = useMemo(() => {
    if (!attemptedLectures.length) return null;
    return [...attemptedLectures].sort((a, b) => {
      const accDiff = (b.accuracy ?? -1) - (a.accuracy ?? -1);
      if (accDiff !== 0) return accDiff;
      const attDiff = b.attempted - a.attempted;
      if (attDiff !== 0) return attDiff;
      return b.correct - a.correct;
    })[0];
  }, [attemptedLectures]);

  // Needs Focus: strictly lowest accuracy % among remaining attempted lectures (never higher than Strongest)
  const weakestLecture = useMemo(() => {
    if (attemptedLectures.length < 2 || !strongestLecture) return null;
    const candidates = attemptedLectures.filter(
      (item) => item.lecture.id !== strongestLecture.lecture.id
    );
    if (!candidates.length) return null;
    const lowest = [...candidates].sort((a, b) => {
      const accDiff = (a.accuracy ?? 101) - (b.accuracy ?? 101);
      if (accDiff !== 0) return accDiff;
      const attDiff = b.attempted - a.attempted;
      if (attDiff !== 0) return attDiff;
      return a.correct - b.correct;
    })[0];
    if ((lowest.accuracy ?? 100) >= (strongestLecture.accuracy ?? 0)) {
      return null;
    }
    return lowest;
  }, [attemptedLectures, strongestLecture]);

  // Flashcards filtered deck
  const flashcardDeck = useMemo(() => {
    return questions.filter((q) => {
      if (fcScope === "all") return true;
      if (fcScope === "mistakes") {
        return Boolean(masteryState.questions[q.id]?.inMistakeLog);
      }
      if (fcScope === "bookmarked") return bookmarkSet.has(q.id);
      if (fcScope.startsWith("lec:")) {
        return q.lectureId === fcScope.slice(4);
      }
      return true;
    });
  }, [questions, fcScope, masteryState.questions, bookmarkSet]);

  const safeFcIdx =
    flashcardDeck.length > 0 ? fcIndex % flashcardDeck.length : 0;
  const activeCard = flashcardDeck[safeFcIdx] ?? null;

  useEffect(() => {
    setFcIndex(0);
    setFcFlipped(false);
  }, [fcScope]);

  const goNextCard = useCallback(() => {
    if (!flashcardDeck.length) return;
    setFcFlipped(false);
    setFcIndex((i) => (i + 1) % flashcardDeck.length);
  }, [flashcardDeck.length]);

  const goPrevCard = useCallback(() => {
    if (!flashcardDeck.length) return;
    setFcFlipped(false);
    setFcIndex((i) => (i - 1 + flashcardDeck.length) % flashcardDeck.length);
  }, [flashcardDeck.length]);

  const flashcardSwipeHandlers = useSwipe({
    onNext: goNextCard,
    onPrev: goPrevCard,
    isRtl: subject.lang === "ar",
    enabled: topView === "flashcards" && !activeDrill && !reviewRecord && Boolean(activeCard),
  });

  // Keyboard shortcuts for 3D Flashcards (Space = flip, Arrows = prev/next)
  useEffect(() => {
    if (topView !== "flashcards" || activeDrill || reviewRecord || !activeCard) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        sound.flip();
        setFcFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        if (uiLang === "ar") goPrevCard();
        else goNextCard();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (uiLang === "ar") goNextCard();
        else goPrevCard();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [topView, activeDrill, reviewRecord, activeCard, uiLang, goNextCard, goPrevCard]);

  const launchDrill = (title: string, qs: Question[]) => {
    if (!qs.length) return;
    const shuffledQs = shuffleArray(qs);
    const optionOrders: Record<string, string[]> = {};
    for (const q of shuffledQs) {
      optionOrders[q.id] =
        q.type === "mcq" ? shuffleArray(q.options) : [...q.options];
    }
    setReviewRecord(null);
    setActiveDrill({
      subjectId: subject.id,
      title,
      mode: "practice",
      questions: shuffledQs,
      optionOrders,
      timerInitialSec: 0,
      timerRemainingSec: 0,
      startedAt: new Date().toISOString(),
    });
  };

  const bookmarkedQuestions = useMemo(
    () => questions.filter((q) => bookmarkSet.has(q.id)),
    [questions, bookmarkSet]
  );

  const topViewOptions = useMemo(
    () => [
      {
        value: "mistakes" as const,
        label: copy.workspace.mistakes.topViews.mistakes,
      },
      {
        value: "flashcards" as const,
        label: copy.workspace.mistakes.topViews.flashcards,
      },
    ],
    [copy]
  );

  const subViewOptions = useMemo(
    () => [
      {
        value: "analytics" as const,
        label: copy.workspace.mistakes.subViews.analytics,
      },
      {
        value: "bookmarks" as const,
        label: `${copy.workspace.mistakes.subViews.bookmarks} (${bookmarkedQuestions.length})`,
      },
      {
        value: "history" as const,
        label: `${copy.workspace.mistakes.subViews.history} (${masteryState.history.length})`,
      },
    ],
    [copy, bookmarkedQuestions.length, masteryState.history.length]
  );

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  // Active Drill Runner overlay
  if (activeDrill) {
    return (
      <QuizRunner
        subject={subject}
        lectures={lectures}
        session={activeDrill}
        onFinish={(record) => {
          setReviewRecord(record);
          setActiveDrill(null);
        }}
        onExit={() => setActiveDrill(null)}
      />
    );
  }

  // Read-only History / Drill Results view
  if (reviewRecord) {
    return (
      <QuizResults
        subject={subject}
        lectures={lectures}
        record={reviewRecord}
        questions={questions}
        onDrillMistakes={(wrongQs) =>
          launchDrill(
            copy.workspace.banks.results.drillMistakes(wrongQs.length),
            wrongQs
          )
        }
        onRetake={() => {
          const retakeQs = reviewRecord.questionIds
            .map((id) => questionMap.get(id))
            .filter((q): q is Question => Boolean(q));
          launchDrill(reviewRecord.title, retakeQs);
        }}
        onBackToStudio={() => setReviewRecord(null)}
      />
    );
  }

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - masteryPct / 100);

  const pillClass = (active: boolean) =>
    `h-8 rounded-full border px-3 text-[12px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer whitespace-nowrap ${
      active
        ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]"
        : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
    }`;

  return (
    <div className="space-y-6">
      {/* Top-Level Monochrome Switcher: Mistakes | Flashcards */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="overflow-x-auto max-w-full">
          <SegmentedControl<ReviewTopView>
            options={topViewOptions}
            value={topView}
            onChange={setTopView}
            ariaLabel={copy.workspace.tabs.review}
            size="sm"
          />
        </div>

        {topView === "mistakes" && (
          <div className="overflow-x-auto max-w-full">
            <SegmentedControl<MistakesSubView>
              options={subViewOptions}
              value={subView}
              onChange={setSubView}
              ariaLabel={copy.workspace.mistakes.topViews.mistakes}
              size="sm"
            />
          </div>
        )}
      </div>

      {/* ===================================================================
          SUB-VIEW 1: MISTAKES & ANALYTICS
         =================================================================== */}
      {topView === "mistakes" && subView === "analytics" && (
        <div className="space-y-6">
          {/* 4 KPI Cards (Rolling Odometers) */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <SpecularCard className="rounded-[18px] p-5">
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.kpiSolved}
              </p>
              <p
                dir="ltr"
                className="mt-1.5 inline-flex items-baseline gap-1 font-sans font-semibold tracking-tight tabular-nums text-[28px] text-[var(--text-primary)]"
              >
                <OdometerNumber value={totalSolved} />
                <span className="text-[var(--text-tertiary)] font-normal">/</span>
                <span>{questions.length}</span>
              </p>
            </SpecularCard>

            <SpecularCard className="rounded-[18px] p-5">
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.kpiAccuracy}
              </p>
              <p className="mt-1.5 text-[28px] tracking-tight text-[var(--text-primary)]">
                <OdometerNumber value={currentAccuracy} suffix="%" />
              </p>
            </SpecularCard>

            <SpecularCard className="rounded-[18px] p-5">
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.kpiHistoricalMistakes}
              </p>
              <p className="mt-1.5 text-[28px] tracking-tight text-[var(--status-wrong)]">
                <OdometerNumber value={mistakeRecords.length} />
              </p>
            </SpecularCard>

            <SpecularCard className="rounded-[18px] p-5">
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.kpiBestStreak}
              </p>
              <p
                dir="ltr"
                className="mt-1.5 inline-flex items-center gap-1.5 font-sans font-semibold tracking-tight tabular-nums text-[28px] text-[var(--text-primary)]"
              >
                <Flame
                  className="h-5 w-5 text-[var(--status-warning)]"
                  strokeWidth={1.6}
                />
                <OdometerNumber value={masteryState.bestStreak} />
              </p>
            </SpecularCard>
          </div>

          {/* 14-Day Study Pulse */}
          <StudyPulse />

          {/* Mastery Donut + 2-Streak Lifecycle + 4 Drill Launchers */}
          <SpecularCard
            as="section"
            className="rounded-[22px] p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-[210px_1fr] gap-8 items-center"
          >
            {/* Animated SVG Mastery Donut Ring */}
            <div className="flex flex-col items-center text-center">
              <div className="relative h-40 w-40">
                <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                  <WatchBezelTicks
                    cx={80}
                    cy={80}
                    innerRadius={67}
                    outerRadius={73}
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="var(--surface-subtle)"
                    strokeWidth="10"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke="var(--status-correct)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[28px] tracking-tight text-[var(--text-primary)]">
                    <OdometerNumber value={masteryPct} suffix="%" />
                  </span>
                  <span className="text-[11.5px] text-[var(--text-secondary)]">
                    {copy.workspace.mistakes.masteryRingLabel}
                  </span>
                </div>
              </div>
              <p className="mt-3 text-[12px] leading-relaxed text-[var(--text-secondary)] max-w-[200px]">
                {copy.workspace.mistakes.masteryRuleCaption}
              </p>
            </div>

            <div className="space-y-5">
              {/* Soft-Edged 2-Streak Mastery Lifecycle */}
              <div className="rounded-[18px] bg-[var(--surface-subtle)]/55 border border-[var(--border-hairline)] p-4 space-y-3.5">
                <p
                  className={`text-[11px] font-medium text-[var(--text-tertiary)] ${
                    uiLang === "ar"
                      ? "tracking-normal"
                      : "font-mono text-[10.5px] uppercase tracking-[0.14em]"
                  }`}
                >
                  {copy.workspace.mistakes.lifecycleTitle}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-[16px] bg-[var(--status-wrong-bg)] border border-[var(--status-wrong-border)] p-3.5">
                    <div className="flex items-center justify-between">
                      <span
                        dir="ltr"
                        className="font-mono text-[11.5px] font-medium text-[var(--status-wrong)] tabular-nums"
                      >
                        0 / 2
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono text-[16px] font-semibold text-[var(--status-wrong)] tabular-nums"
                      >
                        {needsPracticeCount}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">
                      {copy.workspace.mistakes.stageNeedsPractice}
                    </p>
                  </div>

                  <div className="rounded-[16px] bg-[var(--accent-soft)] border border-[var(--accent-border)] p-3.5">
                    <div className="flex items-center justify-between">
                      <span
                        dir="ltr"
                        className="font-mono text-[11.5px] font-medium text-[var(--accent)] tabular-nums"
                      >
                        1 / 2
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono text-[16px] font-semibold text-[var(--accent)] tabular-nums"
                      >
                        {improvingCount}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">
                      {copy.workspace.mistakes.stageImproving}
                    </p>
                  </div>

                  <div className="rounded-[16px] bg-[var(--status-correct-bg)] border border-[var(--status-correct-border)] p-3.5">
                    <div className="flex items-center justify-between">
                      <span
                        dir="ltr"
                        className="font-mono text-[11.5px] font-medium text-[var(--status-correct)] tabular-nums"
                      >
                        2 / 2
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono text-[16px] font-semibold text-[var(--status-correct)] tabular-nums"
                      >
                        {masteredMistakesCount}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-semibold text-[var(--text-primary)]">
                      {copy.workspace.mistakes.stageMastered}
                    </p>
                  </div>
                </div>
              </div>

              {/* 4 One-Click Drill Launchers */}
              <div className="space-y-2.5">
                <p className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  {copy.workspace.mistakes.drillsTitle}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <button
                    type="button"
                    disabled={mistakeRecords.length === 0}
                    onClick={() =>
                      launchDrill(
                        copy.workspace.mistakes.drillAll,
                        mistakeRecords
                          .map((r) => questionMap.get(r.questionId))
                          .filter((q): q is Question => Boolean(q))
                      )
                    }
                    className="rounded-[16px] bg-[var(--surface-subtle)]/70 hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-3.5 text-start transition-colors active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div
                      dir="ltr"
                      className="font-mono text-[18px] font-semibold tabular-nums text-[var(--text-primary)]"
                    >
                      {mistakeRecords.length}
                    </div>
                    <div className="mt-1 text-[12px] font-medium text-[var(--text-secondary)] leading-snug">
                      {copy.workspace.mistakes.drillAll}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={unmasteredMistakes.length === 0}
                    onClick={() =>
                      launchDrill(
                        copy.workspace.mistakes.drillUnmastered,
                        unmasteredMistakes
                          .map((r) => questionMap.get(r.questionId))
                          .filter((q): q is Question => Boolean(q))
                      )
                    }
                    className="rounded-[16px] bg-[var(--surface-subtle)]/70 hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-3.5 text-start transition-colors active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div
                      dir="ltr"
                      className="font-mono text-[18px] font-semibold tabular-nums text-[var(--text-primary)]"
                    >
                      {unmasteredMistakes.length}
                    </div>
                    <div className="mt-1 text-[12px] font-medium text-[var(--text-secondary)] leading-snug">
                      {copy.workspace.mistakes.drillUnmastered}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={difficultMistakes.length === 0}
                    onClick={() =>
                      launchDrill(
                        copy.workspace.mistakes.drillDifficult,
                        difficultMistakes
                          .map((r) => questionMap.get(r.questionId))
                          .filter((q): q is Question => Boolean(q))
                      )
                    }
                    className="rounded-[16px] bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-3.5 text-start transition-opacity hover:opacity-90 active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div
                      dir="ltr"
                      className="font-mono text-[18px] font-semibold tabular-nums text-[var(--status-warning)]"
                    >
                      {difficultMistakes.length}
                    </div>
                    <div className="mt-1 text-[12px] font-medium text-[var(--text-secondary)] leading-snug">
                      {copy.workspace.mistakes.drillDifficult}
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={questions.length === 0}
                    onClick={() =>
                      launchDrill(
                        copy.workspace.mistakes.drillQuickMix,
                        shuffleArray(questions).slice(0, 15)
                      )
                    }
                    className="rounded-[16px] bg-[var(--surface-subtle)]/70 hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-3.5 text-start transition-colors active:scale-[0.985] disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 text-[var(--text-primary)]">
                      <Shuffle className="h-4 w-4" strokeWidth={1.6} />
                      <span dir="ltr" className="font-mono text-[18px] font-semibold tabular-nums">
                        {Math.min(15, questions.length)}
                      </span>
                    </div>
                    <div className="mt-1 text-[12px] font-medium text-[var(--text-secondary)] leading-snug">
                      {copy.workspace.mistakes.drillQuickMix}
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </SpecularCard>

          {/* Per-Lecture Accuracy Bars & Strongest/Weakest Insights */}
          <section className="surface-card rounded-[22px] p-6 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
                {copy.workspace.mistakes.lectureInsightsTitle}
              </h3>

              {strongestLecture && (
                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-correct-bg)] px-2.5 py-0.5 font-medium text-[var(--status-correct)]">
                    <span>{copy.workspace.mistakes.strongestLecture}:</span>
                    <bdi dir={contentDir} lang={subject.lang}>
                      {strongestLecture.lecture.title}
                    </bdi>
                    <span dir="ltr" className="font-mono tabular-nums">
                      ({strongestLecture.accuracy}%)
                    </span>
                  </span>
                  {weakestLecture &&
                    weakestLecture.lecture.id !==
                      strongestLecture.lecture.id && (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-warning-bg)] px-2.5 py-0.5 font-medium text-[var(--status-warning)]">
                        <span>{copy.workspace.mistakes.weakestLecture}:</span>
                        <bdi dir={contentDir} lang={subject.lang}>
                          {weakestLecture.lecture.title}
                        </bdi>
                        <span dir="ltr" className="font-mono tabular-nums">
                          ({weakestLecture.accuracy}%)
                        </span>
                      </span>
                    )}
                </div>
              )}
            </div>

            {attemptedLectures.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {lectureAnalytics.map((item) => {
                  const pct = item.accuracy ?? 0;
                  const barColor =
                    item.accuracy === null
                      ? "var(--border-strong)"
                      : pct >= 80
                        ? "var(--status-correct)"
                        : pct >= 60
                          ? "var(--status-warning)"
                          : "var(--status-wrong)";
                  return (
                    <div
                      key={item.lecture.id}
                      className="rounded-xl bg-[var(--surface-subtle)]/60 p-4"
                    >
                      <div className="flex items-center justify-between gap-3 text-[13px]">
                        <span
                          dir={contentDir}
                          lang={subject.lang}
                          className="font-medium text-[var(--text-primary)] truncate"
                        >
                          {item.lecture.title}
                        </span>
                        <span
                          dir="ltr"
                          className="shrink-0 font-mono text-[12px] tabular-nums text-[var(--text-secondary)]"
                        >
                          {item.accuracy === null
                            ? "—"
                            : `${item.correct}/${item.attempted} (${pct}%)`}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full recessed-well border-0">
                        <div
                          className="h-full rounded-full transition-[width] duration-300"
                          style={{ width: `${pct}%`, backgroundColor: barColor }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-[13.5px] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.noLectureData}
              </p>
            )}
          </section>

          {/* Recorded Mistakes List */}
          <section className="space-y-4">
            <h3 className="text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.workspace.mistakes.mistakesListTitle}
            </h3>

            {mistakeRecords.length > 0 ? (
              <div className="space-y-3.5">
                {mistakeRecords.map((rec) => {
                  const q = questionMap.get(rec.questionId);
                  if (!q) return null;
                  const pillTone =
                    rec.mastery === "mastered"
                      ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                      : rec.mastery === "improving"
                        ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "bg-[var(--status-wrong-bg)] text-[var(--status-wrong)]";
                  const pillText =
                    rec.mastery === "mastered"
                      ? copy.workspace.mistakes.stageMastered
                      : rec.mastery === "improving"
                        ? copy.workspace.mistakes.stageImproving
                        : copy.workspace.mistakes.stageNeedsPractice;

                  return (
                    <SpecularCard
                      key={rec.questionId}
                      as="article"
                      className="rounded-2xl p-5 sm:p-6 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-medium ${pillTone}`}
                          >
                            {pillText}
                          </span>
                          {rec.markedAsGuess && (
                            <span className="rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-primary)]">
                              {copy.workspace.mistakes.guessedBadge}
                            </span>
                          )}
                          {rec.wrongCount > 0 && (
                            <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)] tabular-nums">
                              {copy.workspace.mistakes.missedCount(rec.wrongCount)}
                            </span>
                          )}
                          <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)] tabular-nums">
                            {copy.workspace.mistakes.streakProgress(
                              rec.correctStreak
                            )}
                          </span>
                          {rec.isDifficult && (
                            <span className="rounded-full bg-[var(--status-warning-bg)] px-2.5 py-0.5 font-medium text-[var(--status-warning)]">
                              {copy.workspace.banks.badges.difficult}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 no-print">
                          <span
                            dir="ltr"
                            className="font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]"
                          >
                            {q.id}
                          </span>
                          <ShareQuestionButton
                            subjectId={subject.id}
                            questionId={q.id}
                            questionPreview={q.question}
                          />
                        </div>
                      </div>

                      <div
                        dir={contentDir}
                        lang={subject.lang}
                        className="space-y-3 text-start"
                      >
                        <p className="text-[15px] font-medium leading-[1.65] text-[var(--text-primary)] max-w-[68ch]">
                          <RichText text={q.question} />
                        </p>

                        {q.code && (
                          <CodeSnippetCard
                            code={q.code}
                            subjectId={subject.id}
                            subjectCode={subject.code}
                            filename={`${q.id}.cs`}
                            compact
                          />
                        )}

                        <div
                          dir={uiLang === "ar" ? "rtl" : "ltr"}
                          className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[13px]"
                        >
                          {rec.wrongCount === 0 && rec.markedAsGuess ? (
                            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 p-3">
                              <span className="block text-[11.5px] text-[var(--text-secondary)]">
                                {copy.workspace.mistakes.guessedBadge}
                              </span>
                              <span className="mt-1 block font-medium text-[var(--text-primary)] text-start">
                                {copy.workspace.mistakes.guessedReviewNote}
                              </span>
                            </div>
                          ) : (
                            <div className="rounded-xl bg-[var(--status-wrong-bg)] p-3">
                              <span className="block text-[11.5px] text-[var(--text-secondary)]">
                                {copy.workspace.mistakes.lastWrongLabel}
                              </span>
                              <span
                                dir={contentDir}
                                lang={subject.lang}
                                className="mt-1 block font-medium text-[var(--status-wrong)] text-start"
                              >
                                {rec.lastSelectedText &&
                                rec.lastSelectedText !== "__flashcard_again__" ? (
                                  <RichText text={rec.lastSelectedText} />
                                ) : (
                                  copy.workspace.banks.results.unanswered
                                )}
                              </span>
                            </div>
                          )}

                          <div className="rounded-xl bg-[var(--status-correct-bg)] p-3">
                            <span className="block text-[11.5px] text-[var(--text-secondary)]">
                              {copy.workspace.mistakes.correctAnswerLabel}
                            </span>
                            <span
                              dir={contentDir}
                              lang={subject.lang}
                              className="mt-1 block font-medium text-[var(--status-correct)] text-start"
                            >
                              <RichText text={q.correctAnswerText} />
                            </span>
                          </div>
                        </div>

                        <QuestionExplanation
                          question={q}
                          fallbackDir={contentDir}
                          fallbackLang={subject.lang}
                        />
                      </div>
                    </SpecularCard>
                  );
                })}
              </div>
            ) : (
              <div className="surface-card rounded-2xl p-8 sm:p-10 text-center">
                <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
                  <Target className="h-5 w-5" strokeWidth={1.6} />
                </div>
                <h4 className="mt-4 text-[15.5px] font-semibold text-[var(--text-primary)]">
                  {copy.workspace.mistakes.emptyMistakesTitle}
                </h4>
                <p className="mx-auto mt-1.5 max-w-[52ch] text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                  {copy.workspace.mistakes.emptyMistakesBody}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ===================================================================
          SUB-VIEW 2: 3D FLASHCARDS
         =================================================================== */}
      {topView === "flashcards" && (
        <div className="max-w-2xl mx-auto pt-1 scroll-mt-24 space-y-5">
          {/* Scope Pills + Show Options Toggle */}
          <div className="surface-card rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFcScope("all")}
                className={pillClass(fcScope === "all")}
              >
                {copy.workspace.mistakes.flashcards.scopeAll}
              </button>
              {lectures.map((lec) => {
                const val: FlashcardScope = `lec:${lec.id}`;
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => setFcScope(val)}
                    className={pillClass(fcScope === val)}
                  >
                    {copy.workspace.banks.builder.lecturePrefix}{" "}
                    <span dir="ltr" className="font-mono tabular-nums">
                      {lec.number}
                    </span>
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setFcScope("mistakes")}
                className={pillClass(fcScope === "mistakes")}
              >
                {copy.workspace.mistakes.flashcards.scopeMistakes}
              </button>
              <button
                type="button"
                onClick={() => setFcScope("bookmarked")}
                className={pillClass(fcScope === "bookmarked")}
              >
                {copy.workspace.mistakes.flashcards.scopeBookmarked}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <span className="text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                {activeCard ? (
                  <>
                    <span>
                      {copy.workspace.mistakes.flashcards.cardCounter(
                        safeFcIdx + 1,
                        flashcardDeck.length
                      )}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span className="sm:hidden">
                      {copy.workspace.mistakes.flashcards.flipHintTouch}
                    </span>
                    <span className="hidden sm:inline">
                      {copy.workspace.mistakes.flashcards.flipHint}
                    </span>
                  </>
                ) : (
                  copy.workspace.mistakes.flashcards.emptyScope
                )}
              </span>
              <ToggleSwitch
                id="fc-show-options"
                checked={fcShowOptions}
                onChange={setFcShowOptions}
                label={copy.workspace.mistakes.flashcards.showOptions}
              />
            </div>
          </div>

          {activeCard ? (
            <>
              {/* 2-Streak Mastery Lock-In Inline Pill for Flashcards */}
              {fcLockInPulse > 0 && (
                <div
                  key={fcLockInPulse}
                  className="lockin-pill-enter flex items-center justify-center"
                >
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--status-correct-bg)] border border-[var(--status-correct-border)] px-3 py-1 text-[12px] font-medium text-[var(--status-correct)]">
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>{copy.lockIn.pillText}</span>
                  </span>
                </div>
              )}

              {/* 3D Flip Card (Touch-Swipe Enabled, RTL-Mirrored) */}
              <div
                key={`fc-wrap-${fcLockInPulse}`}
                {...flashcardSwipeHandlers}
                className={`flash-scene rounded-[20px] cursor-pointer ${
                  fcLockInPulse > 0 ? "mastery-lockin-card" : ""
                }`}
                onClick={() => {
                  sound.cardFlip();
                  setFcFlipped((f) => !f);
                }}
              >
                <div
                  className={`flash-card ${fcFlipped ? "is-flipped" : ""}`}
                >
                  {/* Front Face */}
                  <div
                    dir={contentDir}
                    lang={subject.lang}
                    className="flash-face text-start"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px] text-[var(--text-tertiary)]">
                      <span>
                        {lectureMap.get(activeCard.lectureId)?.title ?? ""}
                      </span>
                      <span dir="ltr" className="font-mono tabular-nums">
                        {activeCard.id}
                      </span>
                    </div>

                    <div className="my-4 sm:my-5 min-w-0 space-y-3">
                      <p className="text-[16px] sm:text-[17px] font-medium leading-[1.65] text-[var(--text-primary)] break-words">
                        <RichText text={activeCard.question} />
                      </p>
                      {activeCard.code && (
                        <div
                          className="min-w-0 max-w-full overflow-x-auto"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <CodeSnippetCard
                            code={activeCard.code}
                            subjectId={subject.id}
                            subjectCode={subject.code}
                            filename={`${activeCard.id}.cs`}
                            compact
                          />
                        </div>
                      )}
                      {activeCard.imageUrl && (
                        <QuestionFigure
                          imageUrl={activeCard.imageUrl}
                          imageAlt={activeCard.imageAlt ?? activeCard.question}
                          compact
                        />
                      )}
                      {fcShowOptions && (
                        <ul className="space-y-1.5 pt-1 text-[13px] text-[var(--text-secondary)]">
                          {activeCard.options.map((opt, idx) => (
                            <li key={opt} className="flex items-baseline gap-2">
                              <span
                                dir="ltr"
                                className="font-mono text-[11.5px] text-[var(--text-tertiary)] tabular-nums"
                              >
                                {idx + 1}.
                              </span>
                              <span className="min-w-0 break-words">
                                <RichText text={opt} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <p
                      dir={uiLang === "ar" ? "rtl" : "ltr"}
                      className="pt-2 text-center text-[11.5px] text-[var(--text-tertiary)]"
                    >
                      <span className="sm:hidden">
                        {copy.workspace.mistakes.flashcards.tapToReveal}
                      </span>
                      <span className="hidden sm:inline">
                        {copy.workspace.mistakes.flashcards.clickToReveal}
                      </span>
                    </p>
                  </div>

                  {/* Back Face */}
                  <div
                    dir={contentDir}
                    lang={subject.lang}
                    className="flash-face flash-back text-start"
                  >
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-semibold text-[var(--status-correct)]">
                        {copy.workspace.mistakes.flashcards.verifiedAnswer}
                      </span>
                      <span
                        dir="ltr"
                        className="font-mono tabular-nums text-[var(--text-tertiary)]"
                      >
                        {activeCard.id}
                      </span>
                    </div>

                    <div className="my-4 sm:my-5 min-w-0 space-y-3">
                      <p className="text-[17px] sm:text-[18px] font-semibold leading-snug text-[var(--status-correct)] break-words">
                        <RichText text={activeCard.correctAnswerText} />
                      </p>
                      <div
                        className="min-w-0 max-w-full overflow-x-auto"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <QuestionExplanation
                          question={activeCard}
                          fallbackDir={contentDir}
                          fallbackLang={subject.lang}
                          constrainWidth={false}
                        />
                      </div>
                    </div>

                    <p
                      dir={uiLang === "ar" ? "rtl" : "ltr"}
                      className="pt-2 text-center text-[11.5px] text-[var(--text-tertiary)]"
                    >
                      <span className="sm:hidden">
                        {copy.workspace.mistakes.flashcards.tapToFlipBack}
                      </span>
                      <span className="hidden sm:inline">
                        {copy.workspace.mistakes.flashcards.clickToFlipBack}
                      </span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Navigation & Mastery Feedback Controls */}
              <div className="pt-1 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={goPrevCard}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl surface-card hover:border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-primary)] active:scale-[0.985] cursor-pointer"
                  >
                    <ArrowLeft
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      strokeWidth={1.6}
                    />
                    <span>{copy.workspace.mistakes.flashcards.previous}</span>
                  </button>
                  <button
                    type="button"
                    onClick={goNextCard}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl surface-card hover:border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-primary)] active:scale-[0.985] cursor-pointer"
                  >
                    <span>{copy.workspace.mistakes.flashcards.next}</span>
                    <ArrowRight
                      className="h-3.5 w-3.5 rtl:rotate-180"
                      strokeWidth={1.6}
                    />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.wrong();
                      recordFlashcardReview(subject.id, activeCard, false);
                      showToast(copy.workspace.mistakes.flashcards.againToast);
                      goNextCard();
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--status-wrong-bg)] border border-[var(--status-wrong-border)] px-4 text-[13px] font-medium text-[var(--status-wrong)] active:scale-[0.985] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{copy.workspace.mistakes.flashcards.reviewAgain}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const prevRec = masteryState.questions[activeCard.id];
                      const isMasteryLockIn = Boolean(
                        prevRec?.inMistakeLog &&
                          prevRec.mastery !== "mastered" &&
                          prevRec.correctStreak === 1
                      );
                      recordFlashcardReview(subject.id, activeCard, true);
                      if (isMasteryLockIn) {
                        sound.masteryLockIn();
                        setFcLockInPulse((n) => n + 1);
                        showToast(copy.lockIn.pillText);
                      } else {
                        sound.correct(masteryState.streak + 1);
                        showToast(copy.workspace.mistakes.flashcards.gotItToast);
                      }
                      goNextCard();
                    }}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[var(--status-correct-bg)] border border-[var(--status-correct-border)] px-4 text-[13px] font-medium text-[var(--status-correct)] active:scale-[0.985] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{copy.workspace.mistakes.flashcards.gotIt}</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="surface-card rounded-2xl p-10 text-center text-[14px] text-[var(--text-secondary)]">
              {copy.workspace.mistakes.flashcards.emptyScope}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          SUB-VIEW 3: BOOKMARKS
         =================================================================== */}
      {topView === "mistakes" && subView === "bookmarks" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-[17px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.workspace.mistakes.bookmarks.title}
            </h3>

            {bookmarkedQuestions.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  launchDrill(
                    copy.workspace.mistakes.bookmarks.quizBookmarksBtn(
                      bookmarkedQuestions.length
                    ),
                    bookmarkedQuestions
                  )
                }
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 text-[13px] font-medium text-[var(--btn-primary-fg)] active:scale-[0.985] cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>
                  {copy.workspace.mistakes.bookmarks.quizBookmarksBtn(
                    bookmarkedQuestions.length
                  )}
                </span>
              </button>
            )}
          </div>

          {bookmarkedQuestions.length > 0 ? (
            <div className="space-y-3.5">
              {bookmarkedQuestions.map((q) => (
                <SpecularCard
                  key={q.id}
                  as="article"
                  className="rounded-2xl p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]"
                      >
                        {q.id}
                      </span>
                      <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {copy.workspace.banks.badges[q.sourceBadge]}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 no-print">
                      <ShareQuestionButton
                        subjectId={subject.id}
                        questionId={q.id}
                        questionPreview={q.question}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          toggleBookmark(subject.id, q.id);
                          showToast(
                            copy.workspace.banks.runner.bookmarkRemovedToast
                          );
                        }}
                        className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--surface-subtle)] px-2.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--status-wrong)] transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>{copy.workspace.mistakes.bookmarks.removeBtn}</span>
                      </button>
                    </div>
                  </div>

                  <div dir={contentDir} lang={subject.lang} className="space-y-2.5 text-start">
                    <p className="text-[15px] font-medium leading-[1.65] text-[var(--text-primary)] max-w-[68ch]">
                      <RichText text={q.question} />
                    </p>
                    {q.imageUrl && (
                      <QuestionFigure
                        imageUrl={q.imageUrl}
                        imageAlt={q.imageAlt ?? q.question}
                        compact
                      />
                    )}
                    <p className="text-[13px] font-medium text-[var(--status-correct)]">
                      <RichText text={q.correctAnswerText} />
                    </p>
                    <QuestionExplanation
                      question={q}
                      fallbackDir={contentDir}
                      fallbackLang={subject.lang}
                      className="text-[13px] leading-[1.65] text-[var(--text-secondary)]"
                    />
                  </div>
                </SpecularCard>
              ))}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-10 text-center">
              <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
                <Bookmark className="h-5 w-5" strokeWidth={1.6} />
              </div>
              <h4 className="mt-4 text-[15.5px] font-semibold text-[var(--text-primary)]">
                {copy.workspace.mistakes.bookmarks.emptyTitle}
              </h4>
              <p className="mx-auto mt-1.5 max-w-[52ch] text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.bookmarks.emptyBody}
              </p>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          SUB-VIEW 4: ATTEMPT HISTORY
         =================================================================== */}
      {topView === "mistakes" && subView === "history" && (
        <div className="space-y-4">
          <h3 className="text-[17px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
            {copy.workspace.mistakes.history.title}
          </h3>

          {masteryState.history.length > 0 ? (
            <div className="space-y-3">
              {masteryState.history.map((item) => (
                <SpecularCard
                  key={item.id}
                  as="article"
                  className="rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[15px] font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </span>
                      <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                        {item.mode === "exam"
                          ? copy.workspace.banks.models.examModeShort
                          : copy.workspace.banks.models.practiceModeShort}
                      </span>
                      <span className="text-[12px] text-[var(--text-tertiary)] tabular-nums">
                        {formatShortDate(item.date, uiLang)}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-[var(--text-secondary)] tabular-nums">
                      <span>
                        {copy.workspace.mistakes.history.scoreLabel}:{" "}
                        <span
                          dir="ltr"
                          className="font-mono font-semibold text-[var(--text-primary)]"
                        >
                          {item.correct}/{item.total}
                        </span>
                      </span>
                      <span>
                        {copy.workspace.mistakes.history.accuracyLabel}:{" "}
                        <span
                          dir="ltr"
                          className={`font-mono font-semibold ${
                            item.accuracy >= 80
                              ? "text-[var(--status-correct)]"
                              : item.accuracy >= 60
                                ? "text-[var(--status-warning)]"
                                : "text-[var(--status-wrong)]"
                          }`}
                        >
                          {item.accuracy}%
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span dir="ltr" className="font-mono">
                          {formatDuration(item.timeTakenSec)}
                        </span>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setReviewRecord(item)}
                    className="inline-flex h-9 shrink-0 self-start sm:self-center items-center gap-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-4 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
                  >
                    <Eye className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{copy.workspace.mistakes.history.reviewBtn}</span>
                  </button>
                </SpecularCard>
              ))}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-10 text-center">
              <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
                <History className="h-5 w-5" strokeWidth={1.6} />
              </div>
              <h4 className="mt-4 text-[15.5px] font-semibold text-[var(--text-primary)]">
                {copy.workspace.mistakes.history.emptyTitle}
              </h4>
              <p className="mx-auto mt-1.5 max-w-[52ch] text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                {copy.workspace.mistakes.history.emptyBody}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
