import { resolveSubjectId } from "@/content/aliases";
import type { Lecture, Question } from "@/types/curriculum";

export type QuestionMasteryLevel = "needs_practice" | "improving" | "mastered";
export type QuizSessionMode = "practice" | "exam";

export interface QuestionMasteryRecord {
  questionId: string;
  attempts: number;
  lastSelectedText: string;
  isCorrect: boolean;
  wrongCount: number;
  correctStreak: number;
  mastery: QuestionMasteryLevel;
  inMistakeLog: boolean;
  isDifficult: boolean;
  markedAsGuess?: boolean;
  firstWrongDate?: string;
  lastAttemptDate: string;
}

export interface SavedQuizProgress {
  modelId: string;
  title: string;
  mode: QuizSessionMode;
  questionIds: string[];
  optionOrders: Record<string, string[]>;
  answers: Record<string, string>;
  flags: Record<string, boolean>;
  currentIndex: number;
  timerInitialSec: number;
  timerRemainingSec: number;
  elapsedSec: number;
  startedAt: string;
  updatedAt: string;
}

export interface AttemptHistoryRecord {
  id: string;
  subjectId: string;
  modelId?: string;
  title: string;
  date: string;
  mode: QuizSessionMode;
  total: number;
  correct: number;
  incorrect: number;
  accuracy: number;
  timeTakenSec: number;
  questionIds: string[];
  answers: Record<string, string>;
}

export interface SubjectMasteryData {
  questions: Record<string, QuestionMasteryRecord>;
  bookmarks: string[];
  solvedPracticalIds: string[];
  streak: number;
  bestStreak: number;
  quizProgress: Record<string, SavedQuizProgress>;
  history: AttemptHistoryRecord[];
}

export interface RaimMasteryStore {
  version: 1;
  subjects: Record<string, SubjectMasteryData>;
  dailyActivity: Record<string, number>;
}

export const MASTERY_STORAGE_KEY = "raim:mastery:v1";

export const EMPTY_SUBJECT_MASTERY: SubjectMasteryData = {
  questions: {},
  bookmarks: [],
  solvedPracticalIds: [],
  streak: 0,
  bestStreak: 0,
  quizProgress: {},
  history: [],
};

export const DEFAULT_MASTERY_STORE: RaimMasteryStore = {
  version: 1,
  subjects: {},
  dailyActivity: {},
};

/**
 * Formats a Date into local YYYY-MM-DD key so Study Pulse aligns to local midnight.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function incrementDailyActivity(
  store: RaimMasteryStore,
  delta = 1,
  date: Date = new Date()
): RaimMasteryStore {
  if (delta <= 0) return store;
  const key = getLocalDateKey(date);
  const prevMap = store.dailyActivity ?? {};
  const nextCount = (prevMap[key] ?? 0) + delta;
  return {
    ...store,
    dailyActivity: {
      ...prevMap,
      [key]: nextCount,
    },
  };
}

/**
 * Counts consecutive local days with >= 1 answered question ending today
 * (or yesterday if today hasn't logged activity yet).
 */
