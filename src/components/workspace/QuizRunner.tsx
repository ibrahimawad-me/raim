"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  FunctionSquare,
  HelpCircle,
  LayoutGrid,
  Lightbulb,
  Maximize2,
  Minimize2,
  X,
  XCircle,
  Zap,
} from "lucide-react";
import type { Lecture, Question, Subject } from "@/types/curriculum";
import {
  gradeAnswer,
  type AttemptHistoryRecord,
  type QuizSessionMode,
  type SavedQuizProgress,
} from "@/lib/mastery";
import { hasFormulaSheet } from "@/data/formulas";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { ShareQuestionButton } from "@/components/ui/ShareQuestionButton";
import { CodeSnippetCard } from "@/components/ui/CodeSnippetCard";
import { QuestionFigure } from "@/components/ui/QuestionFigure";
import { FormulaDrawer } from "@/components/ui/FormulaDrawer";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { RichText } from "@/components/workspace/RichText";
import { useRaim } from "@/lib/providers";
import { QuestionExplanation } from "@/components/workspace/QuestionExplanation";
import {
  clearQuizDraft,
  saveQuizDraft,
  type QuizDraftFilterSnapshot,
} from "@/lib/quiz-draft";
import { sound } from "@/lib/sound";
import { useSwipe } from "@/lib/useSwipe";

export interface ActiveQuizSession {
  subjectId: string;
  modelId?: string;
  title: string;
  mode: QuizSessionMode;
  questions: Question[];
  optionOrders: Record<string, string[]>;
  initialAnswers?: Record<string, string>;
  initialFlags?: Record<string, boolean>;
  initialIndex?: number;
  timerInitialSec: number;
  timerRemainingSec: number;
  initialElapsedSec?: number;
  startedAt: string;
  rapidFire?: boolean;
  filterSnapshot?: QuizDraftFilterSnapshot;
}

interface QuizRunnerProps {
  subject: Subject;
  lectures: Lecture[];
  session: ActiveQuizSession;
  onFinish: (record: AttemptHistoryRecord) => void;
  onExit: () => void;
}

const LATIN_LETTERS = ["A", "B", "C", "D", "E", "F"];
const ARABIC_LETTERS = ["أ", "ب", "ج", "د", "هـ", "و"];

