"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ClipboardCheck,
  FileDown,
  Flag,
  FunctionSquare,
  Play,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Table2,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import type {
  Question,
  QuestionSourceBadge,
  SubjectContentBundle,
} from "@/types/curriculum";
import {
  buildBalancedModels,
  buildSmartSession,
  getBiteSizedMilestone,
  shuffleArray,
  type AttemptHistoryRecord,
  type BalancedExamModel,
  type QuizSessionMode,
} from "@/lib/mastery";
import { hasFormulaSheet } from "@/data/formulas";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { ToggleSwitch } from "@/components/ui/ToggleSwitch";
import { SmartSessionBanner } from "@/components/ui/SmartSessionBanner";
import { ShareQuestionButton } from "@/components/ui/ShareQuestionButton";
import { CodeSnippetCard } from "@/components/ui/CodeSnippetCard";
import { QuestionFigure } from "@/components/ui/QuestionFigure";
import { FormulaDrawer } from "@/components/ui/FormulaDrawer";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { RichText } from "@/components/workspace/RichText";
import {
  QuizRunner,
  type ActiveQuizSession,
} from "@/components/workspace/QuizRunner";
import { QuizResults } from "@/components/workspace/QuizResults";
import { CodingEssayCards } from "@/components/workspace/CodingEssayCards";
import { WrittenProblemsSection } from "@/components/workspace/WrittenProblemsSection";
import {
  clearQuizDraft,
  readQuizDraft,
  type QuizDraft,
  type QuizDraftFilterSnapshot,
} from "@/lib/quiz-draft";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";
import { QuestionExplanation } from "@/components/workspace/QuestionExplanation";
import { normalizeSearchText } from "@/lib/search";

type PracticeTopView = "bank" | "studio";
type StudioSubView = "models" | "builder";
type BuilderScope =
  | "all"
  | "mcq"
  | "tf"
  | "doctor"
  | "mistakes"
  | "bookmarked"
  | "unsolved"
  | `lec:${string}`;
type BuilderCount = 10 | 20 | 30 | 50 | "all";
type BuilderTimer = 0 | 15 | 30 | 60;
type BankQuizLength = 10 | 20 | "all";
type BrowserMasteryValue =
  | "mastered"
  | "improving"
  | "needs_practice"
  | "unsolved"
  | "difficult";

const VALID_MASTERY_VALUES: ReadonlySet<string> = new Set([
  "mastered",
  "improving",
  "needs_practice",
  "unsolved",
  "difficult",
]);

function parseSourceToken(token: string): QuestionSourceBadge | null {
  const norm = token.trim().toLowerCase();
  if (norm === "doctor") return "doctor";
  if (norm === "past" || norm === "past-exam") return "past-exam";
  if (norm === "lab" || norm === "lab-assignment") return "lab-assignment";
  if (norm === "lecture") return "lecture";
  return null;
}

function serializeSourceToken(source: QuestionSourceBadge): string {
  if (source === "past-exam") return "past";
  if (source === "lab-assignment") return "lab";
  return source;
}

function toggleArrayItem<T>(list: T[], item: T): T[] {
  return list.includes(item)
    ? list.filter((entry) => entry !== item)
    : [...list, item];
}