export function computeStudyDayStreak(
  dailyActivity: Record<string, number>,
  today: Date = new Date()
): number {
  const cursor = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate()
  );
  const todayCount = dailyActivity[getLocalDateKey(cursor)] ?? 0;
  if (todayCount === 0) {
    cursor.setDate(cursor.getDate() - 1);
    if ((dailyActivity[getLocalDateKey(cursor)] ?? 0) === 0) {
      return 0;
    }
  }
  let streak = 0;
  for (let i = 0; i < 365; i++) {
    const key = getLocalDateKey(cursor);
    if ((dailyActivity[key] ?? 0) > 0) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function isBrowser(): boolean {
  return (
    typeof window !== "undefined" && typeof window.localStorage !== "undefined"
  );
}

/**
 * CRITICAL GRADING RULE:
 * Always grade by exact option text match — never by option index or letter.
 */
export function gradeAnswer(
  selectedText: string | undefined,
  question: Pick<Question, "correctAnswerText">
): boolean {
  if (typeof selectedText !== "string") return false;
  return selectedText === question.correctAnswerText;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function getSubjectMasteryData(
  store: RaimMasteryStore,
  subjectId: string
): SubjectMasteryData {
  const canonicalId = resolveSubjectId(subjectId);
  return store.subjects[canonicalId] ?? EMPTY_SUBJECT_MASTERY;
}

function sanitizeSubjectMastery(raw: unknown): SubjectMasteryData {
  if (!raw || typeof raw !== "object") return { ...EMPTY_SUBJECT_MASTERY };
  const rec = raw as Record<string, unknown>;

  const questions: Record<string, QuestionMasteryRecord> = {};
  if (rec.questions && typeof rec.questions === "object") {
    for (const [qId, val] of Object.entries(
      rec.questions as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object") continue;
      const q = val as Record<string, unknown>;
      const wrongCount =
        typeof q.wrongCount === "number" && q.wrongCount >= 0
          ? q.wrongCount
          : 0;
      const correctStreak =
        typeof q.correctStreak === "number" && q.correctStreak >= 0
          ? q.correctStreak
          : 0;
      const mastery: QuestionMasteryLevel =
        q.mastery === "mastered" ||
        q.mastery === "improving" ||
        q.mastery === "needs_practice"
          ? q.mastery
          : "needs_practice";

      questions[qId] = {
        questionId: typeof q.questionId === "string" ? q.questionId : qId,
        attempts: typeof q.attempts === "number" ? q.attempts : 0,
        lastSelectedText:
          typeof q.lastSelectedText === "string" ? q.lastSelectedText : "",
        isCorrect: Boolean(q.isCorrect),
        wrongCount,
        correctStreak,
        mastery,
        inMistakeLog:
          typeof q.inMistakeLog === "boolean"
            ? q.inMistakeLog
            : wrongCount > 0,
        isDifficult: wrongCount >= 2,
        ...(q.markedAsGuess === true ? { markedAsGuess: true } : {}),
        firstWrongDate:
          typeof q.firstWrongDate === "string" ? q.firstWrongDate : undefined,
        lastAttemptDate:
          typeof q.lastAttemptDate === "string"
            ? q.lastAttemptDate
            : new Date().toISOString(),
      };
    }
  }

  const bookmarks = Array.isArray(rec.bookmarks)
    ? rec.bookmarks.filter((b): b is string => typeof b === "string")
    : [];

  const solvedPracticalIds = Array.isArray(rec.solvedPracticalIds)
    ? rec.solvedPracticalIds.filter((id): id is string => typeof id === "string")
    : [];

  const quizProgress: Record<string, SavedQuizProgress> = {};
  if (rec.quizProgress && typeof rec.quizProgress === "object") {
    for (const [modelId, val] of Object.entries(
      rec.quizProgress as Record<string, unknown>
    )) {
      if (!val || typeof val !== "object") continue;
      const p = val as Partial<SavedQuizProgress>;
      if (
        typeof p.modelId === "string" &&
        Array.isArray(p.questionIds) &&
        p.answers &&
        typeof p.answers === "object"
      ) {
        quizProgress[modelId] = {
          modelId: p.modelId,
          title: typeof p.title === "string" ? p.title : modelId,
          mode: p.mode === "exam" ? "exam" : "practice",
          questionIds: p.questionIds.filter(
            (id): id is string => typeof id === "string"
          ),
          optionOrders:
            p.optionOrders && typeof p.optionOrders === "object"
              ? p.optionOrders
              : {},
          answers: p.answers,
          flags: p.flags && typeof p.flags === "object" ? p.flags : {},
          currentIndex: typeof p.currentIndex === "number" ? p.currentIndex : 0,
          timerInitialSec:
            typeof p.timerInitialSec === "number" ? p.timerInitialSec : 0,
          timerRemainingSec:
            typeof p.timerRemainingSec === "number" ? p.timerRemainingSec : 0,
          elapsedSec: typeof p.elapsedSec === "number" ? p.elapsedSec : 0,
          startedAt:
            typeof p.startedAt === "string"
              ? p.startedAt
              : new Date().toISOString(),
          updatedAt:
            typeof p.updatedAt === "string"
              ? p.updatedAt
              : new Date().toISOString(),
        };
      }
    }
  }

  const history: AttemptHistoryRecord[] = Array.isArray(rec.history)
    ? rec.history
        .filter((h): h is AttemptHistoryRecord => {
          if (!h || typeof h !== "object") return false;
          const item = h as Record<string, unknown>;
          return (
            typeof item.id === "string" &&
            typeof item.subjectId === "string" &&
            typeof item.title === "string" &&
            typeof item.total === "number" &&
            Array.isArray(item.questionIds)
          );
        })
        .slice(0, 60)
    : [];

  return {
    questions,
    bookmarks,
    solvedPracticalIds,
    streak: typeof rec.streak === "number" ? rec.streak : 0,
    bestStreak: typeof rec.bestStreak === "number" ? rec.bestStreak : 0,
    quizProgress,
    history,
  };
}

function mergeSubjectMastery(
  a: SubjectMasteryData,
  b: SubjectMasteryData
): SubjectMasteryData {
  const mergedQuestions: Record<string, QuestionMasteryRecord> = {
    ...a.questions,
  };
  for (const [qId, rec] of Object.entries(b.questions)) {
    const existing = mergedQuestions[qId];
    if (!existing) {
      mergedQuestions[qId] = rec;
    } else {
      mergedQuestions[qId] =
        rec.lastAttemptDate >= existing.lastAttemptDate &&
        rec.attempts >= existing.attempts
          ? rec
          : existing;
    }
  }

  const seenHistoryIds = new Set<string>();
  const mergedHistory: AttemptHistoryRecord[] = [];
  for (const item of [...a.history, ...b.history]) {
    if (seenHistoryIds.has(item.id)) continue;
    seenHistoryIds.add(item.id);
    mergedHistory.push(item);
  }
  mergedHistory.sort((x, y) => y.date.localeCompare(x.date));

  return {
    questions: mergedQuestions,
    bookmarks: Array.from(new Set([...a.bookmarks, ...b.bookmarks])),
    solvedPracticalIds: Array.from(
      new Set([...a.solvedPracticalIds, ...b.solvedPracticalIds])
    ),
    streak: Math.max(a.streak, b.streak),
    bestStreak: Math.max(a.bestStreak, b.bestStreak),
    quizProgress: { ...a.quizProgress, ...b.quizProgress },
    history: mergedHistory.slice(0, 60),
  };
}

export function sanitizeMasteryStore(raw: unknown): RaimMasteryStore {
  if (!raw || typeof raw !== "object") return DEFAULT_MASTERY_STORE;
  const parsed = raw as Partial<RaimMasteryStore>;
  const subjects: Record<string, SubjectMasteryData> = {};
  if (parsed.subjects && typeof parsed.subjects === "object") {
    for (const [rawSubjectId, data] of Object.entries(parsed.subjects)) {
      const canonicalId = resolveSubjectId(rawSubjectId);
      const sanitized = sanitizeSubjectMastery(data);
      const normalized: SubjectMasteryData = {
        ...sanitized,
        history: sanitized.history.map((h) => ({
          ...h,
          subjectId: resolveSubjectId(h.subjectId),
        })),
      };
      subjects[canonicalId] = subjects[canonicalId]
        ? mergeSubjectMastery(subjects[canonicalId], normalized)
        : normalized;
    }
  }
  const dailyActivity: Record<string, number> = {};
  if (parsed.dailyActivity && typeof parsed.dailyActivity === "object") {
    for (const [dateKey, count] of Object.entries(parsed.dailyActivity)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(dateKey) &&
        typeof count === "number" &&
        Number.isFinite(count) &&
        count > 0
      ) {
        dailyActivity[dateKey] = Math.floor(count);
      }
    }
  }
  return { version: 1, subjects, dailyActivity };
}

export function readMasteryStore(): RaimMasteryStore {
  if (!isBrowser()) return DEFAULT_MASTERY_STORE;
  try {
    const raw = window.localStorage.getItem(MASTERY_STORAGE_KEY);
    if (!raw) return DEFAULT_MASTERY_STORE;
    const parsed = JSON.parse(raw) as unknown;
    const sanitized = sanitizeMasteryStore(parsed);
    if (JSON.stringify(parsed) !== JSON.stringify(sanitized)) {
      writeMasteryStore(sanitized);
    }
    return sanitized;
  } catch {
    return DEFAULT_MASTERY_STORE;
  }
}

export function applyFlashcardFeedback(
  store: RaimMasteryStore,
  subjectId: string,
  question: Question,
  gotIt: boolean
): RaimMasteryStore {
  const nowIso = new Date().toISOString();
  const prevSubject = getSubjectMasteryData(store, subjectId);
  const selectedText = gotIt ? question.correctAnswerText : "__flashcard_again__";
  const updated = applyQuestionResult(
    prevSubject.questions[question.id],
    question,
    selectedText,
    nowIso
  );
  const nextStreak = gotIt ? prevSubject.streak + 1 : 0;
  const nextBest = Math.max(prevSubject.bestStreak, nextStreak);

  const updatedStore: RaimMasteryStore = {
    ...store,
    subjects: {
      ...store.subjects,
      [subjectId]: {
        ...prevSubject,
        questions: {
          ...prevSubject.questions,
          [question.id]: updated,
        },
        streak: nextStreak,
        bestStreak: nextBest,
      },
    },
  };
  return incrementDailyActivity(updatedStore, 1);
}

export function setPracticalSolvedState(
  store: RaimMasteryStore,
  subjectId: string,
  problemId: string,
  solved: boolean
): RaimMasteryStore {
  const prevSubject = getSubjectMasteryData(store, subjectId);
  const exists = prevSubject.solvedPracticalIds.includes(problemId);
  if (solved && exists) return store;
  if (!solved && !exists) return store;

  const nextSolved = solved
    ? [...prevSubject.solvedPracticalIds, problemId]
    : prevSubject.solvedPracticalIds.filter((id) => id !== problemId);

  return {
    ...store,
    subjects: {
      ...store.subjects,
      [subjectId]: {
        ...prevSubject,
        solvedPracticalIds: nextSolved,
      },
    },
  };
}

export function writeMasteryStore(store: RaimMasteryStore): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore private browsing or storage quota errors gracefully.
  }
}