function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizRunner({
  subject,
  lectures,
  session,
  onFinish,
  onExit,
}: QuizRunnerProps) {
  const {
    uiLang,
    copy,
    focusMode,
    setFocusMode,
    toggleFocusMode,
    commandPaletteOpen,
    getSubjectMasteryState,
    toggleBookmark,
    setQuestionGuess,
    recordDailyPulse,
    saveQuizProgress,
    finishQuizSession,
    openReportModal,
    openShortcutsModal,
    shortcutsModalOpen,
    reportContext,
    showToast,
  } = useRaim();

  const [currentIndex, setCurrentIndex] = useState(session.initialIndex ?? 0);
  const [answers, setAnswers] = useState<Record<string, string>>(
    session.initialAnswers ?? {}
  );
  const [flags, setFlags] = useState<Record<string, boolean>>(
    session.initialFlags ?? {}
  );
  const [guesses, setGuesses] = useState<Record<string, boolean>>({});
  const [showHint, setShowHint] = useState(false);
  const [fontScale, setFontScale] = useState(1);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [confirmFinishOpen, setConfirmFinishOpen] = useState(false);
  const [isRapidFire, setIsRapidFire] = useState(Boolean(session.rapidFire));
  const [rapidAutoAdvance, setRapidAutoAdvance] = useState(false);
  const [rapidShowExpl, setRapidShowExpl] = useState(false);
  const [formulaDrawerOpen, setFormulaDrawerOpen] = useState(false);
  const [lockedInIds, setLockedInIds] = useState<Record<string, boolean>>({});
  const [sweepKey, setSweepKey] = useState<string | null>(null);
  const [timerRemaining, setTimerRemaining] = useState(
    session.timerRemainingSec
  );
  const [elapsedSec, setElapsedSec] = useState(session.initialElapsedSec ?? 0);

  const submittedRef = useRef(false);
  const explanationSectionRef = useRef<HTMLDivElement>(null);
  const sessionStreakRef = useRef(0);
  const pulsedIdsRef = useRef<Set<string>>(
    new Set(Object.keys(session.initialAnswers ?? {}))
  );
  const answersRef = useRef(answers);
  const flagsRef = useRef(flags);
  const guessesRef = useRef(guesses);
  const elapsedRef = useRef(elapsedSec);
  const timerRemainingRef = useRef(timerRemaining);
  answersRef.current = answers;
  flagsRef.current = flags;
  guessesRef.current = guesses;
  elapsedRef.current = elapsedSec;
  timerRemainingRef.current = timerRemaining;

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

  const currentQuestion = session.questions[currentIndex] ?? session.questions[0];
  const currentOptions = useMemo(() => {
    if (!currentQuestion) return [];
    return (
      session.optionOrders[currentQuestion.id] ?? currentQuestion.options
    );
  }, [currentQuestion, session.optionOrders]);

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  // Reset hint and rapid-fire explanation visibility when switching questions
  useEffect(() => {
    setShowHint(false);
    setRapidShowExpl(false);
  }, [currentIndex]);

  const executeFinalize = useCallback(
    (timedOut = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;
      setConfirmFinishOpen(false);
      setMobileNavOpen(false);

      const record = finishQuizSession({
        subjectId: subject.id,
        modelId: session.modelId,
        title: session.title,
        mode: session.mode,
        questions: session.questions,
        answers: answersRef.current,
        guessedIds: guessesRef.current,
        timeTakenSec: Math.max(1, elapsedRef.current),
      });
      clearQuizDraft(subject.id);

      if (record.accuracy >= 80) {
        sound.masteryLockIn();
      } else {
        sound.thock();
      }

      showToast(
        timedOut
          ? copy.workspace.banks.runner.timeUpToast
          : copy.workspace.banks.runner.sessionSavedToast(
              record.correct,
              record.total,
              record.accuracy
            )
      );
      onFinish(record);
    },
    [
      finishQuizSession,
      subject.id,
      session.modelId,
      session.title,
      session.mode,
      session.questions,
      showToast,
      copy,
      onFinish,
    ]
  );

  // Elapsed clock + optional countdown timer
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (submittedRef.current) return;
      setElapsedSec((prev) => prev + 1);
      if (session.timerInitialSec > 0) {
        setTimerRemaining((prev) => {
          if (prev <= 1) {
            window.setTimeout(() => executeFinalize(true), 0);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [session.timerInitialSec, executeFinalize]);

  // Persist resumable progress for Exam Models
  useEffect(() => {
    if (!session.modelId || submittedRef.current) return;
    if (Object.keys(answers).length === 0 && currentIndex === 0) return;

    const snapshot: SavedQuizProgress = {
      modelId: session.modelId,
      title: session.title,
      mode: session.mode,
      questionIds: session.questions.map((q) => q.id),
      optionOrders: session.optionOrders,
      answers,
      flags,
      currentIndex,
      timerInitialSec: session.timerInitialSec,
      timerRemainingSec: timerRemaining,
      elapsedSec,
      startedAt: session.startedAt,
      updatedAt: new Date().toISOString(),
    };
    saveQuizProgress(subject.id, snapshot);
  }, [
    session.modelId,
    session.title,
    session.mode,
    session.questions,
    session.optionOrders,
    session.timerInitialSec,
    session.startedAt,
    subject.id,
    answers,
    flags,
    currentIndex,
    timerRemaining,
    elapsedSec,
    saveQuizProgress,
  ]);

  const persistAutosaveDraft = useCallback(
    (
      nextAnswers: Record<string, string>,
      nextIndex: number,
      nextFlags: Record<string, boolean>
    ) => {
      if (submittedRef.current || session.questions.length === 0) return;
      saveQuizDraft(subject.id, {
        questionIds: session.questions.map((q) => q.id),
        answers: nextAnswers,
        currentIndex: nextIndex,
        filterSnapshot: {
          lectures: session.filterSnapshot?.lectures ?? [],
          sources: session.filterSnapshot?.sources ?? [],
          mastery: session.filterSnapshot?.mastery ?? [],
          ...(session.filterSnapshot?.search
            ? { search: session.filterSnapshot.search }
            : {}),
          title: session.title,
          mode: session.mode,
          rapidFire: isRapidFire,
          timerInitialSec: session.timerInitialSec,
          timerRemainingSec: timerRemainingRef.current,
          optionOrders: session.optionOrders,
          flags: nextFlags,
        },
        elapsedSeconds: elapsedRef.current,
      });
    },
    [
      subject.id,
      session.questions,
      session.filterSnapshot,
      session.title,
      session.mode,
      session.timerInitialSec,
      session.optionOrders,
      isRapidFire,
    ]
  );

  // Keep draft updated on navigation or flag changes once at least one answer is logged
  useEffect(() => {
    if (submittedRef.current) return;
    if (Object.keys(answers).length === 0) return;
    persistAutosaveDraft(answers, currentIndex, flags);
  }, [answers, currentIndex, flags, persistAutosaveDraft]);

  const handleSelectOption = useCallback(
    (optionText: string) => {
      if (!currentQuestion || submittedRef.current) return;
      // In Smart Practice mode, lock after first answer to keep feedback honest
      if (
        session.mode === "practice" &&
        answers[currentQuestion.id] !== undefined
      ) {
        return;
      }
      const nextAnswers = { ...answers, [currentQuestion.id]: optionText };
      answersRef.current = nextAnswers;
      setAnswers(nextAnswers);
      // Silently autosave immediately on every answer selection
      persistAutosaveDraft(nextAnswers, currentIndex, flagsRef.current);
      if (!pulsedIdsRef.current.has(currentQuestion.id)) {
        pulsedIdsRef.current.add(currentQuestion.id);
        recordDailyPulse(1);
      }
      if (session.mode === "practice") {
        if (gradeAnswer(optionText, currentQuestion)) {
          sessionStreakRef.current += 1;
          const prevRec = masteryState.questions[currentQuestion.id];
          if (
            prevRec?.inMistakeLog &&
            prevRec.mastery !== "mastered" &&
            prevRec.correctStreak === 1
          ) {
            sound.masteryLockIn();
            setLockedInIds((prev) => ({
              ...prev,
              [currentQuestion.id]: true,
            }));
            setSweepKey(`${currentQuestion.id}-${Date.now()}`);
          } else {
            sound.correct(sessionStreakRef.current);
          }
        } else {
          sessionStreakRef.current = 0;
          sound.wrong();
        }
      } else {
        sound.thock();
      }
    },
    [
      currentQuestion,
      session.mode,
      answers,
      currentIndex,
      persistAutosaveDraft,
      recordDailyPulse,
      masteryState.questions,
    ]
  );

  const handleToggleBookmark = useCallback(() => {
    if (!currentQuestion) return;
    const nowBm = toggleBookmark(subject.id, currentQuestion.id);
    sound.toggle(nowBm);
    showToast(
      nowBm
        ? copy.workspace.banks.runner.bookmarkAddedToast
        : copy.workspace.banks.runner.bookmarkRemovedToast
    );
  }, [currentQuestion, toggleBookmark, subject.id, showToast, copy]);

  const handleToggleFlag = useCallback(() => {
    if (!currentQuestion) return;
    setFlags((prev) => {
      const next = !prev[currentQuestion.id];
      sound.toggle(next);
      return {
        ...prev,
        [currentQuestion.id]: next,
      };
    });
  }, [currentQuestion]);

  const handleToggleGuess = useCallback(() => {
    if (!currentQuestion) return;
    const nextVal = !Boolean(guessesRef.current[currentQuestion.id]);
    sound.toggle(nextVal);
    setGuesses((prev) => ({
      ...prev,
      [currentQuestion.id]: nextVal,
    }));
    setQuestionGuess(subject.id, currentQuestion, nextVal);
    showToast(
      nextVal
        ? copy.workspace.banks.runner.guessAddedToast
        : copy.workspace.banks.runner.guessRemovedToast
    );
  }, [currentQuestion, setQuestionGuess, subject.id, showToast, copy]);

  const requestFinish = useCallback(() => {
    const answeredCount = Object.keys(answersRef.current).length;
    if (answeredCount < session.questions.length) {
      setConfirmFinishOpen(true);
    } else {
      executeFinalize(false);
    }
  }, [session.questions.length, executeFinalize]);

  const goNext = useCallback(() => {
    sound.detent();
    setCurrentIndex((idx) => Math.min(session.questions.length - 1, idx + 1));
  }, [session.questions.length]);

  const goPrev = useCallback(() => {
    sound.detent();
    setCurrentIndex((idx) => Math.max(0, idx - 1));
  }, []);

  const swipeHandlers = useSwipe({
    onNext: goNext,
    onPrev: goPrev,
    isRtl: isNativeAr,
    enabled: !confirmFinishOpen && !mobileNavOpen && !commandPaletteOpen,
  });

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        commandPaletteOpen ||
        shortcutsModalOpen ||
        reportContext !== null ||
        confirmFinishOpen ||
        mobileNavOpen ||
        formulaDrawerOpen
      ) {
        if (event.key === "Escape") {
          setConfirmFinishOpen(false);
          setMobileNavOpen(false);
        }
        return;
      }

      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.metaKey || event.ctrlKey || event.altKey) return;

      const key = event.key;
      if (key === "Escape" && focusMode) {
        event.preventDefault();
        sound.toggle(false);
        setFocusMode(false);
        return;
      }
      if (key.toLowerCase() === "z") {
        event.preventDefault();
        toggleFocusMode();
        return;
      }
      if (key === "?") {
        event.preventDefault();
        openShortcutsModal();
        return;
      }

      const lower = key.toLowerCase();
      if (["1", "2", "3", "4"].includes(lower)) {
        const idx = Number(lower) - 1;
        if (currentOptions[idx] !== undefined) {
          event.preventDefault();
          handleSelectOption(currentOptions[idx]);
        }
        return;
      }
      if (["a", "b", "c", "d"].includes(lower)) {
        const idx = lower.charCodeAt(0) - 97;
        if (currentOptions[idx] !== undefined) {
          event.preventDefault();
          handleSelectOption(currentOptions[idx]);
        }
        return;
      }
      if (lower === "h") {
        if (currentQuestion?.hintAr) {
          event.preventDefault();
          setShowHint((v) => !v);
        }
        return;
      }
      if (lower === "f") {
        event.preventDefault();
        handleToggleBookmark();
        return;
      }
      if (lower === "m") {
        event.preventDefault();
        handleToggleFlag();
        return;
      }
      if (key === "Enter") {
        event.preventDefault();
        if (currentIndex >= session.questions.length - 1) {
          requestFinish();
        } else {
          goNext();
        }
        return;
      }
      if (key === "ArrowRight") {
        event.preventDefault();
        if (uiLang === "ar") goPrev();
        else goNext();
        return;
      }
      if (key === "ArrowLeft") {
        event.preventDefault();
        if (uiLang === "ar") goNext();
        else goPrev();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    commandPaletteOpen,
    shortcutsModalOpen,
    reportContext,
    confirmFinishOpen,
    mobileNavOpen,
    formulaDrawerOpen,
    focusMode,
    setFocusMode,
    toggleFocusMode,
    openShortcutsModal,
    currentOptions,
    handleSelectOption,
    currentQuestion,
    handleToggleBookmark,
    handleToggleFlag,
    currentIndex,
    session.questions.length,
    requestFinish,
    goNext,
    goPrev,
    uiLang,
  ]);

  const chosenText = currentQuestion ? answers[currentQuestion.id] : undefined;
  const isAnswered = chosenText !== undefined;
  const isPracticeReveal = session.mode === "practice" && isAnswered;
  const isRight =
    Boolean(currentQuestion) &&
    isAnswered &&
    gradeAnswer(chosenText, currentQuestion);
  const isMarkedGuess = currentQuestion
    ? Boolean(guesses[currentQuestion.id])
    : false;

  // Optional Rapid-Fire auto-advance after a crisp correct answer (cancelled on explanation/guess interaction)
  useEffect(() => {
    if (
      !currentQuestion ||
      !isRapidFire ||
      !rapidAutoAdvance ||
      !isPracticeReveal ||
      !isRight ||
      rapidShowExpl ||
      isMarkedGuess ||
      formulaDrawerOpen
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      if (currentIndex >= session.questions.length - 1) {
        requestFinish();
      } else {
        goNext();
      }
    }, 950);
    return () => window.clearTimeout(timer);
  }, [
    currentQuestion,
    isRapidFire,
    rapidAutoAdvance,
    isPracticeReveal,
    isRight,
    rapidShowExpl,
    isMarkedGuess,
    formulaDrawerOpen,
    currentIndex,
    session.questions.length,
    requestFinish,
    goNext,
  ]);

  if (!currentQuestion) return null;

  const isBookmarked = bookmarkSet.has(currentQuestion.id);
  const isFlagged = Boolean(flags[currentQuestion.id]);
  const showFormulaTool = hasFormulaSheet(subject.id);
  const qRecord = masteryState.questions[currentQuestion.id];
  const isDifficult = Boolean(qRecord?.isDifficult);
  const currentLecture = lectureMap.get(currentQuestion.lectureId);

  const answeredCount = Object.keys(answers).length;
  const practiceCorrectCount =
    session.mode === "practice"
      ? session.questions.filter(
          (q) => answers[q.id] !== undefined && gradeAnswer(answers[q.id], q)
        ).length
      : 0;
  const practiceWrongCount =
    session.mode === "practice"
      ? answeredCount - practiceCorrectCount
      : 0;

  const timerUnderTwoMin =
    session.timerInitialSec > 0 && timerRemaining > 0 && timerRemaining <= 120;

  // =========================================================================
  // ONE-THUMB MOBILE RAPID-FIRE LAYOUT (Distraction-Free Bottom-Reach Stack)
  // =========================================================================
  if (isRapidFire && session.mode === "practice") {
    const progressPct = Math.round(
      ((currentIndex + (isAnswered ? 1 : 0)) / session.questions.length) * 100
    );

    return (
      <div className="mx-auto max-w-[640px] min-h-[calc(100dvh-148px)] flex flex-col justify-between gap-4">
        {/* Minimal Monochrome Top Strip */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
              <span>{copy.workspace.banks.runner.backToStudio}</span>
            </button>

            <div className="flex items-center gap-1.5">
              {showFormulaTool && (
                <button
                  type="button"
                  onClick={() => {
                    sound.bloom(true);
                    setFormulaDrawerOpen(true);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <FunctionSquare className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.banks.runner.formulasShort}</span>
                </button>
              )}

              <button
                type="button"
                aria-pressed={rapidAutoAdvance}
                onClick={() => {
                  sound.toggle(!rapidAutoAdvance);
                  setRapidAutoAdvance((v) => !v);
                }}
                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  rapidAutoAdvance
                    ? "border-[var(--border-strong)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Zap className="h-3 w-3" strokeWidth={1.6} />
                <span>{copy.workspace.banks.runner.rapidAutoAdvance}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  setIsRapidFire(false);
                }}
                className="inline-flex h-8 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 text-[11.5px] font-medium text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                {copy.workspace.banks.runner.rapidFireToggle}
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex-1 h-1 rounded-full recessed-well overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--text-primary)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{ width: `${Math.max(4, progressPct)}%` }}
              />
            </div>
            <span
              dir="ltr"
              className="shrink-0 font-mono text-[11.5px] font-medium tabular-nums text-[var(--text-secondary)]"
            >
              {currentIndex + 1} / {session.questions.length}
            </span>
          </div>
        </div>

        {/* Upper Reading Zone: High-Contrast Oversized Question */}
        <div
          {...swipeHandlers}
          dir={contentDir}
          lang={subject.lang}
          className="flex-1 flex flex-col justify-center py-2 space-y-4 text-start"
        >
          <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-tertiary)]">
            <span dir="ltr" className="font-mono tabular-nums">
              {subject.code} · {currentQuestion.id}
            </span>
            <span className="inline-flex items-center gap-2 font-mono tabular-nums">
              <span className="text-[var(--status-correct)]">
                ✓ {practiceCorrectCount}
              </span>
              <span className="text-[var(--status-wrong)]">
                ✕ {practiceWrongCount}
              </span>
            </span>
          </div>

          <h2 className="text-[19px] sm:text-[22px] font-semibold leading-[1.48] text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
            <RichText text={currentQuestion.question} />
          </h2>

          {currentQuestion.code && (
            <CodeSnippetCard
              code={currentQuestion.code}
              subjectId={subject.id}
              subjectCode={subject.code}
              filename={`${currentQuestion.id}.cs`}
              compact
            />
          )}

          {currentQuestion.imageUrl && (
            <QuestionFigure
              imageUrl={currentQuestion.imageUrl}
              imageAlt={currentQuestion.imageAlt ?? currentQuestion.question}
              compact
            />
          )}

          {isPracticeReveal && rapidShowExpl && (
            <div className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-3.5">
              <QuestionExplanation
                question={currentQuestion}
                fallbackDir={contentDir}
                fallbackLang={subject.lang}
                constrainWidth={false}
                className="text-[13.5px] leading-[1.68] text-[var(--text-secondary)]"
              />
            </div>
          )}
        </div>

        {/* Bottom One-Thumb Reach Zone */}
        <div className="sticky bottom-0 z-50 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-[var(--bg-canvas)]/95 backdrop-blur-md space-y-2.5">
          {/* Compact Post-Answer Feedback Strip */}
          {isPracticeReveal && (
            <div
              dir={uiLang === "ar" ? "rtl" : "ltr"}
              className={`rounded-[14px] border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 ${
                isRight
                  ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)]"
                  : "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)]"
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 text-[12.5px] font-semibold ${
                  isRight
                    ? "text-[var(--status-correct)]"
                    : "text-[var(--status-wrong)]"
                }`}
              >
                {isRight ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                )}
                <span>
                  {isRight
                    ? copy.workspace.banks.runner.correctFeedback
                    : copy.workspace.banks.runner.wrongFeedback}
                </span>
              </span>

              <div className="flex items-center gap-1.5">
                {isRight && (
                  <button
                    type="button"
                    onClick={handleToggleGuess}
                    aria-pressed={isMarkedGuess}
                    className={`inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                      isMarkedGuess
                        ? "border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-elevated)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {isMarkedGuess ? (
                      <Check className="h-3 w-3" strokeWidth={2} />
                    ) : (
                      <HelpCircle className="h-3 w-3" strokeWidth={1.6} />
                    )}
                    <span>
                      {isMarkedGuess
                        ? copy.workspace.banks.runner.markedForReview
                        : copy.workspace.banks.runner.markAsGuess}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setRapidShowExpl((v) => !v);
                  }}
                  className="inline-flex h-7 items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/85 px-2.5 text-[11px] font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {rapidShowExpl
                    ? copy.workspace.banks.runner.rapidHideExplanation
                    : copy.workspace.banks.runner.rapidShowExplanation}
                </button>
              </div>
            </div>
          )}

          {/* Thumb-Anchored Option Stack */}
          <div dir={contentDir} lang={subject.lang} className="space-y-2">
            {currentOptions.map((optionText, idx) => {
              const isSelected = chosenText === optionText;
              const isCorrectOpt = gradeAnswer(optionText, currentQuestion);
              const letter = isNativeAr
                ? ARABIC_LETTERS[idx] ?? String(idx + 1)
                : LATIN_LETTERS[idx] ?? String(idx + 1);

              let optionClass =
                "bg-[var(--surface-elevated)] border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)]";
              let badgeClass =
                "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)]";

              if (isPracticeReveal) {
                if (isCorrectOpt) {
                  optionClass =
                    "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--text-primary)]";
                  badgeClass =
                    "bg-[var(--status-correct)] border-[var(--status-correct)] text-white";
                } else if (isSelected && !isRight) {
                  optionClass =
                    "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)] text-[var(--text-primary)]";
                  badgeClass =
                    "bg-[var(--status-wrong)] border-[var(--status-wrong)] text-white";
                } else {
                  optionClass =
                    "bg-[var(--surface-subtle)]/35 border-[var(--border-hairline)] text-[var(--text-secondary)] opacity-50";
                }
              }

              return (
                <button
                  key={optionText}
                  type="button"
                  onClick={() => {
                    sound.tick();
                    handleSelectOption(optionText);
                  }}
                  disabled={isPracticeReveal}
                  className={`w-full min-h-[56px] rounded-[16px] border px-4 py-3 text-start flex items-center gap-3 text-[15px] transition-colors duration-150 active:scale-[0.988] disabled:active:scale-100 ${
                    isPracticeReveal ? "cursor-default" : "cursor-pointer"
                  } ${optionClass}`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[12px] font-semibold ${
                      isNativeAr ? "" : "font-mono"
                    } ${badgeClass}`}
                  >
                    {letter}
                  </span>
                  <span className="flex-1 leading-[1.45]">
                    <RichText text={optionText} />
                  </span>
                  {isPracticeReveal && isCorrectOpt && (
                    <CheckCircle2
                      className="h-4.5 w-4.5 shrink-0 text-[var(--status-correct)]"
                      strokeWidth={1.8}
                    />
                  )}
                  {isPracticeReveal && isSelected && !isRight && (
                    <XCircle
                      className="h-4.5 w-4.5 shrink-0 text-[var(--status-wrong)]"
                      strokeWidth={1.8}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Single-Thumb Bottom Edge Next / Finish CTA */}
          {isPracticeReveal && (
            <button
              type="button"
              onClick={() => {
                if (currentIndex >= session.questions.length - 1) {
                  requestFinish();
                } else {
                  goNext();
                }
              }}
              className="w-full h-12 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[14px] font-semibold inline-flex items-center justify-center gap-2 transition-colors active:scale-[0.985] cursor-pointer"
            >
              <span>
                {currentIndex >= session.questions.length - 1
                  ? copy.workspace.banks.runner.finishAndView
                  : copy.workspace.banks.runner.next}
              </span>
              <ArrowRight
                className="h-4 w-4 rtl:rotate-180"
                strokeWidth={1.8}
              />
            </button>
          )}
        </div>

        {/* Formula Drawer (accessible mid-question without losing quiz state) */}
        {showFormulaTool && (
          <FormulaDrawer
            subjectId={subject.id}
            open={formulaDrawerOpen}
            onClose={() => setFormulaDrawerOpen(false)}
          />
        )}
      </div>
    );
  }

  const navigatorPanel = (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-semibold text-[var(--text-primary)]">
          {copy.workspace.banks.runner.navigatorTitle}
        </span>

        {session.mode === "practice" ? (
          <span
            dir="ltr"
            className="inline-flex items-center gap-2 font-mono text-[11.5px] tabular-nums"
          >
            <span className="inline-flex items-center gap-0.5 text-[var(--status-correct)]">
              <Check className="h-3 w-3" strokeWidth={2} />
              {practiceCorrectCount}
            </span>
            <span className="inline-flex items-center gap-0.5 text-[var(--status-wrong)]">
              <X className="h-3 w-3" strokeWidth={2} />
              {practiceWrongCount}
            </span>
          </span>
        ) : (
          <span className="text-[11.5px] text-[var(--text-secondary)] tabular-nums">
            {copy.workspace.banks.runner.answeredCounter(
              answeredCount,
              session.questions.length
            )}
          </span>
        )}
      </div>

      {/* Countdown Timer */}
      {session.timerInitialSec > 0 && (
        <div
          className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-[12.5px] transition-colors ${
            timerUnderTwoMin
              ? "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)] text-[var(--status-wrong)] animate-pulse"
              : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-primary)]"
          }`}
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{copy.workspace.banks.runner.timeLeft}</span>
          </span>
          <span
            dir="ltr"
            className="font-mono text-[14px] font-semibold tabular-nums"
          >
            {formatTimer(timerRemaining)}
          </span>
        </div>
      )}

      {/* Numbered Question Grid */}
      <div
        dir="ltr"
        className="grid grid-cols-5 gap-1.5 font-mono text-[11.5px] tabular-nums"
      >
        {session.questions.map((q, idx) => {
          const ans = answers[q.id];
          const answered = ans !== undefined;
          const right = answered && gradeAnswer(ans, q);
          const flagged = Boolean(flags[q.id]);
          const active = idx === currentIndex;

          let tone =
            "bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]";
          if (answered) {
            if (session.mode === "practice") {
              tone = right
                ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)] border-[var(--status-correct-border)]"
                : "bg-[var(--status-wrong-bg)] text-[var(--status-wrong)] border-[var(--status-wrong-border)]";
            } else {
              tone =
                "bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent-border)]";
            }
          }

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => {
                setCurrentIndex(idx);
                setMobileNavOpen(false);
              }}
              aria-current={active ? "step" : undefined}
              className={`relative flex h-8 items-center justify-center rounded-lg border font-medium transition-colors duration-150 cursor-pointer ${tone} ${
                active ? "ring-2 ring-[var(--text-primary)] ring-offset-1 ring-offset-[var(--surface-elevated)]" : ""
              }`}
            >
              {idx + 1}
              {flagged && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 h-2 w-2 rounded-full bg-[var(--status-warning)]"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Finish & Submit Button */}
      <button
        type="button"
        onClick={requestFinish}
        className="w-full h-10 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[13px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer"
      >
        {copy.workspace.banks.runner.finishAndSubmit}
      </button>

      {/* Keyboard Shortcuts Footer */}
      <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-[11.5px] text-[var(--text-tertiary)]">
        <span dir="ltr" className="font-mono">
          1–4 · H · F · M
        </span>
        <button
          type="button"
          onClick={openShortcutsModal}
          className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <HelpCircle className="h-3.5 w-3.5" strokeWidth={1.6} />
          <span>{copy.workspace.banks.runner.shortcutsBtn}</span>
        </button>
      </div>
    </div>
  );

  const standardProgressPct =
    session.questions.length > 0
      ? Math.round(((currentIndex + 1) / session.questions.length) * 100)
      : 0;

  return (
    <div className="space-y-4 pb-24 md:pb-0">
      {/* Top Session Bar with Hairline Progress Track */}
      <div className="rounded-2xl surface-card overflow-hidden">
        <div
          role="progressbar"
          aria-valuenow={currentIndex + 1}
          aria-valuemin={1}
          aria-valuemax={session.questions.length}
          aria-label="Quiz progress"
          className="h-[3px] w-full bg-[var(--surface-subtle)]"
        >
          <div
            className="h-full bg-[var(--accent)] transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{ width: `${Math.max(4, standardProgressPct)}%` }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-3.5 sm:px-4 py-2.5 sm:py-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <ArrowLeft
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.6}
              />
              <span>{copy.workspace.banks.runner.backToStudio}</span>
            </button>

            <span className="text-[13px] sm:text-[13.5px] font-semibold text-[var(--text-primary)] truncate max-w-[160px] sm:max-w-none">
              {session.title}
            </span>

            <span className="hidden sm:inline-flex rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
              {session.mode === "exam"
                ? copy.workspace.banks.models.examModeShort
                : copy.workspace.banks.models.practiceModeShort}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {session.timerInitialSec > 0 && (
              <span
                dir="ltr"
                className={`lg:hidden inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-mono text-[12px] font-semibold tabular-nums ${
                  timerUnderTwoMin
                    ? "bg-[var(--status-wrong-bg)] text-[var(--status-wrong)] animate-pulse"
                    : "bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                }`}
              >
                <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                {formatTimer(timerRemaining)}
              </span>
            )}

            <span
              dir="ltr"
              className="sm:hidden font-mono text-[11.5px] font-medium tabular-nums text-[var(--text-secondary)]"
            >
              {currentIndex + 1}/{session.questions.length}
            </span>

            <span className="hidden sm:inline text-[12.5px] text-[var(--text-secondary)] tabular-nums">
              {copy.workspace.banks.runner.questionCounter(
                currentIndex + 1,
                session.questions.length
              )}
            </span>

            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-2.5 py-1.5 text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden xs:inline">{copy.workspace.banks.runner.openNavigator}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Desktop 2-Column Active Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_270px] gap-6 items-start">
        {/* Main Question Card (Touch-Swipe Enabled, RTL-Mirrored) */}
        <SpecularCard
          key={
            lockedInIds[currentQuestion.id] && sweepKey
              ? sweepKey
              : currentQuestion.id
          }
          as="section"
          {...swipeHandlers}
          className={`rounded-2xl p-4 sm:p-8 ${
            lockedInIds[currentQuestion.id] ? "mastery-lockin-card" : ""
          }`}
        >
          {/* Badges & Action Bar (UI Language) */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border-hairline)]">
            <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
              {currentLecture && (
                <span
                  dir={contentDir}
                  lang={subject.lang}
                  className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-medium text-[var(--text-secondary)] max-w-[200px] truncate"
                >
                  {currentLecture.title}
                </span>
              )}

              <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-1 font-medium text-[var(--text-secondary)]">
                {currentQuestion.type === "mcq"
                  ? copy.workspace.banks.badges.mcq
                  : copy.workspace.banks.badges.tf}
              </span>

              <span
                className={`rounded-full px-2.5 py-1 font-medium ${
                  currentQuestion.sourceBadge === "doctor"
                    ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                    : currentQuestion.sourceBadge === "past-exam"
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
                }`}
              >
                {copy.workspace.banks.badges[currentQuestion.sourceBadge]}
              </span>

              {isDifficult && (
                <span className="rounded-full bg-[var(--status-warning-bg)] px-2.5 py-1 font-medium text-[var(--status-warning)]">
                  {copy.workspace.banks.badges.difficult}
                </span>
              )}

              <span
                dir="ltr"
                className="font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]"
              >
                {currentQuestion.id}
              </span>
            </div>

            {/* Action Bar */}
            <div className="flex flex-wrap items-center gap-1.5">
              {showFormulaTool && (
                <button
                  type="button"
                  onClick={() => {
                    sound.bloom(true);
                    setFormulaDrawerOpen(true);
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <FunctionSquare className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span className="hidden sm:inline">
                    {copy.workspace.banks.runner.formulasShort}
                  </span>
                </button>
              )}

              {session.mode === "practice" && (
                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setIsRapidFire(true);
                  }}
                  title={copy.workspace.banks.runner.rapidFireLabel}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span className="hidden sm:inline">
                    {copy.workspace.banks.runner.rapidFireToggle}
                  </span>
                </button>
              )}

              {currentQuestion.hintAr && (
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors cursor-pointer ${
                    showHint
                      ? "bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning)]"
                      : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>
                    {showHint
                      ? copy.workspace.banks.runner.hideHint
                      : copy.workspace.banks.runner.showHint}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleBookmark}
                aria-pressed={isBookmarked}
                title={
                  isBookmarked
                    ? copy.workspace.banks.runner.bookmarked
                    : copy.workspace.banks.runner.bookmark
                }
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isBookmarked
                    ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]"
                    : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Bookmark className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

              <button
                type="button"
                onClick={handleToggleFlag}
                aria-pressed={isFlagged}
                title={
                  isFlagged
                    ? copy.workspace.banks.runner.flagged
                    : copy.workspace.banks.runner.flag
                }
                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isFlagged
                    ? "bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning)]"
                    : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

              <ShareQuestionButton
                subjectId={subject.id}
                questionId={currentQuestion.id}
                questionPreview={currentQuestion.question}
                size="md"
              />

              <div
                dir="ltr"
                className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setFontScale((s) => Math.max(0.88, +(s - 0.08).toFixed(2)))
                  }
                  aria-label={copy.workspace.banks.runner.fontSmaller}
                  className="h-8 px-2 font-mono text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  A-
                </button>
                <span className="h-4 w-px bg-[var(--border-hairline)]" />
                <button
                  type="button"
                  onClick={() =>
                    setFontScale((s) => Math.min(1.24, +(s + 0.08).toFixed(2)))
                  }
                  aria-label={copy.workspace.banks.runner.fontLarger}
                  className="h-8 px-2 font-mono text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  A+
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  toggleFocusMode();
                }}
                aria-pressed={focusMode}
                title={`${focusMode ? copy.focus.exit : copy.focus.enter} (Z)`}
                className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer ${
                  focusMode
                    ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]"
                    : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {focusMode ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span className="hidden sm:inline">
                  {focusMode ? copy.focus.exit : copy.focus.enter}
                </span>
              </button>
            </div>
          </div>

          {/* Native-Direction Question Content */}
          <div
            dir={contentDir}
            lang={subject.lang}
            className="mt-6 space-y-5 text-start"
          >
            {/* Subtle Amber Conflict Warning Banner */}
            {currentQuestion.conflictNote && (
              <div className="rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-4 flex items-start gap-2.5 text-[13px] leading-[1.65]">
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-[var(--status-warning)]"
                  strokeWidth={1.6}
                />
                <div className="text-[var(--text-primary)]">
                  <span className="font-semibold text-[var(--status-warning)] me-1.5">
                    {copy.workspace.banks.badges.conflictTitle}:
                  </span>
                  <RichText text={currentQuestion.conflictNote} />
                </div>
              </div>
            )}

            {/* Collapsible Arabic Hint Box (Always Proportional Arabic, Flush Right) */}
            {showHint && currentQuestion.hintAr && (
              <div
                dir="rtl"
                lang="ar"
                className="w-full rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-4 text-[13.5px] leading-[1.7] text-[var(--text-primary)] text-right tracking-normal"
              >
                <span className="font-semibold text-[var(--status-warning)] me-1.5">
                  {copy.workspace.banks.runner.hintLabel}:
                </span>
                <span>{currentQuestion.hintAr}</span>
              </div>
            )}

            {/* Question Prompt */}
            <h3
              className="font-medium leading-[1.65] text-[var(--text-primary)] max-w-[68ch]"
              style={{ fontSize: `${(1.06 * fontScale).toFixed(3)}rem` }}
            >
              <RichText text={currentQuestion.question} />
            </h3>

            {/* Optional Styled Code Block (with Run in Lab -> on CSE014) */}
            {currentQuestion.code && (
              <CodeSnippetCard
                code={currentQuestion.code}
                subjectId={subject.id}
                subjectCode={subject.code}
                filename={`${currentQuestion.id}.cs`}
              />
            )}

            {/* Optional Figure / Graph Image */}
            {currentQuestion.imageUrl && (
              <QuestionFigure
                imageUrl={currentQuestion.imageUrl}
                imageAlt={currentQuestion.imageAlt ?? currentQuestion.question}
              />
            )}

            {/* Option Cards */}
            <div className="space-y-3 pt-1">
              {currentOptions.map((optionText, idx) => {
                const isSelected = chosenText === optionText;
                const isCorrectOpt = gradeAnswer(optionText, currentQuestion);
                const letter = isNativeAr
                  ? ARABIC_LETTERS[idx] ?? String(idx + 1)
                  : LATIN_LETTERS[idx] ?? String(idx + 1);

                let optionClass =
                  "bg-[var(--surface-subtle)]/55 border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-primary)]";
                let badgeClass =
                  "bg-[var(--surface-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)]";

                if (isPracticeReveal) {
                  if (isCorrectOpt) {
                    optionClass =
                      "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--text-primary)]";
                    badgeClass =
                      "bg-[var(--status-correct)] border-[var(--status-correct)] text-white";
                  } else if (isSelected && !isRight) {
                    optionClass =
                      "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)] text-[var(--text-primary)]";
                    badgeClass =
                      "bg-[var(--status-wrong)] border-[var(--status-wrong)] text-white";
                  } else {
                    optionClass =
                      "bg-[var(--surface-subtle)]/30 border-[var(--border-hairline)] text-[var(--text-secondary)] opacity-55";
                  }
                } else if (isSelected) {
                  optionClass =
                    "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--text-primary)]";
                  badgeClass =
                    "bg-[var(--accent)] border-[var(--accent)] text-white";
                }

                return (
                  <button
                    key={optionText}
                    type="button"
                    onClick={() => handleSelectOption(optionText)}
                    disabled={isPracticeReveal}
                    className={`w-full min-h-[54px] rounded-xl border px-4 py-3 text-start flex items-center gap-3.5 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99] disabled:active:scale-100 ${
                      isPracticeReveal ? "cursor-default" : "cursor-pointer"
                    } ${optionClass}`}
                    style={{ fontSize: `${(0.94 * fontScale).toFixed(3)}rem` }}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-[12px] font-semibold ${
                        isNativeAr ? "" : "font-mono"
                      } ${badgeClass}`}
                    >
                      {letter}
                    </span>
                    <span className="flex-1 leading-[1.55]">
                      <RichText text={optionText} />
                    </span>
                    {isPracticeReveal && isCorrectOpt && (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[var(--status-correct)]"
                        strokeWidth={1.8}
                      />
                    )}
                    {isPracticeReveal && isSelected && !isRight && (
                      <XCircle
                        className="h-4 w-4 shrink-0 text-[var(--status-wrong)]"
                        strokeWidth={1.8}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Instant Practice Feedback & Explanation */}
            {isPracticeReveal && (
              <div
                ref={explanationSectionRef}
                className={`rounded-xl border p-4 sm:p-5 space-y-2 ${
                  isRight
                    ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)]"
                    : "bg-[var(--status-wrong-bg)] border-[var(--status-wrong-border)]"
                }`}
              >
                <div
                  dir={uiLang === "ar" ? "rtl" : "ltr"}
                  className="flex flex-wrap items-center justify-between gap-2"
                >
                  <div
                    className={`flex items-center gap-2 text-[13px] font-semibold ${
                      isRight
                        ? "text-[var(--status-correct)]"
                        : "text-[var(--status-wrong)]"
                    }`}
                  >
                    {isRight ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.8}
                      />
                    ) : (
                      <XCircle
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.8}
                      />
                    )}
                    <span>
                      {isRight
                        ? copy.workspace.banks.runner.correctFeedback
                        : copy.workspace.banks.runner.wrongFeedback}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isRight && lockedInIds[currentQuestion.id] && (
                      <span className="lockin-pill-enter inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--status-correct-border)] px-2.5 py-0.5 text-[11.5px] font-medium text-[var(--status-correct)]">
                        <CheckCircle2 className="h-3 w-3" strokeWidth={1.8} />
                        <span>{copy.lockIn.pillText}</span>
                      </span>
                    )}

                    {isRight && (
                      <button
                        type="button"
                        onClick={handleToggleGuess}
                        aria-pressed={isMarkedGuess}
                        className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer ${
                          isMarkedGuess
                            ? "border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
                            : "border-[var(--border-hairline)] bg-[var(--surface-elevated)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                        }`}
                      >
                        {isMarkedGuess ? (
                          <Check className="h-3 w-3 shrink-0" strokeWidth={2} />
                        ) : (
                          <HelpCircle
                            className="h-3 w-3 shrink-0"
                            strokeWidth={1.6}
                          />
                        )}
                        <span>
                          {isMarkedGuess
                            ? copy.workspace.banks.runner.markedForReview
                            : copy.workspace.banks.runner.markAsGuess}
                        </span>
                      </button>
                    )}
                  </div>
                </div>
                <QuestionExplanation
                  question={currentQuestion}
                  fallbackDir={contentDir}
                  fallbackLang={subject.lang}
                  className="text-[13.5px] leading-[1.7] text-[var(--text-primary)]"
                />
              </div>
            )}
          </div>

          {/* Bottom Navigation Bar */}
          <div className="mt-7 pt-5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() =>
                openReportModal(`${subject.code} · ${currentQuestion.id}`)
              }
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.workspace.banks.runner.reportMistake}</span>
            </button>

            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                disabled={currentIndex === 0}
                onClick={goPrev}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-4 text-[13px] font-medium text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.985] cursor-pointer"
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={1.6}
                />
                <span>{copy.workspace.banks.runner.previous}</span>
              </button>

              {currentIndex >= session.questions.length - 1 ? (
                <button
                  type="button"
                  onClick={requestFinish}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <span>{copy.workspace.banks.runner.finishAndView}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    strokeWidth={1.6}
                  />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goNext}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <span>{copy.workspace.banks.runner.next}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    strokeWidth={1.6}
                  />
                </button>
              )}
            </div>
          </div>
        </SpecularCard>

        {/* Desktop Persistent Question Navigator Sidebar */}
        <aside className="hidden lg:block sticky top-20 surface-card rounded-2xl p-5">
          {navigatorPanel}
        </aside>
      </div>

      {/* Mobile Thumb-First Bottom Action Bar (<768px): Prev · Explain · Next */}
      <ModalPortal lockScroll={false}>
        <div
          data-quiz-mobile-bar="true"
          dir={uiLang === "ar" ? "rtl" : "ltr"}
          className="md:hidden fixed bottom-0 inset-x-0 z-50 ios-dock-glass border-t border-[var(--border-hairline)] px-3 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] no-print"
        >
        <div className="mx-auto max-w-[540px] grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={goPrev}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] disabled:opacity-38 disabled:cursor-not-allowed active:scale-[0.985] cursor-pointer"
          >
            <ArrowLeft
              className="h-3.5 w-3.5 rtl:rotate-180"
              strokeWidth={1.6}
            />
            <span>{copy.workspace.banks.runner.previous}</span>
          </button>

          <button
            type="button"
            disabled={!isPracticeReveal && !currentQuestion.hintAr}
            onClick={() => {
              sound.tick();
              if (isPracticeReveal) {
                explanationSectionRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "nearest",
                });
              } else if (currentQuestion.hintAr) {
                setShowHint((v) => !v);
              }
            }}
            className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
              isPracticeReveal
                ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : showHint
                  ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
            }`}
          >
            <Lightbulb className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>
              {isPracticeReveal
                ? uiLang === "ar"
                  ? "الشرح"
                  : "Explain"
                : currentQuestion.hintAr
                  ? uiLang === "ar"
                    ? "تلميح"
                    : "Hint"
                  : uiLang === "ar"
                    ? "الشرح"
                    : "Explain"}
            </span>
          </button>

          {currentIndex >= session.questions.length - 1 ? (
            <button
              type="button"
              onClick={requestFinish}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3.5 text-[13px] font-semibold text-[var(--btn-primary-fg)] active:scale-[0.985] cursor-pointer"
            >
              <span>{copy.workspace.banks.runner.finishAndView}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.8}
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3.5 text-[13px] font-semibold text-[var(--btn-primary-fg)] active:scale-[0.985] cursor-pointer"
            >
              <span>{copy.workspace.banks.runner.next}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl:rotate-180"
                strokeWidth={1.8}
              />
            </button>
          )}
        </div>
        </div>
      </ModalPortal>

      {/* Mobile Navigator Modal */}
      {mobileNavOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={copy.workspace.banks.runner.navigatorTitle}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/25 dark:bg-black/70 backdrop-blur-xs lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl surface-card p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                  {copy.workspace.banks.runner.navigatorTitle}
                </span>
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(false)}
                  aria-label={copy.workspace.banks.runner.closeNavigator}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>
              {navigatorPanel}
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Confirm Finish Modal (when unanswered questions remain) */}
      {confirmFinishOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-finish-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/25 dark:bg-black/70 backdrop-blur-xs"
            onClick={() => setConfirmFinishOpen(false)}
          >
            <div
              className="w-full max-w-md rounded-2xl surface-card p-6 sm:p-7 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3">
                <h3
                  id="confirm-finish-title"
                  className="text-[17px] font-semibold text-[var(--text-primary)]"
                >
                  {copy.workspace.banks.runner.confirmFinishTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setConfirmFinishOpen(false)}
                  aria-label={copy.workspace.banks.runner.keepSolving}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                >
                  <X className="h-4 w-4" strokeWidth={1.6} />
                </button>
              </div>

              <p className="mt-3 text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
                {copy.workspace.banks.runner.confirmFinishBody(
                  answeredCount,
                  session.questions.length,
                  session.questions.length - answeredCount
                )}
              </p>

              <div className="mt-6 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmFinishOpen(false)}
                  className="rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  {copy.workspace.banks.runner.keepSolving}
                </button>
                <button
                  type="button"
                  onClick={() => executeFinalize(false)}
                  className="rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  {copy.workspace.banks.runner.submitNow}
                </button>
              </div>
            </div>
          </div>
        </ModalPortal>
      )}

      {/* Collapsible Formula & SI-Unit Drawer (peek mid-question without losing quiz state) */}
      {showFormulaTool && (
        <FormulaDrawer
          subjectId={subject.id}
          open={formulaDrawerOpen}
          onClose={() => setFormulaDrawerOpen(false)}
        />
      )}
    </div>
  );
}
