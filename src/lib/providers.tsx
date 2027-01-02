"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { resolveSubjectId } from "@/content/aliases";
import { safeStorage } from "@/lib/safe-storage";
import {
  DEFAULT_STATE,
  SENTINEL_DEFAULT_UPDATED_AT,
  STORAGE_KEY,
  getMasteryPercent,
  readStoredState,
  sanitizeStoredState,
  writeStoredState,
  type ExplanationLanguage,
  type LastVisitedState,
  type RaimStoredState,
  type ThemeMode,
  type UiLanguage,
} from "@/lib/storage";
import {
  DEFAULT_MASTERY_STORE,
  MASTERY_STORAGE_KEY,
  applyFlashcardFeedback,
  commitCompletedSession,
  computeSubjectMasteryPercent,
  getSubjectMasteryData,
  incrementDailyActivity,
  readMasteryStore,
  sanitizeMasteryStore,
  setPracticalSolvedState,
  setQuestionGuessState,
  writeMasteryStore,
  type AttemptHistoryRecord,
  type QuizSessionMode,
  type RaimMasteryStore,
  type SavedQuizProgress,
  type SubjectMasteryData,
} from "@/lib/mastery";
import { UI_COPY, type UiCopy } from "@/lib/i18n";
import {
  installAudioUnlockListeners,
  setSoundEnabledState,
  sound,
} from "@/lib/sound";
import type { AcademicTrack, Question, WorkspaceTab } from "@/types/curriculum";

export type QuickPracticeMode = "warmup" | "rapid" | "smart" | "mistakes";

export interface QuickPracticeModalState {
  open: boolean;
  initialSubjectId?: string;
  initialMode?: QuickPracticeMode;
}

interface RaimContextValue {
  hydrated: boolean;
  now: Date | null;
  hasGenuineHistory: boolean;
  totalAnsweredQuestions: number;
  theme: ThemeMode;
  uiLang: UiLanguage;
  explanationLang: ExplanationLanguage;
  soundEnabled: boolean;
  selectedTrack: AcademicTrack;
  manualCompletedSubjectIds: string[];
  dir: "ltr" | "rtl";
  copy: UiCopy;
  lastVisited: LastVisitedState;
  state: RaimStoredState;
  masteryStore: RaimMasteryStore;
  dailyActivity: Record<string, number>;
  backupModalOpen: boolean;
  aboutModalOpen: boolean;
  shortcutsModalOpen: boolean;
  howRaimWorksModalOpen: boolean;
  quickPracticeModalState: QuickPracticeModalState;
  commandPaletteOpen: boolean;
  focusMode: boolean;
  reportContext: string | null;
  introReplayNonce: number;
  toastMessage: string | null;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setUiLang: (lang: UiLanguage) => void;
  setExplanationLang: (lang: ExplanationLanguage) => void;
  setSelectedTrack: (track: AcademicTrack) => void;
  toggleManualCourseDone: (subjectId: string) => boolean;
  isCourseManuallyDone: (subjectId: string) => boolean;
  toggleSound: () => void;
  setFocusMode: (active: boolean) => void;
  toggleFocusMode: () => void;
  openCommandPalette: () => void;
  closeCommandPalette: () => void;
  setDisplayName: (name: string) => void;
  recordVisit: (
    subjectId: string,
    tab?: WorkspaceTab,
    lessonId?: string
  ) => void;
  toggleLessonRead: (subjectId: string, lessonId: string) => boolean;
  isLessonRead: (subjectId: string, lessonId: string) => boolean;
  getReadLessonCount: (subjectId: string, validLessonIds?: string[]) => number;
  toggleLectureMastered: (subjectId: string, lectureId: string) => boolean;
  isLectureMastered: (subjectId: string, lectureId: string) => boolean;
  getMasteredLectureCount: (
    subjectId: string,
    validLectureIds?: string[]
  ) => number;
  getSubjectMastery: (subjectId: string, totalQuestions: number) => number;
  getSubjectMasteryState: (subjectId: string) => SubjectMasteryData;
  toggleBookmark: (subjectId: string, questionId: string) => boolean;
  setQuestionGuess: (
    subjectId: string,
    question: Question,
    isGuess: boolean
  ) => void;
  recordFlashcardReview: (
    subjectId: string,
    question: Question,
    gotIt: boolean
  ) => void;
  recordDailyPulse: (delta?: number) => void;
  markPracticalSolved: (
    subjectId: string,
    problemId: string,
    solved: boolean
  ) => void;
  saveQuizProgress: (subjectId: string, progress: SavedQuizProgress) => void;
  clearQuizProgress: (subjectId: string, modelId: string) => void;
  finishQuizSession: (params: {
    subjectId: string;
    modelId?: string;
    title: string;
    mode: QuizSessionMode;
    questions: Question[];
    answers: Record<string, string>;
    guessedIds?: Record<string, boolean>;
    timeTakenSec: number;
  }) => AttemptHistoryRecord;
  exportBackupJson: () => string;
  importBackupJson: (rawJson: string) => { ok: boolean };
  resetAllData: () => void;
  openBackupModal: () => void;
  closeBackupModal: () => void;
  openAboutModal: () => void;
  closeAboutModal: () => void;
  openShortcutsModal: () => void;
  closeShortcutsModal: () => void;
  openHowRaimWorksModal: () => void;
  closeHowRaimWorksModal: () => void;
  openQuickPracticeModal: (opts?: {
    subjectId?: string;
    mode?: QuickPracticeMode;
  }) => void;
  closeQuickPracticeModal: () => void;
  openReportModal: (context: string) => void;
  closeReportModal: () => void;
  submitReport: (context: string, message: string) => void;
  replayIntro: () => void;
  showToast: (message: string) => void;
}