/**
 * Applies the Permanent Mistake Lifecycle & 2-Streak Mastery rules for a single question.
 */
export function applyQuestionResult(
  prev: QuestionMasteryRecord | undefined,
  question: Question,
  selectedText: string | undefined,
  nowIso: string
): QuestionMasteryRecord {
  const isCorrect = gradeAnswer(selectedText, question);
  const attempts = (prev?.attempts ?? 0) + 1;
  const lastSelectedText = selectedText ?? "";

  if (!isCorrect) {
    const wrongCount = (prev?.wrongCount ?? 0) + 1;
    return {
      questionId: question.id,
      attempts,
      lastSelectedText,
      isCorrect: false,
      wrongCount,
      correctStreak: 0,
      mastery: "needs_practice",
      inMistakeLog: true,
      isDifficult: wrongCount >= 2,
      firstWrongDate: prev?.firstWrongDate ?? nowIso,
      lastAttemptDate: nowIso,
    };
  }

  const wrongCount = prev?.wrongCount ?? 0;
  const inMistakeLog = prev?.inMistakeLog ?? wrongCount > 0;
  const correctStreak = (prev?.correctStreak ?? 0) + 1;
  const mastery: QuestionMasteryLevel = inMistakeLog
    ? correctStreak >= 2
      ? "mastered"
      : "improving"
    : "mastered";

  return {
    questionId: question.id,
    attempts,
    lastSelectedText,
    isCorrect: true,
    wrongCount,
    correctStreak,
    mastery,
    inMistakeLog,
    isDifficult: wrongCount >= 2,
    ...(prev?.markedAsGuess && mastery !== "mastered"
      ? { markedAsGuess: true }
      : {}),
    firstWrongDate: prev?.firstWrongDate,
    lastAttemptDate: nowIso,
  };
}