function sameStringSet(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

interface BanksTabProps {
  bundle: SubjectContentBundle;
  smartLaunchNonce?: number;
  lectureDrillRequest?: {
    lectureId: string;
    nonce: number;
  } | null;
  onQuizActiveChange?: (active: boolean) => void;
}

export function BanksTab({
  bundle,
  smartLaunchNonce = 0,
  lectureDrillRequest = null,
  onQuizActiveChange,
}: BanksTabProps) {
  const { subject, lectures, questions } = bundle;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const {
    uiLang,
    explanationLang,
    setExplanationLang,
    copy,
    getSubjectMasteryState,
    toggleBookmark,
    clearQuizProgress,
    openReportModal,
    showToast,
  } = useRaim();

  const paramSub = searchParams.get("sub");
  const paramQuery = searchParams.get("q");
  const paramSmart = searchParams.get("smart");
  const paramQuick = searchParams.get("quick");
  const paramResumeDraft = searchParams.get("resumeDraft");
  const lastHandledSmartNonceRef = useRef(0);
  const lastHandledLectureNonceRef = useRef(0);
  const handledSmartParamRef = useRef(false);
  const handledQuickParamRef = useRef<string | null>(null);
  const handledResumeDraftRef = useRef(false);
  const urlSyncReadyRef = useRef(false);

  const [topView, setTopView] = useState<PracticeTopView>(
    paramSub === "models" || paramSub === "builder" || paramSub === "studio"
      ? "studio"
      : "bank"
  );
  const [studioView, setStudioView] = useState<StudioSubView>(
    paramSub === "builder" ? "builder" : "models"
  );
  const [activeSession, setActiveSession] = useState<ActiveQuizSession | null>(
    null
  );

  useEffect(() => {
    onQuizActiveChange?.(Boolean(activeSession));
    return () => {
      onQuizActiveChange?.(false);
    };
  }, [activeSession, onQuizActiveChange]);
  const [completedResult, setCompletedResult] = useState<{
    record: AttemptHistoryRecord;
    sourceSession?: ActiveQuizSession;
  } | null>(null);
  const [formulaDrawerOpen, setFormulaDrawerOpen] = useState(false);

  // Models state
  const [showMatrix, setShowMatrix] = useState(false);
  const [modelMode, setModelMode] = useState<QuizSessionMode>("practice");

  // Custom Builder state
  const [builderMode, setBuilderMode] = useState<QuizSessionMode>("practice");
  const [builderScope, setBuilderScope] = useState<BuilderScope>("all");
  const [builderCount, setBuilderCount] = useState<BuilderCount>("all");
  const [builderTimer, setBuilderTimer] = useState<BuilderTimer>(0);
  const [shuffleQ, setShuffleQ] = useState(true);
  const [shuffleO, setShuffleO] = useState(true);

  // Bank Browser multi-select filter state (empty array = "All")
  const [searchQuery, setSearchQuery] = useState(paramQuery ?? "");
  const [selectedLectures, setSelectedLectures] = useState<string[]>(() => {
    const rawCh = searchParams.get("ch");
    if (!rawCh) return [];
    const tokens = rawCh
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const matched: string[] = [];
    for (const token of tokens) {
      const lec = lectures.find(
        (l) => String(l.number) === token || l.id === token
      );
      if (lec && !matched.includes(lec.id)) matched.push(lec.id);
    }
    return matched;
  });
  const [selectedSources, setSelectedSources] = useState<QuestionSourceBadge[]>(
    () => {
      const rawSrc = searchParams.get("src");
      if (!rawSrc) return [];
      const matched: QuestionSourceBadge[] = [];
      for (const token of rawSrc.split(",")) {
        const parsed = parseSourceToken(token);
        if (parsed && !matched.includes(parsed)) matched.push(parsed);
      }
      return matched;
    }
  );
  const [selectedMastery, setSelectedMastery] = useState<BrowserMasteryValue[]>(
    () => {
      const rawStatus = searchParams.get("status");
      if (!rawStatus) return [];
      const matched: BrowserMasteryValue[] = [];
      for (const token of rawStatus.split(",")) {
        const norm = token.trim().toLowerCase();
        if (
          VALID_MASTERY_VALUES.has(norm) &&
          !matched.includes(norm as BrowserMasteryValue)
        ) {
          matched.push(norm as BrowserMasteryValue);
        }
      }
      return matched;
    }
  );
  const [bankQuizLength, setBankQuizLength] = useState<BankQuizLength>("all");
  const [bankQuizShuffle, setBankQuizShuffle] = useState(true);
  const [savedDraft, setSavedDraft] = useState<QuizDraft | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync deep-linked sub-view params (leave exact ?q= deep links to SharedQuestionModal)
  useEffect(() => {
    if (paramSub === "browser" || paramSub === "bank") {
      setTopView("bank");
      setActiveSession(null);
      setCompletedResult(null);
      if (paramQuery !== null) {
        setSearchQuery(paramQuery);
      }
    } else if (paramSub === "studio" || paramSub === "models") {
      setTopView("studio");
      setStudioView("models");
    } else if (paramSub === "builder") {
      setTopView("studio");
      setStudioView("builder");
    }
  }, [paramSub, paramQuery]);

  // Sync active multi-select filters to URL query params (?ch=1,2,3&src=doctor,past)
  useEffect(() => {
    if (!urlSyncReadyRef.current) {
      urlSyncReadyRef.current = true;
      return;
    }
    const currentParams = new URLSearchParams(searchParams.toString());
    const nextParams = new URLSearchParams(searchParams.toString());

    if (selectedLectures.length > 0) {
      const chNums = lectures
        .filter((l) => selectedLectures.includes(l.id))
        .map((l) => String(l.number));
      if (chNums.length > 0) {
        nextParams.set("ch", chNums.join(","));
      } else {
        nextParams.delete("ch");
      }
    } else {
      nextParams.delete("ch");
    }

    if (selectedSources.length > 0) {
      nextParams.set(
        "src",
        selectedSources.map(serializeSourceToken).join(",")
      );
    } else {
      nextParams.delete("src");
    }

    if (selectedMastery.length > 0) {
      nextParams.set("status", selectedMastery.join(","));
    } else {
      nextParams.delete("status");
    }

    const currStr = currentParams.toString();
    const nextStr = nextParams.toString();
    if (currStr !== nextStr) {
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, {
        scroll: false,
      });
    }
  }, [
    selectedLectures,
    selectedSources,
    selectedMastery,
    lectures,
    pathname,
    router,
    searchParams,
  ]);

  const [showAnswers, setShowAnswers] = useState(true);
  const [showExplanations, setShowExplanations] = useState(true);

  const masteryState = getSubjectMasteryState(subject.id);
  const bookmarkSet = useMemo(
    () => new Set(masteryState.bookmarks),
    [masteryState.bookmarks]
  );

  const lectureMap = useMemo(() => {
    const map = new Map(lectures.map((lec) => [lec.id, lec]));
    return map;
  }, [lectures]);

  const models = useMemo(
    () => buildBalancedModels(questions, lectures, 30),
    [questions, lectures]
  );

  const topViewOptions = useMemo(
    () => [
      { value: "bank" as const, label: copy.workspace.banks.topViews.bank },
      { value: "studio" as const, label: copy.workspace.banks.topViews.studio },
    ],
    [copy]
  );

  const studioSubViewOptions = useMemo(
    () => [
      { value: "models" as const, label: copy.workspace.banks.subViews.models },
      {
        value: "builder" as const,
        label: copy.workspace.banks.subViews.builder,
      },
    ],
    [copy]
  );

  const modelModeOptions = useMemo(
    () => [
      {
        value: "practice" as const,
        label: copy.workspace.banks.models.practiceModeShort,
      },
      {
        value: "exam" as const,
        label: copy.workspace.banks.models.examModeShort,
      },
    ],
    [copy]
  );

  const buildOptionOrders = useCallback(
    (qs: Question[], shouldShuffle: boolean): Record<string, string[]> => {
      const orders: Record<string, string[]> = {};
      for (const q of qs) {
        // Keep True/False in natural order (True, False / صواب, خطأ); shuffle MCQs when requested
        orders[q.id] =
          shouldShuffle && q.type === "mcq"
            ? shuffleArray(q.options)
            : [...q.options];
      }
      return orders;
    },
    []
  );

  const launchNewSession = useCallback(
    (params: {
      modelId?: string;
      title: string;
      mode: QuizSessionMode;
      qs: Question[];
      timerMinutes: number;
      shuffleQuestions: boolean;
      shuffleOptions: boolean;
      rapidFire?: boolean;
      filterSnapshot?: QuizDraftFilterSnapshot;
    }) => {
      if (!params.qs.length) return;
      const orderedQs = params.shuffleQuestions
        ? shuffleArray(params.qs)
        : [...params.qs];
      const timerSec = params.timerMinutes * 60;
      const session: ActiveQuizSession = {
        subjectId: subject.id,
        modelId: params.modelId,
        title: params.title,
        mode: params.mode,
        questions: orderedQs,
        optionOrders: buildOptionOrders(orderedQs, params.shuffleOptions),
        timerInitialSec: timerSec,
        timerRemainingSec: timerSec,
        startedAt: new Date().toISOString(),
        rapidFire: params.rapidFire,
        filterSnapshot: params.filterSnapshot,
      };
      setCompletedResult(null);
      setActiveSession(session);
    },
    [subject.id, buildOptionOrders]
  );

  // Hydrate unfinished quiz draft (<7 days) on mount and whenever returning from a quiz
  useEffect(() => {
    if (activeSession) return;
    setSavedDraft(readQuizDraft(subject.id));
  }, [subject.id, activeSession]);

  const handleResumeDraft = useCallback(
    (draft: QuizDraft) => {
      const qMap = new Map(questions.map((q) => [q.id, q]));
      // Reconstruct strictly by questionIds — never array index
      const orderedQs = draft.questionIds
        .map((id) => qMap.get(id))
        .filter((q): q is Question => Boolean(q));

      if (orderedQs.length === 0) {
        clearQuizDraft(subject.id);
        setSavedDraft(null);
        return;
      }

      const validIdSet = new Set(orderedQs.map((q) => q.id));
      const cleanAnswers: Record<string, string> = {};
      for (const [qId, ans] of Object.entries(draft.answers)) {
        if (validIdSet.has(qId)) cleanAnswers[qId] = ans;
      }

      const optionOrders: Record<string, string[]> = {};
      for (const q of orderedQs) {
        const savedOrder = draft.filterSnapshot.optionOrders?.[q.id];
        optionOrders[q.id] =
          savedOrder && savedOrder.length === q.options.length
            ? savedOrder
            : [...q.options];
      }

      const safeIndex = Math.max(
        0,
        Math.min(orderedQs.length - 1, draft.currentIndex)
      );

      const session: ActiveQuizSession = {
        subjectId: subject.id,
        title: draft.filterSnapshot.title || `${subject.code} · Quiz`,
        mode: draft.filterSnapshot.mode ?? "practice",
        questions: orderedQs,
        optionOrders,
        initialAnswers: cleanAnswers,
        initialFlags: draft.filterSnapshot.flags ?? {},
        initialIndex: safeIndex,
        timerInitialSec: draft.filterSnapshot.timerInitialSec ?? 0,
        timerRemainingSec:
          draft.filterSnapshot.timerRemainingSec ??
          draft.filterSnapshot.timerInitialSec ??
          0,
        initialElapsedSec: draft.elapsedSeconds,
        startedAt: draft.updatedAt,
        rapidFire: draft.filterSnapshot.rapidFire,
        filterSnapshot: draft.filterSnapshot,
      };
      sound.thock();
      setCompletedResult(null);
      setActiveSession(session);
      showToast(copy.workspace.banks.browser.draftResumedToast);
    },
    [questions, subject.id, subject.code, showToast, copy.workspace.banks.browser]
  );

  const handleDiscardDraft = useCallback(() => {
    sound.tick();
    clearQuizDraft(subject.id);
    setSavedDraft(null);
    showToast(copy.workspace.banks.browser.draftDiscardedToast);
  }, [subject.id, showToast, copy.workspace.banks.browser]);

  // Auto-resume when navigated with ?resumeDraft=1 (e.g. from Homepage draft banner)
  useEffect(() => {
    if (
      paramResumeDraft === "1" &&
      savedDraft &&
      !activeSession &&
      !handledResumeDraftRef.current
    ) {
      handledResumeDraftRef.current = true;
      handleResumeDraft(savedDraft);
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete("resumeDraft");
      const nextStr = nextParams.toString();
      router.replace(nextStr ? `${pathname}?${nextStr}` : pathname, {
        scroll: false,
      });
    }
  }, [
    paramResumeDraft,
    savedDraft,
    activeSession,
    handleResumeDraft,
    searchParams,
    pathname,
    router,
  ]);

  const handleLaunchSmartSession = useCallback(() => {
    const plan = buildSmartSession(subject.id, questions, masteryState, 12);
    if (!plan.questions.length) return;
    launchNewSession({
      title: copy.smartSession.sessionTitle(subject.code),
      mode: "practice",
      qs: plan.questions,
      timerMinutes: 10,
      shuffleQuestions: false,
      shuffleOptions: true,
    });
  }, [
    subject.id,
    subject.code,
    questions,
    masteryState,
    launchNewSession,
    copy.smartSession,
  ]);

  // Launch Smart Session when triggered from OverviewTab
  useEffect(() => {
    if (
      smartLaunchNonce > 0 &&
      smartLaunchNonce !== lastHandledSmartNonceRef.current
    ) {
      lastHandledSmartNonceRef.current = smartLaunchNonce;
      handleLaunchSmartSession();
    }
  }, [smartLaunchNonce, handleLaunchSmartSession]);

  // Launch targeted Lecture/Unit Drill when triggered from LearnTab
  // Falls back cleanly to a 5-question practice set when a unit has 0 explicitly mapped questions
  useEffect(() => {
    if (
      lectureDrillRequest &&
      lectureDrillRequest.nonce > 0 &&
      lectureDrillRequest.nonce !== lastHandledLectureNonceRef.current
    ) {
      lastHandledLectureNonceRef.current = lectureDrillRequest.nonce;
      if (!questions.length) return;
      const lecQs = questions.filter(
        (q) => q.lectureId === lectureDrillRequest.lectureId
      );
      const lec = lectures.find(
        (l) => l.id === lectureDrillRequest.lectureId
      );

      if (lecQs.length > 0) {
        launchNewSession({
          title: lec ? `${subject.code} · ${lec.title}` : subject.code,
          mode: "practice",
          qs: lecQs,
          timerMinutes: 0,
          shuffleQuestions: false,
          shuffleOptions: true,
        });
        return;
      }

      // Clean 5-question fallback so a unit without explicitly mapped questions never dead-ends
      const unseen = questions.filter((q) => !masteryState.questions[q.id]);
      const fallbackQs =
        unseen.length >= 5
          ? shuffleArray(unseen).slice(0, 5)
          : buildSmartSession(subject.id, questions, masteryState, 5).questions;
      if (!fallbackQs.length) return;

      launchNewSession({
        title: lec
          ? `${subject.code} · ${lec.title}`
          : copy.quickPractice.warmupSessionTitle(subject.code),
        mode: "practice",
        qs: fallbackQs,
        timerMinutes: 0,
        shuffleQuestions: false,
        shuffleOptions: true,
      });
    }
  }, [
    lectureDrillRequest,
    questions,
    lectures,
    masteryState,
    subject.id,
    subject.code,
    copy.quickPractice,
    launchNewSession,
  ]);

  const handleLaunchWarmupSession = useCallback(() => {
    if (!questions.length) return;
    // Prefer unseen questions interleaved across lectures; seamlessly fill with smart/mixed bank when <= 5 unseen remain
    const unseen = questions.filter((q) => !masteryState.questions[q.id]);
    const basePool =
      unseen.length >= 5
        ? shuffleArray(unseen).slice(0, 5)
        : buildSmartSession(subject.id, questions, masteryState, 5).questions;
    if (!basePool.length) return;

    launchNewSession({
      title: copy.quickPractice.warmupSessionTitle(subject.code),
      mode: "practice",
      qs: basePool,
      timerMinutes: 0,
      shuffleQuestions: false,
      shuffleOptions: true,
    });
  }, [
    questions,
    masteryState,
    subject.id,
    subject.code,
    launchNewSession,
    copy.quickPractice,
  ]);

  const handleLaunchRapidFireSession = useCallback(() => {
    if (!questions.length) return;
    sound.thock();
    const unseen = questions.filter((q) => !masteryState.questions[q.id]);
    const pool =
      unseen.length >= 10
        ? shuffleArray(unseen).slice(0, 10)
        : buildSmartSession(subject.id, questions, masteryState, 10).questions;
    if (!pool.length) return;

    launchNewSession({
      title: copy.quickPractice.rapidSessionTitle(subject.code),
      mode: "practice",
      qs: pool,
      timerMinutes: 0,
      shuffleQuestions: false,
      shuffleOptions: true,
      rapidFire: true,
    });
  }, [
    questions,
    masteryState,
    subject.id,
    subject.code,
    launchNewSession,
    copy.quickPractice,
  ]);

  const handleLaunchMistakesSession = useCallback(() => {
    if (!questions.length) return;
    const unmasteredMistakes = questions
      .filter((q) => {
        const rec = masteryState.questions[q.id];
        return Boolean(rec && rec.inMistakeLog && rec.mastery !== "mastered");
      })
      .sort((a, b) => {
        const ra = masteryState.questions[a.id]!;
        const rb = masteryState.questions[b.id]!;
        if (ra.mastery !== rb.mastery) {
          return ra.mastery === "needs_practice" ? -1 : 1;
        }
        return rb.wrongCount - ra.wrongCount;
      });

    const historicalMistakes = questions.filter(
      (q) => masteryState.questions[q.id]?.inMistakeLog
    );

    const pool =
      unmasteredMistakes.length > 0
        ? unmasteredMistakes
        : historicalMistakes.length > 0
          ? historicalMistakes
          : buildSmartSession(subject.id, questions, masteryState, 10).questions;

    if (!pool.length) return;
    launchNewSession({
      title: copy.quickPractice.mistakesSessionTitle(subject.code),
      mode: "practice",
      qs: pool,
      timerMinutes: 0,
      shuffleQuestions: false,
      shuffleOptions: true,
    });
  }, [
    questions,
    masteryState,
    subject.id,
    subject.code,
    launchNewSession,
    copy.quickPractice,
  ]);

  // Launch Smart Session when navigated via ?tab=banks&smart=1 or ?tab=banks&quick=warmup|smart|mistakes
  useEffect(() => {
    if (paramQuick && handledQuickParamRef.current !== paramQuick) {
      handledQuickParamRef.current = paramQuick;
      if (paramQuick === "warmup") {
        handleLaunchWarmupSession();
      } else if (paramQuick === "rapid") {
        handleLaunchRapidFireSession();
      } else if (paramQuick === "mistakes") {
        handleLaunchMistakesSession();
      } else {
        handleLaunchSmartSession();
      }
      router.replace(`/subjects/${subject.id}?tab=practice`, { scroll: false });
      return;
    }
    if (!paramQuick) {
      handledQuickParamRef.current = null;
    }

    if (paramSmart === "1" && !handledSmartParamRef.current) {
      handledSmartParamRef.current = true;
      handleLaunchSmartSession();
      router.replace(`/subjects/${subject.id}?tab=practice`, { scroll: false });
    } else if (paramSmart !== "1") {
      handledSmartParamRef.current = false;
    }
  }, [
    paramQuick,
    paramSmart,
    handleLaunchWarmupSession,
    handleLaunchRapidFireSession,
    handleLaunchMistakesSession,
    handleLaunchSmartSession,
    router,
    subject.id,
  ]);

  const handleStartModel = (model: BalancedExamModel, forceFresh = false) => {
    sound.thock();
    const saved = masteryState.quizProgress[model.id];
    if (saved && !forceFresh) {
      const qMap = new Map(questions.map((q) => [q.id, q]));
      const restoredQs = saved.questionIds
        .map((id) => qMap.get(id))
        .filter((q): q is Question => Boolean(q));
      if (restoredQs.length > 0) {
        setCompletedResult(null);
        setActiveSession({
          subjectId: subject.id,
          modelId: saved.modelId,
          title: saved.title,
          mode: saved.mode,
          questions: restoredQs,
          optionOrders: saved.optionOrders,
          initialAnswers: saved.answers,
          initialFlags: saved.flags,
          initialIndex: Math.min(saved.currentIndex, restoredQs.length - 1),
          timerInitialSec: saved.timerInitialSec,
          timerRemainingSec: saved.timerRemainingSec,
          initialElapsedSec: saved.elapsedSec,
          startedAt: saved.startedAt,
        });
        return;
      }
    }

    if (forceFresh) {
      clearQuizProgress(subject.id, model.id);
    }

    launchNewSession({
      modelId: model.id,
      title: copy.workspace.banks.models.modelTitle(model.index),
      mode: modelMode,
      qs: model.questions,
      timerMinutes: modelMode === "exam" ? 15 : 0,
      shuffleQuestions: false,
      shuffleOptions: true,
    });
  };

  // Builder matching pool
  const builderPool = useMemo(() => {
    return questions.filter((q) => {
      if (builderScope === "all") return true;
      if (builderScope === "mcq") return q.type === "mcq";
      if (builderScope === "tf") return q.type === "tf";
      if (builderScope === "doctor") return q.sourceBadge === "doctor";
      if (builderScope === "bookmarked") return bookmarkSet.has(q.id);
      if (builderScope === "mistakes") {
        return Boolean(masteryState.questions[q.id]?.inMistakeLog);
      }
      if (builderScope === "unsolved") {
        return !masteryState.questions[q.id];
      }
      if (builderScope.startsWith("lec:")) {
        return q.lectureId === builderScope.slice(4);
      }
      return true;
    });
  }, [questions, builderScope, bookmarkSet, masteryState.questions]);

  const handleStartCustomSession = () => {
    if (!builderPool.length) return;
    sound.thock();
    const ordered = shuffleQ ? shuffleArray(builderPool) : [...builderPool];
    const sliced =
      builderCount === "all" ? ordered : ordered.slice(0, builderCount);

    launchNewSession({
      title:
        builderMode === "exam"
          ? copy.workspace.banks.builder.examMode
          : copy.workspace.banks.builder.practiceMode,
      mode: builderMode,
      qs: sliced,
      timerMinutes: builderTimer,
      shuffleQuestions: false,
      shuffleOptions: shuffleO,
    });
  };

  // Bank Browser filtered list: OR within each group, AND across groups
  const browserQuestions = useMemo(() => {
    const query = normalizeSearchText(searchQuery);
    return questions.filter((q) => {
      if (
        selectedLectures.length > 0 &&
        !selectedLectures.includes(q.lectureId)
      ) {
        return false;
      }
      if (
        selectedSources.length > 0 &&
        !selectedSources.includes(q.sourceBadge)
      ) {
        return false;
      }
      if (selectedMastery.length > 0) {
        const rec = masteryState.questions[q.id];
        const matchesAnyStatus = selectedMastery.some((status) => {
          if (status === "mastered") return rec?.mastery === "mastered";
          if (status === "improving") return rec?.mastery === "improving";
          if (status === "needs_practice") {
            return rec?.mastery === "needs_practice";
          }
          if (status === "unsolved") return rec === undefined;
          if (status === "difficult") return Boolean(rec?.isDifficult);
          return false;
        });
        if (!matchesAnyStatus) return false;
      }

      if (!query) return true;
      const haystack = normalizeSearchText(
        [
          q.id,
          q.question,
          q.code ?? "",
          q.explanation,
          q.explanationAr ?? "",
          q.explanationEn ?? "",
          q.hintAr ?? "",
          ...q.options,
        ].join(" ")
      );
      return haystack.includes(query);
    });
  }, [
    questions,
    searchQuery,
    selectedLectures,
    selectedSources,
    selectedMastery,
    masteryState.questions,
  ]);

  const activeFilterCount =
    selectedLectures.length +
    selectedSources.length +
    selectedMastery.length +
    (searchQuery.trim() ? 1 : 0);

  const isPresetMyMistakes =
    selectedLectures.length === 0 &&
    selectedSources.length === 0 &&
    sameStringSet(selectedMastery, ["needs_practice", "difficult"]);

  const isPresetExamReady =
    selectedLectures.length === 0 &&
    selectedMastery.length === 0 &&
    sameStringSet(selectedSources, ["doctor", "past-exam"]);

  const isPresetUnsolved =
    selectedLectures.length === 0 &&
    selectedSources.length === 0 &&
    sameStringSet(selectedMastery, ["unsolved"]);

  const handleClearAllFilters = () => {
    sound.tick();
    setSelectedLectures([]);
    setSelectedSources([]);
    setSelectedMastery([]);
    setSearchQuery("");
  };

  const handleTogglePreset = (
    preset: "mistakes" | "exam-ready" | "unsolved"
  ) => {
    sound.detent();
    if (preset === "mistakes") {
      if (isPresetMyMistakes) {
        setSelectedMastery([]);
      } else {
        setSelectedLectures([]);
        setSelectedSources([]);
        setSelectedMastery(["needs_practice", "difficult"]);
      }
      return;
    }
    if (preset === "exam-ready") {
      if (isPresetExamReady) {
        setSelectedSources([]);
      } else {
        setSelectedLectures([]);
        setSelectedMastery([]);
        setSelectedSources(["doctor", "past-exam"]);
      }
      return;
    }
    if (isPresetUnsolved) {
      setSelectedMastery([]);
    } else {
      setSelectedLectures([]);
      setSelectedSources([]);
      setSelectedMastery(["unsolved"]);
    }
  };

  const bankQuizLaunchCount =
    bankQuizLength === "all"
      ? browserQuestions.length
      : Math.min(bankQuizLength, browserQuestions.length);

  const handleLaunchFilteredBankQuiz = () => {
    if (browserQuestions.length === 0) return;
    sound.thock();
    const ordered = bankQuizShuffle
      ? shuffleArray(browserQuestions)
      : [...browserQuestions];
    const sliced =
      bankQuizLength === "all" ? ordered : ordered.slice(0, bankQuizLength);

    launchNewSession({
      title: `${subject.code} · ${copy.workspace.banks.topViews.bank} (${sliced.length})`,
      mode: "practice",
      qs: sliced,
      timerMinutes: 0,
      shuffleQuestions: false,
      shuffleOptions: bankQuizShuffle,
      filterSnapshot: {
        lectures: selectedLectures,
        sources: selectedSources,
        mastery: selectedMastery,
        ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
      },
    });
  };

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";
  const showFormulaTool = hasFormulaSheet(subject.id);
  const answeredTotal = Object.keys(masteryState.questions).length;
  const masteredTotal = Object.values(masteryState.questions).filter(
    (q) => q.mastery === "mastered"
  ).length;
  const fullMasteryPct =
    questions.length > 0
      ? Math.round((masteredTotal / questions.length) * 100)
      : 0;
  const milestone = getBiteSizedMilestone(
    answeredTotal,
    questions.length,
    fullMasteryPct
  );

  // 1. Active Quiz Runner view
  if (activeSession) {
    return (
      <QuizRunner
        subject={subject}
        lectures={lectures}
        session={activeSession}
        onFinish={(record) => {
          setCompletedResult({ record, sourceSession: activeSession });
          setActiveSession(null);
        }}
        onExit={() => setActiveSession(null)}
      />
    );
  }

  // 2. Dedicated Results Screen view
  if (completedResult) {
    return (
      <QuizResults
        subject={subject}
        lectures={lectures}
        record={completedResult.record}
        questions={questions}
        onDrillMistakes={(wrongQs) => {
          launchNewSession({
            title: copy.workspace.banks.results.drillMistakes(wrongQs.length),
            mode: "practice",
            qs: wrongQs,
            timerMinutes: 0,
            shuffleQuestions: true,
            shuffleOptions: true,
          });
        }}
        onRetake={() => {
          const prev = completedResult.sourceSession;
          const qMap = new Map(questions.map((q) => [q.id, q]));
          const retakeQs = completedResult.record.questionIds
            .map((id) => qMap.get(id))
            .filter((q): q is Question => Boolean(q));
          launchNewSession({
            modelId: completedResult.record.modelId,
            title: completedResult.record.title,
            mode: completedResult.record.mode,
            qs: retakeQs,
            timerMinutes: prev ? Math.round(prev.timerInitialSec / 60) : 0,
            shuffleQuestions: false,
            shuffleOptions: true,
          });
        }}
        onBackToStudio={() => setCompletedResult(null)}
      />
    );
  }

  // 3. Empty bank guard
  if (!questions.length) {
    return (
      <div className="surface-card rounded-2xl p-8 sm:p-10 text-center">
        <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
          <ClipboardCheck className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <p className="mt-4 text-[14.5px] text-[var(--text-secondary)]">
          {copy.workspace.banks.models.emptyBank}
        </p>
      </div>
    );
  }

  const pillClass = (active: boolean) =>
    `h-8 rounded-full border px-3 text-[12px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer whitespace-nowrap ${
      active
        ? "bg-[var(--accent-soft)] border-[var(--accent-border)] text-[var(--accent)]"
        : "bg-[var(--surface-subtle)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
    }`;

  return (
    <div className="space-y-6">
      {/* Unfinished Quiz Autosave Banner (<7 days old) */}
      {savedDraft && (
        <div className="no-print rounded-[16px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-[13px] font-medium text-[var(--text-primary)] tabular-nums">
            {copy.workspace.banks.browser.draftBannerTitle(
              Object.keys(savedDraft.answers).length,
              savedDraft.questionIds.length
            )}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleResumeDraft(savedDraft)}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-3.5 text-[12px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <Play
                className="h-3 w-3 fill-current rtl:rotate-180"
                strokeWidth={1.6}
              />
              <span>{copy.workspace.banks.browser.draftResumeBtn}</span>
            </button>
            <button
              type="button"
              onClick={handleDiscardDraft}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-transparent hover:bg-[var(--surface-subtle)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <Trash2 className="h-3 w-3" strokeWidth={1.6} />
              <span>{copy.workspace.banks.browser.draftDiscardBtn}</span>
            </button>
          </div>
        </div>
      )}

      {/* 10-Min Smart Session One-Tap Header Banner */}
      <div className="no-print">
        <SmartSessionBanner
          subject={subject}
          questions={questions}
          onStart={handleLaunchSmartSession}
          compact
        />
      </div>

      {/* Practice Top-Level Switcher: Question Bank | Exam Studio + Rapid-Fire & Formulas */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="overflow-x-auto max-w-full">
            <SegmentedControl<PracticeTopView>
              options={topViewOptions}
              value={topView}
              onChange={setTopView}
              ariaLabel={copy.workspace.tabs.practice}
              size="sm"
            />
          </div>

          <button
            type="button"
            onClick={handleLaunchRapidFireSession}
            className="inline-flex h-[34px] items-center gap-1.5 rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--btn-primary-bg)] text-[var(--text-primary)] hover:text-[var(--btn-primary-fg)] px-3 text-[12px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
          >
            <Zap className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
            <span>{copy.workspace.banks.rapidFireBtn}</span>
          </button>

          <span className="inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 px-3 text-[11.5px] font-medium text-[var(--text-secondary)]">
            <ShieldCheck
              className="h-3.5 w-3.5 shrink-0 text-[var(--text-primary)]"
              strokeWidth={1.6}
            />
            <span>{copy.workspace.banks.browser.verifiedSourcesBadge}</span>
          </span>

          {showFormulaTool && (
            <button
              type="button"
              onClick={() => {
                sound.bloom(true);
                setFormulaDrawerOpen(true);
              }}
              className="inline-flex h-[34px] items-center gap-1.5 rounded-[12px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <FunctionSquare className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
              <span>{copy.workspace.banks.formulasBtn}</span>
            </button>
          )}
        </div>

        {topView === "studio" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <SegmentedControl<StudioSubView>
              options={studioSubViewOptions}
              value={studioView}
              onChange={setStudioView}
              ariaLabel={copy.workspace.banks.topViews.studio}
              size="sm"
            />
            {studioView === "models" && (
              <>
                <SegmentedControl<QuizSessionMode>
                  options={modelModeOptions}
                  value={modelMode}
                  onChange={setModelMode}
                  ariaLabel={copy.workspace.banks.models.modeLabel}
                  size="sm"
                />
                <button
                  type="button"
                  onClick={() => {
                    sound.toggle(!showMatrix);
                    setShowMatrix((v) => !v);
                  }}
                  className="inline-flex h-[34px] items-center gap-1.5 rounded-[12px] surface-card hover:border-[var(--border-strong)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <Table2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>
                    {showMatrix
                      ? copy.workspace.banks.models.hideMatrixBtn
                      : copy.workspace.banks.models.coverageMatrixBtn}
                  </span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Quiet Bite-Sized Milestone Strip (Softens early progress like 5/169 -> 5/10 to first milestone) */}
      {milestone.isEarly && (
        <div className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <span className="text-[12px] font-medium text-[var(--text-secondary)] tabular-nums">
            {answeredTotal === 0
              ? copy.workspace.banks.milestoneStripStart(milestone.target)
              : copy.workspace.banks.milestoneStripProgress(
                  milestone.current,
                  milestone.target,
                  milestone.total
                )}
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-28 h-1 rounded-full recessed-well overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--text-primary)] transition-[width] duration-300"
                style={{ width: `${milestone.barPercent}%` }}
              />
            </div>
            <span
              dir="ltr"
              className="font-mono text-[11px] font-medium text-[var(--text-tertiary)] tabular-nums"
            >
              {milestone.current}/{milestone.target}
            </span>
          </div>
        </div>
      )}

      {/* ===================================================================
          EXAM STUDIO -> EXAM MODELS + LECTURE COVERAGE MATRIX
         =================================================================== */}
      {topView === "studio" && studioView === "models" && (
        <div className="space-y-5">
          <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
            {copy.workspace.banks.models.subtitle}
          </p>

          {/* Toggleable Lecture Coverage Matrix */}
          {showMatrix && (
            <div className="surface-card rounded-2xl p-5 sm:p-6 overflow-x-auto">
              <h3 className="text-[13px] font-semibold text-[var(--text-secondary)] mb-4">
                {copy.workspace.banks.models.matrixTitle}
              </h3>
              <table className="w-full border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-[12px] text-[var(--text-tertiary)]">
                    <th className="py-2.5 pe-4 text-start font-medium">
                      {copy.workspace.banks.models.lectureCol}
                    </th>
                    {models.map((m) => (
                      <th
                        key={m.id}
                        dir="ltr"
                        className="py-2.5 px-3 text-center font-mono font-medium tabular-nums"
                      >
                        {m.code}
                      </th>
                    ))}
                    <th className="py-2.5 ps-3 text-end font-medium">
                      {copy.workspace.banks.models.totalCol}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {lectures.map((lec) => {
                    const rowTotal = models.reduce(
                      (sum, m) => sum + (m.lectureBreakdown[lec.id] ?? 0),
                      0
                    );
                    return (
                      <tr key={lec.id}>
                        <td
                          dir={contentDir}
                          lang={subject.lang}
                          className="py-3 pe-4 font-medium text-[var(--text-primary)] text-start"
                        >
                          <span
                            dir="ltr"
                            className="me-2 font-mono text-[11.5px] text-[var(--text-tertiary)] tabular-nums"
                          >
                            {String(lec.number).padStart(2, "0")}
                          </span>
                          <span>{lec.title}</span>
                        </td>
                        {models.map((m) => (
                          <td
                            key={m.id}
                            dir="ltr"
                            className="py-3 px-3 text-center font-mono tabular-nums text-[var(--text-secondary)]"
                          >
                            {m.lectureBreakdown[lec.id] ?? 0}
                          </td>
                        ))}
                        <td
                          dir="ltr"
                          className="py-3 ps-3 text-end font-mono font-semibold tabular-nums text-[var(--text-primary)]"
                        >
                          {rowTotal}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Balanced Exam Model Cards (Dynamic Symmetric Grid) */}
          <div
            className={`grid gap-5 ${
              models.length === 1
                ? "grid-cols-1 max-w-xl"
                : models.length === 2 || models.length === 4
                  ? "grid-cols-1 md:grid-cols-2"
                  : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3"
            }`}
          >
            {models.map((model) => {
              const saved = masteryState.quizProgress[model.id];
              const lastAttempt = masteryState.history.find(
                (h) => h.modelId === model.id
              );

              const status: "in-progress" | "completed" | "not-started" = saved
                ? "in-progress"
                : lastAttempt
                  ? "completed"
                  : "not-started";

              const answeredInSaved = saved
                ? Object.keys(saved.answers).length
                : 0;

              return (
                <SpecularCard
                  key={model.id}
                  as="article"
                  className="rounded-2xl p-6 flex flex-col justify-between gap-5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="font-mono text-[11.5px] font-medium text-[var(--text-tertiary)] tabular-nums"
                      >
                        {model.code}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums ${
                          status === "completed"
                            ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                            : status === "in-progress"
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
                        }`}
                      >
                        {status === "completed" && lastAttempt
                          ? copy.workspace.banks.models.completed(
                              lastAttempt.accuracy
                            )
                          : status === "in-progress"
                            ? copy.workspace.banks.models.inProgress
                            : copy.workspace.banks.models.notStarted}
                      </span>
                    </div>

                    <h3 className="mt-3 text-[18px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
                      {copy.workspace.banks.models.modelTitle(model.index)}
                    </h3>

                    <p className="mt-1 text-[13px] text-[var(--text-secondary)] tabular-nums">
                      {copy.workspace.banks.models.questionsCount(
                        model.questions.length
                      )}
                      {status === "in-progress" && (
                        <>
                          {" · "}
                          {copy.workspace.banks.models.progressMeta(
                            answeredInSaved,
                            model.questions.length
                          )}
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 pt-4 border-t border-[var(--border-hairline)]">
                    {status === "in-progress" ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStartModel(model, false)}
                          className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{copy.workspace.banks.models.resumeModel}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartModel(model, true)}
                          title={copy.workspace.banks.models.retakeModel}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </>
                    ) : status === "completed" && lastAttempt ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleStartModel(model, true)}
                          className="flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
                        >
                          <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                          <span>{copy.workspace.banks.models.retakeModel}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setCompletedResult({ record: lastAttempt })
                          }
                          className="inline-flex h-9 items-center justify-center rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          {copy.workspace.banks.models.reviewLast}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleStartModel(model, true)}
                        className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
                      >
                        <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
                        <span>{copy.workspace.banks.models.startModel}</span>
                      </button>
                    )}
                  </div>
                </SpecularCard>
              );
            })}
          </div>
        </div>
      )}

      {/* ===================================================================
          EXAM STUDIO -> CUSTOM SESSION BUILDER
         =================================================================== */}
      {topView === "studio" && studioView === "builder" && (
        <SpecularCard as="section" className="rounded-2xl p-6 sm:p-8 max-w-3xl space-y-6">
          <div>
            <h2 className="text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
              {copy.workspace.banks.builder.title}
            </h2>
            <p className="mt-1 text-[13.5px] text-[var(--text-secondary)]">
              {copy.workspace.banks.builder.subtitle}
            </p>
          </div>

          {/* Mode Selector */}
          <div className="space-y-2.5">
            <label className="block text-[12.5px] font-semibold text-[var(--text-secondary)]">
              {copy.workspace.banks.builder.modeLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(["practice", "exam"] as const).map((modeVal) => {
                const active = builderMode === modeVal;
                return (
                  <button
                    key={modeVal}
                    type="button"
                    onClick={() => {
                      setBuilderMode(modeVal);
                      if (modeVal === "exam" && builderTimer === 0) {
                        setBuilderTimer(15);
                      }
                    }}
                    className={`rounded-xl border p-4 text-start transition-colors duration-200 active:scale-[0.99] cursor-pointer ${
                      active
                        ? "bg-[var(--accent-soft)] border-[var(--accent-border)]"
                        : "bg-[var(--surface-subtle)]/55 border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div
                      className={`text-[14px] font-semibold ${
                        active
                          ? "text-[var(--accent)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {modeVal === "practice"
                        ? copy.workspace.banks.builder.practiceMode
                        : copy.workspace.banks.builder.examMode}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                      {modeVal === "practice"
                        ? copy.workspace.banks.builder.practiceDesc
                        : copy.workspace.banks.builder.examDesc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scope Pills */}
          <div className="space-y-2.5">
            <label className="block text-[12.5px] font-semibold text-[var(--text-secondary)]">
              {copy.workspace.banks.builder.scopeLabel}
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setBuilderScope("all")}
                className={pillClass(builderScope === "all")}
              >
                {copy.workspace.banks.builder.scopeAll}
              </button>

              {lectures.map((lec) => {
                const val: BuilderScope = `lec:${lec.id}`;
                return (
                  <button
                    key={lec.id}
                    type="button"
                    onClick={() => setBuilderScope(val)}
                    className={pillClass(builderScope === val)}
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
                onClick={() => setBuilderScope("mcq")}
                className={pillClass(builderScope === "mcq")}
              >
                {copy.workspace.banks.builder.scopeMcq}
              </button>
              <button
                type="button"
                onClick={() => setBuilderScope("tf")}
                className={pillClass(builderScope === "tf")}
              >
                {copy.workspace.banks.builder.scopeTf}
              </button>
              <button
                type="button"
                onClick={() => setBuilderScope("doctor")}
                className={pillClass(builderScope === "doctor")}
              >
                {copy.workspace.banks.builder.scopeDoctor}
              </button>
              <button
                type="button"
                onClick={() => setBuilderScope("mistakes")}
                className={pillClass(builderScope === "mistakes")}
              >
                {copy.workspace.banks.builder.scopeMistakes}
              </button>
              <button
                type="button"
                onClick={() => setBuilderScope("bookmarked")}
                className={pillClass(builderScope === "bookmarked")}
              >
                {copy.workspace.banks.builder.scopeBookmarked}
              </button>
              <button
                type="button"
                onClick={() => setBuilderScope("unsolved")}
                className={pillClass(builderScope === "unsolved")}
              >
                {copy.workspace.banks.builder.scopeUnsolved}
              </button>
            </div>
          </div>

          {/* Count & Timer */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <label className="block text-[12.5px] font-semibold text-[var(--text-secondary)]">
                {copy.workspace.banks.builder.countLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {([10, 20, 30, 50, "all"] as const).map((cnt) => (
                  <button
                    key={String(cnt)}
                    type="button"
                    onClick={() => setBuilderCount(cnt)}
                    className={`${pillClass(builderCount === cnt)} tabular-nums`}
                  >
                    {cnt === "all" ? (
                      copy.workspace.banks.builder.countAll
                    ) : (
                      <span dir="ltr" className="font-mono">
                        {cnt}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block text-[12.5px] font-semibold text-[var(--text-secondary)]">
                {copy.workspace.banks.builder.timerLabel}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {([0, 15, 30, 60] as const).map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => setBuilderTimer(mins)}
                    className={`${pillClass(builderTimer === mins)} tabular-nums`}
                  >
                    {mins === 0
                      ? copy.workspace.banks.builder.timerNone
                      : copy.workspace.banks.builder.minutesShort(mins)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Randomization Toggles */}
          <div className="rounded-xl bg-[var(--surface-subtle)]/60 p-4 space-y-3">
            <ToggleSwitch
              id="toggle-shuffle-q"
              checked={shuffleQ}
              onChange={setShuffleQ}
              label={copy.workspace.banks.builder.shuffleQuestions}
            />
            <div className="h-px bg-[var(--border-hairline)]" />
            <ToggleSwitch
              id="toggle-shuffle-o"
              checked={shuffleO}
              onChange={setShuffleO}
              label={copy.workspace.banks.builder.shuffleOptions}
            />
          </div>

          {/* Launch Bar */}
          <div className="pt-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[13px] font-medium text-[var(--text-primary)] tabular-nums">
                {copy.workspace.banks.builder.matchingCount(builderPool.length)}
              </p>
              {builderPool.length === 0 && (
                <p className="mt-0.5 text-[12px] text-[var(--text-tertiary)]">
                  {copy.workspace.banks.builder.noMatchHint}
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={builderPool.length === 0}
              onClick={handleStartCustomSession}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-6 text-[13.5px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.985] cursor-pointer"
            >
              <Play className="h-4 w-4" strokeWidth={1.6} />
              <span>{copy.workspace.banks.builder.startSession}</span>
            </button>
          </div>
        </SpecularCard>
      )}

      {/* ===================================================================
          QUESTION BANK (SEARCHABLE BANK BROWSER)
         =================================================================== */}
      {topView === "bank" && (
        <div className="space-y-4 sm:space-y-5">
          {/* Mobile (<768px) Sticky Utility Strip: [Search] + [Filters (N)] + [Start Quiz (N)] */}
          <div className="md:hidden sticky top-[56px] z-30 -mx-4 px-4 py-2.5 bg-[var(--bg-canvas)]/92 backdrop-blur-xl border-b border-[var(--border-hairline)] space-y-2 no-print">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={copy.workspace.banks.browser.searchPlaceholder}
                className="h-10 w-full rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] ps-10 pe-9 text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={copy.workspace.banks.browser.clearSearch}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.bloom(true);
                  setMobileFilterOpen(true);
                }}
                className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[12.5px] font-medium tabular-nums transition-colors active:scale-[0.985] cursor-pointer ${
                  activeFilterCount > 0
                    ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{uiLang === "ar" ? "الفلاتر" : "Filters"}</span>
                {activeFilterCount > 0 && (
                  <span
                    dir="ltr"
                    className="inline-flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[var(--accent)] px-1 font-mono text-[10.5px] font-semibold text-white"
                  >
                    {activeFilterCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                disabled={bankQuizLaunchCount === 0}
                onClick={handleLaunchFilteredBankQuiz}
                className={`flex-1 inline-flex h-10 items-center justify-center gap-1.5 rounded-full px-4 text-[13px] font-medium tabular-nums transition-colors ${
                  bankQuizLaunchCount === 0
                    ? "bg-[var(--surface-subtle)] text-[var(--text-tertiary)] cursor-not-allowed"
                    : "bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] active:scale-[0.985] cursor-pointer"
                }`}
              >
                <Play
                  className="h-3.5 w-3.5 fill-current rtl:rotate-180"
                  strokeWidth={1.6}
                />
                <span>
                  {copy.workspace.banks.browser.startQuizCta(
                    bankQuizLaunchCount
                  )}
                </span>
              </button>
            </div>
          </div>

          {/* Mobile (<768px) Filter Bottom-Sheet Drawer */}
          {mobileFilterOpen && (
            <ModalPortal>
              <div
                role="dialog"
                aria-modal="true"
                aria-label={uiLang === "ar" ? "فلاتر بنك الأسئلة" : "Question Bank Filters"}
                className="md:hidden fixed inset-0 z-50 flex items-end bg-black/25 dark:bg-black/70 backdrop-blur-xs no-print"
                onClick={() => setMobileFilterOpen(false)}
              >
              <div
                className="w-full max-h-[85dvh] rounded-t-[24px] bg-[var(--surface-elevated)] border-t border-[var(--border-strong)] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Drag Handle + Header */}
                <div className="pt-2.5 pb-3 px-5 border-b border-[var(--border-hairline)] shrink-0">
                  <div className="mx-auto mb-2.5 h-1 w-10 rounded-full bg-[var(--border-strong)]" />
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-[var(--text-primary)]">
                      {uiLang === "ar" ? "تصفية الأسئلة" : "Filter Questions"}
                    </h3>
                    <div className="flex items-center gap-2">
                      {activeFilterCount > 0 && (
                        <button
                          type="button"
                          onClick={handleClearAllFilters}
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
                        >
                          <span>{copy.workspace.banks.browser.clearFilters}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setMobileFilterOpen(false)}
                        aria-label="Close"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-subtle)] text-[var(--text-secondary)] cursor-pointer"
                      >
                        <X className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Scrollable Sheet Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
                  {/* Smart Presets */}
                  <div className="space-y-2">
                    <div className="text-[11.5px] font-semibold text-[var(--text-tertiary)]">
                      {uiLang === "ar" ? "اختصارات سريعة" : "Smart Presets"}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePreset("mistakes")}
                        className={pillClass(isPresetMyMistakes)}
                      >
                        {copy.workspace.banks.browser.presetMyMistakes}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePreset("exam-ready")}
                        className={pillClass(isPresetExamReady)}
                      >
                        {copy.workspace.banks.browser.presetExamReady}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTogglePreset("unsolved")}
                        className={pillClass(isPresetUnsolved)}
                      >
                        {copy.workspace.banks.browser.presetUnsolved}
                      </button>
                    </div>
                  </div>

                  {/* Lectures */}
                  <div className="space-y-2">
                    <div className="text-[11.5px] font-semibold text-[var(--text-tertiary)]">
                      {copy.workspace.banks.browser.allLectures}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.tick();
                          setSelectedLectures([]);
                        }}
                        className={pillClass(selectedLectures.length === 0)}
                      >
                        {copy.workspace.banks.browser.allLectures}
                      </button>
                      {lectures.map((lec) => (
                        <button
                          key={lec.id}
                          type="button"
                          aria-pressed={selectedLectures.includes(lec.id)}
                          onClick={() => {
                            sound.tick();
                            setSelectedLectures((prev) =>
                              toggleArrayItem(prev, lec.id)
                            );
                          }}
                          className={pillClass(selectedLectures.includes(lec.id))}
                        >
                          {copy.workspace.banks.builder.lecturePrefix}{" "}
                          <span dir="ltr" className="font-mono tabular-nums">
                            {lec.number}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sources */}
                  <div className="space-y-2">
                    <div className="text-[11.5px] font-semibold text-[var(--text-tertiary)]">
                      {copy.workspace.banks.browser.allSources}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.tick();
                          setSelectedSources([]);
                        }}
                        className={pillClass(selectedSources.length === 0)}
                      >
                        {copy.workspace.banks.browser.allSources}
                      </button>
                      {(
                        [
                          "doctor",
                          "past-exam",
                          "lab-assignment",
                          "lecture",
                        ] as const
                      ).map((src) => (
                        <button
                          key={src}
                          type="button"
                          aria-pressed={selectedSources.includes(src)}
                          onClick={() => {
                            sound.tick();
                            setSelectedSources((prev) =>
                              toggleArrayItem(prev, src)
                            );
                          }}
                          className={pillClass(selectedSources.includes(src))}
                        >
                          {copy.workspace.banks.badges[src]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Mastery Status */}
                  <div className="space-y-2">
                    <div className="text-[11.5px] font-semibold text-[var(--text-tertiary)]">
                      {copy.workspace.banks.browser.allMastery}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          sound.tick();
                          setSelectedMastery([]);
                        }}
                        className={pillClass(selectedMastery.length === 0)}
                      >
                        {copy.workspace.banks.browser.allMastery}
                      </button>
                      {(
                        [
                          ["mastered", copy.workspace.banks.browser.masteryMastered],
                          [
                            "improving",
                            copy.workspace.banks.browser.masteryImproving,
                          ],
                          [
                            "needs_practice",
                            copy.workspace.banks.browser.masteryNeedsPractice,
                          ],
                          ["unsolved", copy.workspace.banks.browser.masteryUnsolved],
                          [
                            "difficult",
                            copy.workspace.banks.browser.masteryDifficult,
                          ],
                        ] as const
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          aria-pressed={selectedMastery.includes(val)}
                          onClick={() => {
                            sound.tick();
                            setSelectedMastery((prev) =>
                              toggleArrayItem(prev, val)
                            );
                          }}
                          className={pillClass(selectedMastery.includes(val))}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Explanation Language (مصري | EN) + Quiz Options */}
                  <div className="rounded-xl bg-[var(--surface-subtle)]/70 p-3.5 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
                        {copy.workspace.banks.browser.explanationLabel}
                      </span>
                      <div
                        dir="ltr"
                        role="group"
                        className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-0.5 text-[11.5px] font-medium"
                      >
                        <button
                          type="button"
                          onClick={() => setExplanationLang("ar")}
                          className={`h-7 rounded-full px-3 transition-colors cursor-pointer ${
                            explanationLang === "ar"
                              ? "bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {copy.workspace.banks.browser.explanationMasriLabel}
                        </button>
                        <button
                          type="button"
                          onClick={() => setExplanationLang("en")}
                          className={`h-7 rounded-full px-3 transition-colors cursor-pointer ${
                            explanationLang === "en"
                              ? "bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          {copy.workspace.banks.browser.explanationEnLabel}
                        </button>
                      </div>
                    </div>

                    <div className="h-px bg-[var(--border-hairline)]" />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-medium text-[var(--text-primary)]">
                        {copy.workspace.banks.builder.countLabel}
                      </span>
                      <div
                        dir="ltr"
                        className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-0.5 text-[11.5px] font-medium tabular-nums"
                      >
                        {([10, 20, "all"] as const).map((len) => (
                          <button
                            key={String(len)}
                            type="button"
                            onClick={() => {
                              sound.tick();
                              setBankQuizLength(len);
                            }}
                            className={`h-7 rounded-full px-2.5 transition-colors cursor-pointer ${
                              bankQuizLength === len
                                ? "bg-[var(--accent-soft)] text-[var(--accent-fg,var(--accent))]"
                                : "text-[var(--text-secondary)]"
                            }`}
                          >
                            {len === "all"
                              ? copy.workspace.banks.browser.lengthAll
                              : len}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="h-px bg-[var(--border-hairline)]" />

                    <ToggleSwitch
                      id="mobile-browser-shuffle"
                      checked={bankQuizShuffle}
                      onChange={setBankQuizShuffle}
                      label={copy.workspace.banks.browser.shuffleToggle}
                    />
                    <ToggleSwitch
                      id="mobile-browser-answers"
                      checked={showAnswers}
                      onChange={setShowAnswers}
                      label={copy.workspace.banks.browser.showAnswers}
                    />
                    <ToggleSwitch
                      id="mobile-browser-exp"
                      checked={showExplanations}
                      onChange={setShowExplanations}
                      label={copy.workspace.banks.browser.showExplanations}
                    />
                  </div>
                </div>

                {/* Pinned Bottom CTA */}
                <div className="px-5 py-3.5 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-[var(--border-hairline)] bg-[var(--surface-elevated)] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.thock();
                      setMobileFilterOpen(false);
                    }}
                    className="w-full h-11 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[13.5px] font-semibold tabular-nums transition-colors active:scale-[0.985] cursor-pointer"
                  >
                    {uiLang === "ar"
                      ? `عرض ${browserQuestions.length} سؤال`
                      : `Show ${browserQuestions.length} Questions`}
                  </button>
                </div>
              </div>
              </div>
            </ModalPortal>
          )}

          {/* Desktop (md+) Search & Filters Panel */}
          <div className="hidden md:block surface-card rounded-2xl p-5 space-y-4 no-print">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-tertiary)]"
                  strokeWidth={1.6}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={copy.workspace.banks.browser.searchPlaceholder}
                  className="h-10 w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] ps-10 pe-9 text-[16px] sm:text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={copy.workspace.banks.browser.clearSearch}
                    className="absolute end-2.5 top-1/2 -translate-y-1/2 inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                  </button>
                )}
              </div>

              {/* Persistent Global مصري | EN Explanation Toggle */}
              <div
                dir="ltr"
                role="group"
                aria-label={copy.workspace.banks.browser.explanationLabel}
                className="inline-flex h-10 shrink-0 items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-1 text-[12px] font-medium"
              >
                <button
                  type="button"
                  onClick={() => setExplanationLang("ar")}
                  className={`h-8 rounded-lg px-3 transition-colors cursor-pointer ${
                    explanationLang === "ar"
                      ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {copy.workspace.banks.browser.explanationMasriLabel}
                </button>
                <button
                  type="button"
                  onClick={() => setExplanationLang("en")}
                  className={`h-8 rounded-lg px-3 transition-colors cursor-pointer ${
                    explanationLang === "en"
                      ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {copy.workspace.banks.browser.explanationEnLabel}
                </button>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-strong)] hover:bg-[var(--surface-subtle)] px-4 text-[13px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
              >
                <FileDown className="h-4 w-4" strokeWidth={1.6} />
                <span>{copy.workspace.banks.browser.printPdf}</span>
              </button>
            </div>

            {/* One-Tap Smart Presets + Clear Filters */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleTogglePreset("mistakes")}
                  className={pillClass(isPresetMyMistakes)}
                >
                  {copy.workspace.banks.browser.presetMyMistakes}
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePreset("exam-ready")}
                  className={pillClass(isPresetExamReady)}
                >
                  {copy.workspace.banks.browser.presetExamReady}
                </button>
                <button
                  type="button"
                  onClick={() => handleTogglePreset("unsolved")}
                  className={pillClass(isPresetUnsolved)}
                >
                  {copy.workspace.banks.browser.presetUnsolved}
                </button>
                {subject.id === "cse014" && (
                  <a
                    href="#cse014-coding-essays"
                    onClick={() => sound.tick()}
                    className="inline-flex h-8 items-center rounded-full border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                  >
                    {copy.workspace.banks.browser.essaysHeading} ↓
                  </a>
                )}
                {bundle.writtenProblems && bundle.writtenProblems.length > 0 && (
                  <a
                    href="#subject-written-problems"
                    onClick={() => sound.tick()}
                    className="inline-flex h-8 items-center rounded-full border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--surface-elevated)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors tabular-nums"
                  >
                    {uiLang === "ar"
                      ? `المسائل المقالية (${bundle.writtenProblems.length}) ↓`
                      : `Written Problems (${bundle.writtenProblems.length}) ↓`}
                  </a>
                )}
              </div>

              {activeFilterCount >= 2 && (
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.banks.browser.clearFilters}</span>
                </button>
              )}
            </div>

            {/* Multi-Select Filter Pills (OR within group, AND across groups) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setSelectedLectures([]);
                  }}
                  className={pillClass(selectedLectures.length === 0)}
                >
                  {copy.workspace.banks.browser.allLectures}
                </button>
                {lectures.map((lec) => (
                  <button
                    key={lec.id}
                    type="button"
                    aria-pressed={selectedLectures.includes(lec.id)}
                    onClick={() => {
                      sound.tick();
                      setSelectedLectures((prev) =>
                        toggleArrayItem(prev, lec.id)
                      );
                    }}
                    className={pillClass(selectedLectures.includes(lec.id))}
                  >
                    {copy.workspace.banks.builder.lecturePrefix}{" "}
                    <span dir="ltr" className="font-mono tabular-nums">
                      {lec.number}
                    </span>
                  </button>
                ))}

              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setSelectedSources([]);
                  }}
                  className={pillClass(selectedSources.length === 0)}
                >
                  {copy.workspace.banks.browser.allSources}
                </button>
                {(
                  [
                    "doctor",
                    "past-exam",
                    "lab-assignment",
                    "lecture",
                  ] as const
                ).map((src) => (
                  <button
                    key={src}
                    type="button"
                    aria-pressed={selectedSources.includes(src)}
                    onClick={() => {
                      sound.tick();
                      setSelectedSources((prev) => toggleArrayItem(prev, src));
                    }}
                    className={pillClass(selectedSources.includes(src))}
                  >
                    {copy.workspace.banks.badges[src]}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.tick();
                      setSelectedMastery([]);
                    }}
                    className={pillClass(selectedMastery.length === 0)}
                  >
                    {copy.workspace.banks.browser.allMastery}
                  </button>
                  {(
                    [
                      ["mastered", copy.workspace.banks.browser.masteryMastered],
                      [
                        "improving",
                        copy.workspace.banks.browser.masteryImproving,
                      ],
                      [
                        "needs_practice",
                        copy.workspace.banks.browser.masteryNeedsPractice,
                      ],
                      ["unsolved", copy.workspace.banks.browser.masteryUnsolved],
                      [
                        "difficult",
                        copy.workspace.banks.browser.masteryDifficult,
                      ],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={selectedMastery.includes(val)}
                      onClick={() => {
                        sound.tick();
                        setSelectedMastery((prev) =>
                          toggleArrayItem(prev, val)
                        );
                      }}
                      className={pillClass(selectedMastery.includes(val))}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-5">
                  <ToggleSwitch
                    id="browser-show-answers"
                    checked={showAnswers}
                    onChange={setShowAnswers}
                    label={copy.workspace.banks.browser.showAnswers}
                  />
                  <ToggleSwitch
                    id="browser-show-exp"
                    checked={showExplanations}
                    onChange={setShowExplanations}
                    label={copy.workspace.banks.browser.showExplanations}
                  />
                </div>
              </div>
            </div>

            {/* Live Count + Custom Quiz Launcher (Length: 10/20/All + Shuffle + Start Quiz (N)) */}
            <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
              <div className="text-[12px] text-[var(--text-tertiary)] tabular-nums">
                {copy.workspace.banks.browser.showingCount(
                  browserQuestions.length,
                  questions.length
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div
                  dir="ltr"
                  role="group"
                  aria-label={copy.workspace.banks.builder.countLabel}
                  className="inline-flex items-center rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5 text-[11.5px] font-medium tabular-nums"
                >
                  {([10, 20, "all"] as const).map((len) => (
                    <button
                      key={String(len)}
                      type="button"
                      onClick={() => {
                        sound.tick();
                        setBankQuizLength(len);
                      }}
                      className={`h-7 rounded-full px-2.5 transition-colors cursor-pointer ${
                        bankQuizLength === len
                          ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {len === "all"
                        ? copy.workspace.banks.browser.lengthAll
                        : len}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  aria-pressed={bankQuizShuffle}
                  onClick={() => {
                    sound.toggle(!bankQuizShuffle);
                    setBankQuizShuffle((prev) => !prev);
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[12px] font-medium transition-colors cursor-pointer ${
                    bankQuizShuffle
                      ? "border-[var(--border-strong)] bg-[var(--surface-elevated)] text-[var(--text-primary)]"
                      : "border-[var(--border-hairline)] bg-transparent text-[var(--text-tertiary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.banks.browser.shuffleToggle}</span>
                </button>

                <button
                  type="button"
                  disabled={bankQuizLaunchCount === 0}
                  onClick={handleLaunchFilteredBankQuiz}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-full px-4 text-[12.5px] font-medium tabular-nums transition-colors ${
                    bankQuizLaunchCount === 0
                      ? "bg-[var(--surface-subtle)] text-[var(--text-tertiary)] cursor-not-allowed"
                      : "bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] active:scale-[0.985] cursor-pointer"
                  }`}
                >
                  <Play
                    className="h-3.5 w-3.5 fill-current rtl:rotate-180"
                    strokeWidth={1.6}
                  />
                  <span>
                    {copy.workspace.banks.browser.startQuizCta(
                      bankQuizLaunchCount
                    )}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Question List */}
          {browserQuestions.length > 0 ? (
            <div className="space-y-4">
              {browserQuestions.map((q) => {
                const lec = lectureMap.get(q.lectureId);
                const rec = masteryState.questions[q.id];
                const isBookmarked = bookmarkSet.has(q.id);

                return (
                  <SpecularCard
                    key={q.id}
                    as="article"
                    className="rounded-2xl p-5 sm:p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          dir="ltr"
                          className="font-mono font-medium tabular-nums text-[var(--text-tertiary)]"
                        >
                          {q.id}
                        </span>
                        {lec && (
                          <span
                            dir={contentDir}
                            lang={subject.lang}
                            className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[var(--text-secondary)]"
                          >
                            {lec.title}
                          </span>
                        )}
                        <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 font-medium text-[var(--text-secondary)]">
                          {copy.workspace.banks.badges[q.sourceBadge]}
                        </span>
                        {rec && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 font-medium ${
                              rec.mastery === "mastered"
                                ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                                : rec.mastery === "improving"
                                  ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                                  : "bg-[var(--status-wrong-bg)] text-[var(--status-wrong)]"
                            }`}
                          >
                            {rec.mastery === "mastered"
                              ? copy.workspace.banks.browser.masteryMastered
                              : rec.mastery === "improving"
                                ? copy.workspace.banks.browser.masteryImproving
                                : copy.workspace.banks.browser
                                    .masteryNeedsPractice}
                          </span>
                        )}
                        {rec?.isDifficult && (
                          <span className="rounded-full bg-[var(--status-warning-bg)] px-2.5 py-0.5 font-medium text-[var(--status-warning)]">
                            {copy.workspace.banks.badges.difficult}
                          </span>
                        )}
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
                            const nowBm = toggleBookmark(subject.id, q.id);
                            showToast(
                              nowBm
                                ? copy.workspace.banks.runner.bookmarkAddedToast
                                : copy.workspace.banks.runner
                                    .bookmarkRemovedToast
                            );
                          }}
                          className={`inline-flex h-7 items-center gap-1 rounded-lg px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                            isBookmarked
                              ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                              : "bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                          }`}
                        >
                          <Bookmark className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            openReportModal(`${subject.code} · ${q.id}`)
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-lg bg-[var(--surface-subtle)] px-2.5 text-[11.5px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                        >
                          <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>

                    <div
                      dir={contentDir}
                      lang={subject.lang}
                      className="space-y-3 text-start"
                    >
                      {q.conflictNote && (
                        <div className="rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-3 flex items-start gap-2 text-[12.5px] leading-relaxed">
                          <AlertTriangle
                            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--status-warning)]"
                            strokeWidth={1.6}
                          />
                          <span className="text-[var(--text-primary)]">
                            <strong className="text-[var(--status-warning)] me-1">
                              {copy.workspace.banks.badges.conflictTitle}:
                            </strong>
                            <RichText text={q.conflictNote} />
                          </span>
                        </div>
                      )}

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

                      {q.imageUrl && (
                        <QuestionFigure
                          imageUrl={q.imageUrl}
                          imageAlt={q.imageAlt ?? q.question}
                        />
                      )}

                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                        {q.options.map((opt) => {
                          const isAnswer =
                            showAnswers && opt === q.correctAnswerText;
                          return (
                            <li
                              key={opt}
                              className={`rounded-xl border px-3.5 py-2.5 text-[13.5px] flex items-center justify-between gap-2 ${
                                isAnswer
                                  ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--text-primary)] font-medium"
                                  : "bg-[var(--surface-subtle)]/50 border-[var(--border-hairline)] text-[var(--text-secondary)]"
                              }`}
                            >
                              <span>
                                <RichText text={opt} />
                              </span>
                              {isAnswer && (
                                <CheckCircle2
                                  className="h-4 w-4 shrink-0 text-[var(--status-correct)]"
                                  strokeWidth={1.8}
                                />
                              )}
                            </li>
                          );
                        })}
                      </ul>

                      {showExplanations && (
                        <div className="w-full rounded-xl bg-[var(--surface-subtle)]/65 p-3.5">
                          <QuestionExplanation
                            question={q}
                            fallbackDir={contentDir}
                            fallbackLang={subject.lang}
                            showLabel
                          />
                        </div>
                      )}
                    </div>
                  </SpecularCard>
                );
              })}
            </div>
          ) : (
            <div className="surface-card rounded-2xl p-10 text-center text-[13.5px] text-[var(--text-secondary)]">
              {copy.workspace.banks.browser.noResults}
            </div>
          )}

          {/* CSE014 Verified Coding Essays Section */}
          {subject.id === "cse014" && (
            <div id="cse014-coding-essays" className="scroll-mt-20 pt-4">
              <CodingEssayCards />
            </div>
          )}

          {/* Universal Verified Written / Sketching Problems Section */}
          {bundle.writtenProblems && bundle.writtenProblems.length > 0 && (
            <div id="subject-written-problems" className="scroll-mt-20 pt-4">
              <WrittenProblemsSection
                problems={bundle.writtenProblems}
                lectures={lectures}
              />
            </div>
          )}

          {/* Subtle Print-Only PDF Footer */}
          <div
            dir="ltr"
            className="hidden print:flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 mt-6 text-[11px] font-mono text-[var(--text-secondary)]"
          >
            <span>Raim · {subject.code} · Verified Question Bank</span>
            <span>raimcs.vercel.app</span>
          </div>
        </div>
      )}

      {/* Collapsible Formula & SI-Unit Drawer (PHY211 & MAT114 only) */}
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