const RaimContext = createContext<RaimContextValue | null>(null);

function applyDocumentAttributes(theme: ThemeMode, uiLang: UiLanguage) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.lang = uiLang;
  root.dir = uiLang === "ar" ? "rtl" : "ltr";
}

export function RaimProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<RaimStoredState>(DEFAULT_STATE);
  const [masteryStore, setMasteryStore] = useState<RaimMasteryStore>(
    DEFAULT_MASTERY_STORE
  );
  const masteryRef = useRef<RaimMasteryStore>(DEFAULT_MASTERY_STORE);
  const stateRef = useRef<RaimStoredState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [nowTs, setNowTs] = useState<number | null>(null);
  const [backupModalOpen, setBackupModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);
  const [howRaimWorksModalOpen, setHowRaimWorksModalOpen] = useState(false);
  const [quickPracticeModalState, setQuickPracticeModalState] =
    useState<QuickPracticeModalState>({ open: false });
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [focusMode, setFocusModeState] = useState(false);
  const [reportContext, setReportContext] = useState<string | null>(null);
  const [introReplayNonce, setIntroReplayNonce] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const stored = readStoredState();
    const storedMastery = readMasteryStore();
    stateRef.current = stored;
    setState(stored);
    setSoundEnabledState(stored.soundEnabled);
    masteryRef.current = storedMastery;
    setMasteryStore(storedMastery);
    applyDocumentAttributes(stored.theme, stored.uiLang);
    setNowTs(Date.now());
    setHydrated(true);

    const tickId = window.setInterval(() => {
      setNowTs(Date.now());
    }, 60_000);

    // Ensure dev mode NEVER serves stale cached Service Worker assets
    if (
      process.env.NODE_ENV !== "production" &&
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator
    ) {
      navigator.serviceWorker
        .getRegistrations()
        .then((registrations) => {
          for (const reg of registrations) {
            reg.unregister().catch(() => {});
          }
        })
        .catch(() => {});
    }

    const cleanupAudio = installAudioUnlockListeners();
    return () => {
      window.clearInterval(tickId);
      cleanupAudio();
    };
  }, []);

  useEffect(() => {
    stateRef.current = state;
    setSoundEnabledState(state.soundEnabled);
  }, [state]);

  // Global Cmd+K / Ctrl+K / '/' Spotlight Command Palette shortcut
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandPaletteOpen((open) => {
          sound.bloom(!open);
          return !open;
        });
        return;
      }

      if (
        event.key === "/" &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.altKey
      ) {
        const target = event.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === "INPUT" ||
            target.tagName === "TEXTAREA" ||
            target.tagName === "SELECT" ||
            target.isContentEditable)
        ) {
          return;
        }
        if (
          backupModalOpen ||
          aboutModalOpen ||
          shortcutsModalOpen ||
          howRaimWorksModalOpen ||
          quickPracticeModalState.open ||
          Boolean(reportContext) ||
          commandPaletteOpen
        ) {
          return;
        }
        event.preventDefault();
        sound.bloom(true);
        setCommandPaletteOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    backupModalOpen,
    aboutModalOpen,
    shortcutsModalOpen,
    howRaimWorksModalOpen,
    quickPracticeModalState.open,
    reportContext,
    commandPaletteOpen,
  ]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2400);
  }, []);

  const updateState = useCallback(
    (updater: (prev: RaimStoredState) => RaimStoredState) => {
      setState((prev) => {
        const next = updater(prev);
        stateRef.current = next;
        setSoundEnabledState(next.soundEnabled);
        writeStoredState(next);
        applyDocumentAttributes(next.theme, next.uiLang);
        return next;
      });
    },
    []
  );

  const updateMastery = useCallback(
    (updater: (prev: RaimMasteryStore) => RaimMasteryStore) => {
      const next = updater(masteryRef.current);
      masteryRef.current = next;
      writeMasteryStore(next);
      setMasteryStore(next);
    },
    []
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      updateState((prev) => ({ ...prev, theme }));
    },
    [updateState]
  );

  const toggleTheme = useCallback(() => {
    const nextTheme: ThemeMode =
      stateRef.current.theme === "dark" ? "light" : "dark";
    sound.toggle(nextTheme === "dark");
    updateState((prev) => ({
      ...prev,
      theme: prev.theme === "dark" ? "light" : "dark",
    }));
  }, [updateState]);

  const setUiLang = useCallback(
    (uiLang: UiLanguage) => {
      if (uiLang !== stateRef.current.uiLang) {
        sound.toggle(uiLang === "ar");
      }
      updateState((prev) => ({ ...prev, uiLang }));
    },
    [updateState]
  );

  const setExplanationLang = useCallback(
    (explanationLang: ExplanationLanguage) => {
      if (explanationLang !== stateRef.current.explanationLang) {
        sound.tick();
      }
      updateState((prev) => ({ ...prev, explanationLang }));
    },
    [updateState]
  );

  const setSelectedTrack = useCallback(
    (selectedTrack: AcademicTrack) => {
      if (selectedTrack !== stateRef.current.selectedTrack) {
        sound.tick();
      }
      updateState((prev) => ({ ...prev, selectedTrack }));
    },
    [updateState]
  );

  const toggleManualCourseDone = useCallback(
    (rawSubjectId: string): boolean => {
      const subjectId = resolveSubjectId(rawSubjectId);
      let nowDone = false;
      updateState((prev) => {
        const exists = prev.manualCompletedSubjectIds.includes(subjectId);
        nowDone = !exists;
        const nextIds = exists
          ? prev.manualCompletedSubjectIds.filter((id) => id !== subjectId)
          : [...prev.manualCompletedSubjectIds, subjectId];
        return {
          ...prev,
          manualCompletedSubjectIds: nextIds,
        };
      });
      sound.toggle(nowDone);
      return nowDone;
    },
    [updateState]
  );

  const isCourseManuallyDone = useCallback(
    (rawSubjectId: string): boolean => {
      const subjectId = resolveSubjectId(rawSubjectId);
      return state.manualCompletedSubjectIds.includes(subjectId);
    },
    [state.manualCompletedSubjectIds]
  );

  const toggleSound = useCallback(() => {
    const current = stateRef.current;
    const nextEnabled = !current.soundEnabled;
    const langForToast = current.uiLang;

    setSoundEnabledState(nextEnabled);
    if (nextEnabled) {
      installAudioUnlockListeners();
      sound.toggle(true, true);
    }

    updateState((prev) => ({ ...prev, soundEnabled: nextEnabled }));
    showToast(
      nextEnabled
        ? UI_COPY[langForToast].nav.soundOnToast
        : UI_COPY[langForToast].nav.soundOffToast
    );
  }, [updateState, showToast]);

  const setFocusMode = useCallback((active: boolean) => {
    setFocusModeState(active);
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusModeState((prev) => {
      sound.toggle(!prev);
      return !prev;
    });
  }, []);

  const openCommandPalette = useCallback(() => {
    sound.bloom(true);
    setCommandPaletteOpen(true);
  }, []);
  const closeCommandPalette = useCallback(() => {
    sound.bloom(false);
    setCommandPaletteOpen(false);
  }, []);

  const setDisplayName = useCallback(
    (name: string) => {
      const cleaned = name.trim().slice(0, 40);
      updateState((prev) => ({
        ...prev,
        displayName: cleaned || undefined,
      }));
    },
    [updateState]
  );

  const recordVisit = useCallback(
    (rawSubjectId: string, tab?: WorkspaceTab, lessonId?: string) => {
      const subjectId = resolveSubjectId(rawSubjectId);
      updateState((prev) => {
        const sameSubject = prev.lastVisited.subjectId === subjectId;
        const nextTab =
          tab ?? (sameSubject ? prev.lastVisited.tab : "overview") ?? "overview";
        const nextLessonId =
          lessonId !== undefined
            ? lessonId
            : sameSubject
              ? prev.lastVisited.lessonId
              : undefined;

        if (
          prev.lastVisited.subjectId === subjectId &&
          prev.lastVisited.tab === nextTab &&
          prev.lastVisited.lessonId === nextLessonId
        ) {
          return prev;
        }

        return {
          ...prev,
          lastVisited: {
            subjectId,
            tab: nextTab,
            lessonId: nextLessonId,
            updatedAt: new Date().toISOString(),
          },
        };
      });
    },
    [updateState]
  );

  const toggleLessonRead = useCallback(
    (rawSubjectId: string, lessonId: string): boolean => {
      const subjectId = resolveSubjectId(rawSubjectId);
      let nowRead = false;
      updateState((prev) => {
        const current = prev.progress[subjectId] ?? {
          masteredQuestionIds: [],
          answeredQuestionIds: [],
          completedLectureIds: [],
          completedLessonIds: [],
        };
        const exists = current.completedLessonIds.includes(lessonId);
        nowRead = !exists;
        const nextLessonIds = exists
          ? current.completedLessonIds.filter((id) => id !== lessonId)
          : [...current.completedLessonIds, lessonId];

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [subjectId]: {
              ...current,
              completedLessonIds: nextLessonIds,
            },
          },
        };
      });
      return nowRead;
    },
    [updateState]
  );

  const isLessonRead = useCallback(
    (rawSubjectId: string, lessonId: string): boolean => {
      const subjectId = resolveSubjectId(rawSubjectId);
      return (
        state.progress[subjectId]?.completedLessonIds.includes(lessonId) ??
        false
      );
    },
    [state.progress]
  );

  const getReadLessonCount = useCallback(
    (rawSubjectId: string, validLessonIds?: string[]): number => {
      const subjectId = resolveSubjectId(rawSubjectId);
      const readIds = state.progress[subjectId]?.completedLessonIds ?? [];
      if (!validLessonIds) return readIds.length;
      const validSet = new Set(validLessonIds);
      return readIds.filter((id) => validSet.has(id)).length;
    },
    [state.progress]
  );

  const toggleLectureMastered = useCallback(
    (rawSubjectId: string, lectureId: string): boolean => {
      const subjectId = resolveSubjectId(rawSubjectId);
      let nowMastered = false;
      updateState((prev) => {
        const current = prev.progress[subjectId] ?? {
          masteredQuestionIds: [],
          answeredQuestionIds: [],
          completedLectureIds: [],
          completedLessonIds: [],
        };
        const exists = current.completedLectureIds.includes(lectureId);
        nowMastered = !exists;
        const nextLectureIds = exists
          ? current.completedLectureIds.filter((id) => id !== lectureId)
          : [...current.completedLectureIds, lectureId];

        return {
          ...prev,
          progress: {
            ...prev.progress,
            [subjectId]: {
              ...current,
              completedLectureIds: nextLectureIds,
            },
          },
        };
      });
      return nowMastered;
    },
    [updateState]
  );

  const isLectureMastered = useCallback(
    (rawSubjectId: string, lectureId: string): boolean => {
      const subjectId = resolveSubjectId(rawSubjectId);
      return (
        state.progress[subjectId]?.completedLectureIds.includes(lectureId) ??
        false
      );
    },
    [state.progress]
  );

  const getMasteredLectureCount = useCallback(
    (rawSubjectId: string, validLectureIds?: string[]): number => {
      const subjectId = resolveSubjectId(rawSubjectId);
      const masteredIds = state.progress[subjectId]?.completedLectureIds ?? [];
      if (!validLectureIds) return masteredIds.length;
      const validSet = new Set(validLectureIds);
      return masteredIds.filter((id) => validSet.has(id)).length;
    },
    [state.progress]
  );

  const getSubjectMastery = useCallback(
    (subjectId: string, totalQuestions: number) => {
      const fromEngine = computeSubjectMasteryPercent(
        masteryStore,
        subjectId,
        totalQuestions
      );
      if (fromEngine > 0) return fromEngine;
      return getMasteryPercent(state.progress, subjectId, totalQuestions);
    },
    [masteryStore, state.progress]
  );

  const getSubjectMasteryState = useCallback(
    (subjectId: string) => getSubjectMasteryData(masteryStore, subjectId),
    [masteryStore]
  );

  const toggleBookmark = useCallback(
    (subjectId: string, questionId: string): boolean => {
      let nowBookmarked = false;
      updateMastery((prev) => {
        const current = getSubjectMasteryData(prev, subjectId);
        const exists = current.bookmarks.includes(questionId);
        nowBookmarked = !exists;
        const nextBookmarks = exists
          ? current.bookmarks.filter((id) => id !== questionId)
          : [...current.bookmarks, questionId];

        return {
          ...prev,
          subjects: {
            ...prev.subjects,
            [subjectId]: {
              ...current,
              bookmarks: nextBookmarks,
            },
          },
        };
      });
      return nowBookmarked;
    },
    [updateMastery]
  );

  const setQuestionGuess = useCallback(
    (subjectId: string, question: Question, isGuess: boolean) => {
      updateMastery((prev) =>
        setQuestionGuessState(prev, subjectId, question, isGuess)
      );
    },
    [updateMastery]
  );

  const recordFlashcardReview = useCallback(
    (subjectId: string, question: Question, gotIt: boolean) => {
      updateMastery((prev) =>
        applyFlashcardFeedback(prev, subjectId, question, gotIt)
      );
    },
    [updateMastery]
  );

  const recordDailyPulse = useCallback(
    (delta = 1) => {
      updateMastery((prev) => incrementDailyActivity(prev, delta));
    },
    [updateMastery]
  );

  const markPracticalSolved = useCallback(
    (subjectId: string, problemId: string, solved: boolean) => {
      updateMastery((prev) =>
        setPracticalSolvedState(prev, subjectId, problemId, solved)
      );
    },
    [updateMastery]
  );

  const exportBackupJson = useCallback(() => {
    return JSON.stringify(
      {
        format: "raim-backup",
        version: 1,
        exportedAt: new Date().toISOString(),
        state,
        mastery: masteryRef.current,
      },
      null,
      2
    );
  }, [state]);

  const importBackupJson = useCallback((rawJson: string): { ok: boolean } => {
    try {
      const parsed = JSON.parse(rawJson) as Record<string, unknown>;
      if (!parsed || typeof parsed !== "object") return { ok: false };

      const hasBundle =
        parsed.format === "raim-backup" &&
        typeof parsed.state === "object" &&
        typeof parsed.mastery === "object";

      if (!hasBundle) return { ok: false };

      const nextState = sanitizeStoredState(parsed.state);
      const nextMastery = sanitizeMasteryStore(parsed.mastery);

      writeStoredState(nextState);
      stateRef.current = nextState;
      setSoundEnabledState(nextState.soundEnabled);
      applyDocumentAttributes(nextState.theme, nextState.uiLang);
      setState(nextState);

      masteryRef.current = nextMastery;
      writeMasteryStore(nextMastery);
      setMasteryStore(nextMastery);

      return { ok: true };
    } catch {
      return { ok: false };
    }
  }, []);

  const resetAllData = useCallback(() => {
    const keepTheme = state.theme;
    const keepLang = state.uiLang;
    const keepTrack = state.selectedTrack;
    const freshState: RaimStoredState = {
      ...DEFAULT_STATE,
      theme: keepTheme,
      uiLang: keepLang,
      selectedTrack: keepTrack,
    };
    const freshMastery: RaimMasteryStore = DEFAULT_MASTERY_STORE;

    safeStorage.clearKeys([STORAGE_KEY, MASTERY_STORAGE_KEY]);

    writeStoredState(freshState);
    stateRef.current = freshState;
    setSoundEnabledState(freshState.soundEnabled);
    applyDocumentAttributes(freshState.theme, freshState.uiLang);
    setState(freshState);

    masteryRef.current = freshMastery;
    writeMasteryStore(freshMastery);
    setMasteryStore(freshMastery);
  }, [state.theme, state.uiLang, state.selectedTrack]);

  const saveQuizProgress = useCallback(
    (subjectId: string, progress: SavedQuizProgress) => {
      updateMastery((prev) => {
        const current = getSubjectMasteryData(prev, subjectId);
        return {
          ...prev,
          subjects: {
            ...prev.subjects,
            [subjectId]: {
              ...current,
              quizProgress: {
                ...current.quizProgress,
                [progress.modelId]: progress,
              },
            },
          },
        };
      });
    },
    [updateMastery]
  );

  const clearQuizProgress = useCallback(
    (subjectId: string, modelId: string) => {
      updateMastery((prev) => {
        const current = getSubjectMasteryData(prev, subjectId);
        if (!current.quizProgress[modelId]) return prev;
        const nextProgress = { ...current.quizProgress };
        delete nextProgress[modelId];
        return {
          ...prev,
          subjects: {
            ...prev.subjects,
            [subjectId]: {
              ...current,
              quizProgress: nextProgress,
            },
          },
        };
      });
    },
    [updateMastery]
  );

  const finishQuizSession = useCallback(
    (params: {
      subjectId: string;
      modelId?: string;
      title: string;
      mode: QuizSessionMode;
      questions: Question[];
      answers: Record<string, string>;
      guessedIds?: Record<string, boolean>;
      timeTakenSec: number;
    }): AttemptHistoryRecord => {
      const { nextStore, record } = commitCompletedSession(
        masteryRef.current,
        params
      );
      masteryRef.current = nextStore;
      writeMasteryStore(nextStore);
      setMasteryStore(nextStore);
      return record;
    },
    []
  );

  const openBackupModal = useCallback(() => {
    sound.bloom(true);
    setBackupModalOpen(true);
  }, []);
  const closeBackupModal = useCallback(() => {
    sound.bloom(false);
    setBackupModalOpen(false);
  }, []);
  const openAboutModal = useCallback(() => {
    sound.bloom(true);
    setAboutModalOpen(true);
  }, []);
  const closeAboutModal = useCallback(() => {
    sound.bloom(false);
    setAboutModalOpen(false);
  }, []);
  const openShortcutsModal = useCallback(() => {
    sound.bloom(true);
    setShortcutsModalOpen(true);
  }, []);
  const closeShortcutsModal = useCallback(() => {
    sound.bloom(false);
    setShortcutsModalOpen(false);
  }, []);
  const openHowRaimWorksModal = useCallback(() => {
    sound.bloom(true);
    setHowRaimWorksModalOpen(true);
  }, []);
  const closeHowRaimWorksModal = useCallback(() => {
    sound.bloom(false);
    setHowRaimWorksModalOpen(false);
  }, []);
  const openQuickPracticeModal = useCallback(
    (opts?: { subjectId?: string; mode?: QuickPracticeMode }) => {
      sound.bloom(true);
      setQuickPracticeModalState({
        open: true,
        initialSubjectId: opts?.subjectId,
        initialMode: opts?.mode,
      });
    },
    []
  );
  const closeQuickPracticeModal = useCallback(() => {
    sound.bloom(false);
    setQuickPracticeModalState((prev) => ({ ...prev, open: false }));
  }, []);
  const openReportModal = useCallback((context: string) => {
    sound.bloom(true);
    setReportContext(context);
  }, []);
  const closeReportModal = useCallback(() => {
    sound.bloom(false);
    setReportContext(null);
  }, []);

  const submitReport = useCallback(
    (context: string, message: string) => {
      const trimmed = message.trim();
      if (!trimmed) return;
      updateState((prev) => ({
        ...prev,
        reports: [
          {
            id: `rep_${Date.now()}`,
            context,
            message: trimmed,
            createdAt: new Date().toISOString(),
          },
          ...prev.reports,
        ].slice(0, 50),
      }));
    },
    [updateState]
  );

  const replayIntro = useCallback(() => {
    sound.bloom(true);
    setIntroReplayNonce((n) => n + 1);
  }, []);

  const hasGenuineHistory = useMemo(() => {
    if (!hydrated) return false;
    if (
      state.lastVisited.updatedAt &&
      state.lastVisited.updatedAt !== SENTINEL_DEFAULT_UPDATED_AT
    ) {
      return true;
    }
    for (const p of Object.values(state.progress)) {
      if (
        p.completedLessonIds.length > 0 ||
        p.completedLectureIds.length > 0 ||
        p.answeredQuestionIds.length > 0 ||
        p.masteredQuestionIds.length > 0
      ) {
        return true;
      }
    }
    for (const s of Object.values(masteryStore.subjects)) {
      if (
        Object.keys(s.questions).length > 0 ||
        s.history.length > 0 ||
        Object.keys(s.quizProgress).length > 0 ||
        s.bookmarks.length > 0
      ) {
        return true;
      }
    }
    return false;
  }, [hydrated, state.lastVisited.updatedAt, state.progress, masteryStore.subjects]);

  const totalAnsweredQuestions = useMemo(() => {
    if (!hydrated) return 0;
    const pulseSum = Object.values(masteryStore.dailyActivity ?? {}).reduce(
      (sum, count) => sum + count,
      0
    );
    const trackedQuestions = Object.values(masteryStore.subjects).reduce(
      (sum, s) => sum + Object.keys(s.questions).length,
      0
    );
    return Math.max(pulseSum, trackedQuestions);
  }, [hydrated, masteryStore.dailyActivity, masteryStore.subjects]);

  const now = useMemo(() => (nowTs !== null ? new Date(nowTs) : null), [nowTs]);

  const value = useMemo<RaimContextValue>(
    () => ({
      hydrated,
      now,
      hasGenuineHistory,
      totalAnsweredQuestions,
      theme: state.theme,
      uiLang: state.uiLang,
      explanationLang: state.explanationLang,
      soundEnabled: state.soundEnabled,
      selectedTrack: state.selectedTrack,
      manualCompletedSubjectIds: state.manualCompletedSubjectIds,
      dir: state.uiLang === "ar" ? "rtl" : "ltr",
      copy: UI_COPY[state.uiLang],
      lastVisited: state.lastVisited,
      state,
      masteryStore,
      dailyActivity: masteryStore.dailyActivity ?? {},
      backupModalOpen,
      aboutModalOpen,
      shortcutsModalOpen,
      howRaimWorksModalOpen,
      quickPracticeModalState,
      commandPaletteOpen,
      focusMode,
      reportContext,
      introReplayNonce,
      toastMessage,
      setTheme,
      toggleTheme,
      setUiLang,
      setExplanationLang,
      setSelectedTrack,
      toggleManualCourseDone,
      isCourseManuallyDone,
      toggleSound,
      setFocusMode,
      toggleFocusMode,
      openCommandPalette,
      closeCommandPalette,
      setDisplayName,
      recordVisit,
      toggleLessonRead,
      isLessonRead,
      getReadLessonCount,
      toggleLectureMastered,
      isLectureMastered,
      getMasteredLectureCount,
      getSubjectMastery,
      getSubjectMasteryState,
      toggleBookmark,
      setQuestionGuess,
      recordFlashcardReview,
      recordDailyPulse,
      markPracticalSolved,
      saveQuizProgress,
      clearQuizProgress,
      finishQuizSession,
      exportBackupJson,
      importBackupJson,
      resetAllData,
      openBackupModal,
      closeBackupModal,
      openAboutModal,
      closeAboutModal,
      openShortcutsModal,
      closeShortcutsModal,
      openHowRaimWorksModal,
      closeHowRaimWorksModal,
      openQuickPracticeModal,
      closeQuickPracticeModal,
      openReportModal,
      closeReportModal,
      submitReport,
      replayIntro,
      showToast,
    }),
    [
      hydrated,
      now,
      hasGenuineHistory,
      totalAnsweredQuestions,
      state,
      masteryStore,
      backupModalOpen,
      aboutModalOpen,
      shortcutsModalOpen,
      howRaimWorksModalOpen,
      quickPracticeModalState,
      commandPaletteOpen,
      focusMode,
      reportContext,
      introReplayNonce,
      toastMessage,
      setTheme,
      toggleTheme,
      setUiLang,
      setExplanationLang,
      setSelectedTrack,
      toggleManualCourseDone,
      isCourseManuallyDone,
      toggleSound,
      setFocusMode,
      toggleFocusMode,
      openCommandPalette,
      closeCommandPalette,
      setDisplayName,
      recordVisit,
      toggleLessonRead,
      isLessonRead,
      getReadLessonCount,
      toggleLectureMastered,
      isLectureMastered,
      getMasteredLectureCount,
      getSubjectMastery,
      getSubjectMasteryState,
      toggleBookmark,
      setQuestionGuess,
      recordFlashcardReview,
      recordDailyPulse,
      markPracticalSolved,
      saveQuizProgress,
      clearQuizProgress,
      finishQuizSession,
      exportBackupJson,
      importBackupJson,
      resetAllData,
      openBackupModal,
      closeBackupModal,
      openAboutModal,
      closeAboutModal,
      openShortcutsModal,
      closeShortcutsModal,
      openHowRaimWorksModal,
      closeHowRaimWorksModal,
      openQuickPracticeModal,
      closeQuickPracticeModal,
      openReportModal,
      closeReportModal,
      submitReport,
      replayIntro,
      showToast,
    ]
  );

  return (
    <RaimContext.Provider value={value}>
      {children}
    </RaimContext.Provider>
  );
}

export function useRaim(): RaimContextValue {
  const ctx = useContext(RaimContext);
  if (!ctx) {
    throw new Error("useRaim must be used within a RaimProvider");
  }
  return ctx;
}