/**
 * Toggles the "Mark as guess" review flag on a correctly answered question.
 * Adds the item to the student's existing review/mistakes queue without
 * altering their streak, score, or historical wrong counts.
 */
export function setQuestionGuessState(
  store: RaimMasteryStore,
  subjectId: string,
  question: Question,
  isGuess: boolean
): RaimMasteryStore {
  const canonicalId = resolveSubjectId(subjectId);
  const nowIso = new Date().toISOString();
  const prevSubject = getSubjectMasteryData(store, canonicalId);
  const prev = prevSubject.questions[question.id];

  let nextRecord: QuestionMasteryRecord;
  if (isGuess) {
    nextRecord = {
      questionId: question.id,
      attempts: Math.max(1, prev?.attempts ?? 1),
      lastSelectedText: prev?.lastSelectedText || question.correctAnswerText,
      isCorrect: prev?.isCorrect ?? true,
      wrongCount: prev?.wrongCount ?? 0,
      correctStreak: 0,
      mastery: "needs_practice",
      inMistakeLog: true,
      isDifficult: (prev?.wrongCount ?? 0) >= 2,
      markedAsGuess: true,
      firstWrongDate: prev?.firstWrongDate ?? nowIso,
      lastAttemptDate: nowIso,
    };
  } else {
    const wrongCount = prev?.wrongCount ?? 0;
    const hadRealMistake = wrongCount > 0;
    nextRecord = {
      questionId: question.id,
      attempts: Math.max(1, prev?.attempts ?? 1),
      lastSelectedText: prev?.lastSelectedText || question.correctAnswerText,
      isCorrect: prev?.isCorrect ?? true,
      wrongCount,
      correctStreak: hadRealMistake
        ? prev?.correctStreak ?? 0
        : Math.max(1, prev?.correctStreak ?? 1),
      mastery: hadRealMistake ? prev?.mastery ?? "needs_practice" : "mastered",
      inMistakeLog: hadRealMistake,
      isDifficult: wrongCount >= 2,
      firstWrongDate: hadRealMistake ? prev?.firstWrongDate : undefined,
      lastAttemptDate: nowIso,
    };
  }

  return {
    ...store,
    subjects: {
      ...store.subjects,
      [canonicalId]: {
        ...prevSubject,
        questions: {
          ...prevSubject.questions,
          [question.id]: nextRecord,
        },
      },
    },
  };
}

/**
 * Grades a completed session, updates per-question mastery & streak counters,
 * clears any in-progress snapshot for that model, and appends to history.
 */
export function commitCompletedSession(
  store: RaimMasteryStore,
  params: {
    subjectId: string;
    modelId?: string;
    title: string;
    mode: QuizSessionMode;
    questions: Question[];
    answers: Record<string, string>;
    guessedIds?: Record<string, boolean>;
    timeTakenSec: number;
  }
): { nextStore: RaimMasteryStore; record: AttemptHistoryRecord } {
  const nowIso = new Date().toISOString();
  const prevSubject = getSubjectMasteryData(store, params.subjectId);
  const nextQuestions: Record<string, QuestionMasteryRecord> = {
    ...prevSubject.questions,
  };

  let correct = 0;
  let streak = prevSubject.streak;
  let bestStreak = prevSubject.bestStreak;

  for (const question of params.questions) {
    const chosen = params.answers[question.id];
    const updated = applyQuestionResult(
      nextQuestions[question.id],
      question,
      chosen,
      nowIso
    );
    const flaggedAsGuess =
      updated.isCorrect && Boolean(params.guessedIds?.[question.id]);

    nextQuestions[question.id] = flaggedAsGuess
      ? {
          ...updated,
          correctStreak: 0,
          mastery: "needs_practice",
          inMistakeLog: true,
          markedAsGuess: true,
          firstWrongDate: updated.firstWrongDate ?? nowIso,
        }
      : updated;

    if (updated.isCorrect) {
      correct += 1;
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
    } else {
      streak = 0;
    }
  }

  const total = params.questions.length;
  const incorrect = total - correct;
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;

  const record: AttemptHistoryRecord = {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    subjectId: params.subjectId,
    modelId: params.modelId,
    title: params.title,
    date: nowIso,
    mode: params.mode,
    total,
    correct,
    incorrect,
    accuracy,
    timeTakenSec: Math.max(1, Math.round(params.timeTakenSec)),
    questionIds: params.questions.map((q) => q.id),
    answers: { ...params.answers },
  };

  const nextQuizProgress = { ...prevSubject.quizProgress };
  if (params.modelId) {
    delete nextQuizProgress[params.modelId];
  }

  const nextSubject: SubjectMasteryData = {
    ...prevSubject,
    questions: nextQuestions,
    streak,
    bestStreak,
    quizProgress: nextQuizProgress,
    history: [record, ...prevSubject.history].slice(0, 60),
  };

  return {
    nextStore: {
      ...store,
      subjects: {
        ...store.subjects,
        [params.subjectId]: nextSubject,
      },
    },
    record,
  };
}

export function computeSubjectMasteryPercent(
  store: RaimMasteryStore,
  subjectId: string,
  totalQuestions: number
): number {
  if (totalQuestions <= 0) return 0;
  const subjectData = getSubjectMasteryData(store, subjectId);
  const masteredCount = Object.values(subjectData.questions).filter(
    (q) => q.mastery === "mastered"
  ).length;
  return Math.min(100, Math.round((masteredCount / totalQuestions) * 100));
}

export interface BiteSizedMilestone {
  isEarly: boolean;
  isFirstMilestone: boolean;
  current: number;
  target: number;
  total: number;
  barPercent: number;
}

const MILESTONE_STEPS = [5, 10, 15, 25, 40, 60, 100] as const;

/**
 * Softens intimidating early progress (e.g. "5/169 · 1%") into bite-sized
 * milestones while keeping exact counts accurate and transitioning smoothly
 * to full-bank percentage once progress reaches >= 25% or >= 25 questions.
 */
export function getBiteSizedMilestone(
  answered: number,
  total: number,
  fullPercent: number
): BiteSizedMilestone {
  if (total <= 0) {
    return {
      isEarly: false,
      isFirstMilestone: false,
      current: 0,
      target: 0,
      total: 0,
      barPercent: 0,
    };
  }

  const solvedPct = Math.round((answered / total) * 100);
  const isEarly = total >= 20 && answered < 25 && solvedPct < 25;

  if (!isEarly) {
    return {
      isEarly: false,
      isFirstMilestone: false,
      current: answered,
      target: total,
      total,
      barPercent: answered > 0 ? Math.max(fullPercent, solvedPct, 4) : 0,
    };
  }

  const target =
    MILESTONE_STEPS.find((step) => step > answered && step <= total) ??
    Math.min(15, total);
  const isFirstMilestone = target <= 10;
  const barPercent =
    answered > 0
      ? Math.min(100, Math.max(8, Math.round((answered / target) * 100)))
      : 0;

  return {
    isEarly: true,
    isFirstMilestone,
    current: answered,
    target,
    total,
    barPercent,
  };
}

export interface BalancedExamModel {
  id: string;
  index: number;
  code: string;
  questions: Question[];
  lectureBreakdown: Record<string, number>;
}

/**
 * Splits a subject's question bank into balanced, non-repeating Exam Models.
 * Uses 30 questions per model for full banks; cleanly splits smaller starter banks
 * into 3 even models so every lecture is represented across models.
 */
export function buildBalancedModels(
  questions: Question[],
  lectures: Lecture[],
  preferredChunkSize = 30
): BalancedExamModel[] {
  if (!questions.length) return [];

  let modelCount: number;
  if (questions.length >= preferredChunkSize * 2) {
    modelCount = Math.ceil(questions.length / preferredChunkSize);
  } else if (questions.length >= 12) {
    modelCount = 3;
  } else if (questions.length >= 6) {
    modelCount = 2;
  } else {
    modelCount = 1;
  }

  // Group deterministically by lecture so each model gets an even spread of lectures
  const lectureOrder = new Map<string, number>();
  lectures.forEach((lec, idx) => lectureOrder.set(lec.id, idx));

  const sorted = [...questions].sort((a, b) => {
    const la = lectureOrder.get(a.lectureId) ?? 999;
    const lb = lectureOrder.get(b.lectureId) ?? 999;
    if (la !== lb) return la - lb;
    return a.id.localeCompare(b.id);
  });

  const buckets: Question[][] = Array.from({ length: modelCount }, () => []);
  sorted.forEach((q, idx) => {
    buckets[idx % modelCount].push(q);
  });

  return buckets
    .filter((bucket) => bucket.length > 0)
    .map((bucket, idx) => {
      const lectureBreakdown: Record<string, number> = {};
      for (const q of bucket) {
        lectureBreakdown[q.lectureId] =
          (lectureBreakdown[q.lectureId] ?? 0) + 1;
      }
      const num = idx + 1;
      return {
        id: `model-${String(num).padStart(2, "0")}`,
        index: num,
        code: `M${String(num).padStart(2, "0")}`,
        questions: bucket,
        lectureBreakdown,
      };
    });
}

export interface SmartSessionBreakdown {
  mistakes: number;
  difficult: number;
  unseenDoctor: number;
  weakestLecture: number;
  total: number;
}

export interface SmartSessionPlan {
  subjectId: string;
  questions: Question[];
  breakdown: SmartSessionBreakdown;
}

function interleaveByLecture(pool: Question[]): Question[] {
  const byLecture = new Map<string, Question[]>();
  for (const q of pool) {
    const arr = byLecture.get(q.lectureId);
    if (arr) arr.push(q);
    else byLecture.set(q.lectureId, [q]);
  }
  const buckets = Array.from(byLecture.values());
  const result: Question[] = [];
  let cursor = 0;
  let added = true;
  while (added) {
    added = false;
    for (const bucket of buckets) {
      if (cursor < bucket.length) {
        result.push(bucket[cursor]);
        added = true;
      }
    }
    cursor += 1;
  }
  return result;
}

/**
 * Builds a prioritized 10-Min Smart Session (default 12 questions):
 *  1. Unmastered mistakes (`needs_practice` then `improving`)
 *  2. Auto-flagged difficult questions (`wrongCount >= 2`)
 *  3. Unsolved Doctor's Bank questions (balanced across lectures)
 *  4. Balanced mix from weakest lecture (then remaining bank)
 */
export function buildSmartSession(
  subjectId: string,
  questions: Question[],
  masteryState: SubjectMasteryData,
  count = 12
): SmartSessionPlan {
  const target = Math.min(Math.max(0, count), questions.length);
  const picked: Question[] = [];
  const pickedIds = new Set<string>();
  const breakdown: SmartSessionBreakdown = {
    mistakes: 0,
    difficult: 0,
    unseenDoctor: 0,
    weakestLecture: 0,
    total: 0,
  };

  const addFrom = (
    candidates: Question[],
    bucketKey: keyof Omit<SmartSessionBreakdown, "total">
  ) => {
    for (const q of candidates) {
      if (picked.length >= target) break;
      if (pickedIds.has(q.id)) continue;
      picked.push(q);
      pickedIds.add(q.id);
      breakdown[bucketKey] += 1;
    }
  };

  // 1. Unmastered mistakes (needs_practice first, then improving, higher wrongCount first)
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
      if (rb.wrongCount !== ra.wrongCount) return rb.wrongCount - ra.wrongCount;
      return rb.lastAttemptDate.localeCompare(ra.lastAttemptDate);
    });
  addFrom(unmasteredMistakes, "mistakes");

  // 2. Auto-flagged difficult questions (wrongCount >= 2)
  const difficultPool = questions
    .filter((q) => {
      if (pickedIds.has(q.id)) return false;
      const rec = masteryState.questions[q.id];
      return Boolean(rec && (rec.isDifficult || rec.wrongCount >= 2));
    })
    .sort((a, b) => {
      const ra = masteryState.questions[a.id]!;
      const rb = masteryState.questions[b.id]!;
      return rb.wrongCount - ra.wrongCount;
    });
  addFrom(difficultPool, "difficult");

  // 3. Unsolved Doctor's Bank questions (interleaved across lectures)
  const unseenDoctor = interleaveByLecture(
    questions.filter(
      (q) =>
        !pickedIds.has(q.id) &&
        !masteryState.questions[q.id] &&
        q.sourceBadge === "doctor"
    )
  );
  addFrom(unseenDoctor, "unseenDoctor");

  // 4. Balanced mix from weakest lecture, then remaining unseen, then remaining bank
  if (picked.length < target) {
    const lectureStats = new Map<
      string,
      { attempted: number; correct: number; wrong: number }
    >();
    for (const q of questions) {
      const rec = masteryState.questions[q.id];
      if (!rec) continue;
      const cur = lectureStats.get(q.lectureId) ?? {
        attempted: 0,
        correct: 0,
        wrong: 0,
      };
      cur.attempted += 1;
      if (rec.isCorrect) cur.correct += 1;
      else cur.wrong += 1;
      lectureStats.set(q.lectureId, cur);
    }

    const weakestLectures = Array.from(lectureStats.entries())
      .filter(([, s]) => s.attempted > 0)
      .sort((a, b) => {
        const accA = a[1].correct / a[1].attempted;
        const accB = b[1].correct / b[1].attempted;
        if (accA !== accB) return accA - accB;
        return b[1].wrong - a[1].wrong;
      })
      .map(([lecId]) => lecId);

    for (const lecId of weakestLectures) {
      if (picked.length >= target) break;
      const lecPool = questions.filter(
        (q) => !pickedIds.has(q.id) && q.lectureId === lecId
      );
      addFrom(lecPool, "weakestLecture");
    }
  }

  if (picked.length < target) {
    const remainingUnsolved = interleaveByLecture(
      questions.filter(
        (q) => !pickedIds.has(q.id) && !masteryState.questions[q.id]
      )
    );
    addFrom(remainingUnsolved, "unseenDoctor");
  }

  if (picked.length < target) {
    const remainingAll = interleaveByLecture(
      questions.filter((q) => !pickedIds.has(q.id))
    );
    addFrom(remainingAll, "weakestLecture");
  }

  breakdown.total = picked.length;
  return {
    subjectId,
    questions: picked,
    breakdown,
  };
}
