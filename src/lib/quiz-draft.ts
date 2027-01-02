import { resolveSubjectId } from "@/content/aliases";
import { safeStorage } from "@/lib/safe-storage";
import type { QuizSessionMode } from "@/lib/mastery";
import type { QuestionSourceBadge } from "@/types/curriculum";

export const QUIZ_DRAFT_KEY_PREFIX = "raim:quiz-draft:";
export const MAX_QUIZ_DRAFT_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export interface QuizDraftFilterSnapshot {
  lectures: string[];
  sources: QuestionSourceBadge[];
  mastery: string[];
  search?: string;
  title?: string;
  mode?: QuizSessionMode;
  rapidFire?: boolean;
  timerInitialSec?: number;
  timerRemainingSec?: number;
  optionOrders?: Record<string, string[]>;
  flags?: Record<string, boolean>;
}

export interface QuizDraft {
  courseId: string;
  questionIds: string[];
  answers: Record<string, string>;
  currentIndex: number;
  filterSnapshot: QuizDraftFilterSnapshot;
  elapsedSeconds: number;
  updatedAt: string;
}

export function getQuizDraftKey(courseId: string): string {
  return `${QUIZ_DRAFT_KEY_PREFIX}${resolveSubjectId(courseId)}`;
}

function isFreshDraft(updatedAt: string, nowMs: number = Date.now()): boolean {
  const ts = Date.parse(updatedAt);
  if (Number.isNaN(ts)) return false;
  return nowMs - ts >= 0 && nowMs - ts < MAX_QUIZ_DRAFT_AGE_MS;
}

function sanitizeDraft(raw: unknown, courseId: string): QuizDraft | null {
  if (!raw || typeof raw !== "object") return null;
  const rec = raw as Record<string, unknown>;

  if (!Array.isArray(rec.questionIds)) return null;
  const questionIds = rec.questionIds.filter(
    (id): id is string => typeof id === "string" && id.trim().length > 0
  );
  if (questionIds.length === 0) return null;

  const updatedAt =
    typeof rec.updatedAt === "string" ? rec.updatedAt : "";
  if (!isFreshDraft(updatedAt)) return null;

  const validIdSet = new Set(questionIds);
  const answers: Record<string, string> = {};
  if (rec.answers && typeof rec.answers === "object") {
    for (const [qId, val] of Object.entries(
      rec.answers as Record<string, unknown>
    )) {
      if (validIdSet.has(qId) && typeof val === "string") {
        answers[qId] = val;
      }
    }
  }

  const rawSnap =
    rec.filterSnapshot && typeof rec.filterSnapshot === "object"
      ? (rec.filterSnapshot as Record<string, unknown>)
      : {};

  const optionOrders: Record<string, string[]> = {};
  if (rawSnap.optionOrders && typeof rawSnap.optionOrders === "object") {
    for (const [qId, opts] of Object.entries(
      rawSnap.optionOrders as Record<string, unknown>
    )) {
      if (validIdSet.has(qId) && Array.isArray(opts)) {
        const cleanOpts = opts.filter(
          (item): item is string => typeof item === "string"
        );
        if (cleanOpts.length >= 2) {
          optionOrders[qId] = cleanOpts;
        }
      }
    }
  }

  const flags: Record<string, boolean> = {};
  if (rawSnap.flags && typeof rawSnap.flags === "object") {
    for (const [qId, flagVal] of Object.entries(
      rawSnap.flags as Record<string, unknown>
    )) {
      if (validIdSet.has(qId) && flagVal === true) {
        flags[qId] = true;
      }
    }
  }

  const currentIndex =
    typeof rec.currentIndex === "number" && Number.isFinite(rec.currentIndex)
      ? Math.max(0, Math.min(questionIds.length - 1, Math.floor(rec.currentIndex)))
      : 0;

  const elapsedSeconds =
    typeof rec.elapsedSeconds === "number" &&
    Number.isFinite(rec.elapsedSeconds) &&
    rec.elapsedSeconds >= 0
      ? Math.floor(rec.elapsedSeconds)
      : 0;

  const filterSnapshot: QuizDraftFilterSnapshot = {
    lectures: Array.isArray(rawSnap.lectures)
      ? rawSnap.lectures.filter((s): s is string => typeof s === "string")
      : [],
    sources: Array.isArray(rawSnap.sources)
      ? (rawSnap.sources.filter(
          (s): s is QuestionSourceBadge =>
            s === "doctor" ||
            s === "past-exam" ||
            s === "lab-assignment" ||
            s === "lecture"
        ))
      : [],
    mastery: Array.isArray(rawSnap.mastery)
      ? rawSnap.mastery.filter((s): s is string => typeof s === "string")
      : [],
    ...(typeof rawSnap.search === "string" ? { search: rawSnap.search } : {}),
    ...(typeof rawSnap.title === "string" ? { title: rawSnap.title } : {}),
    ...(rawSnap.mode === "exam" || rawSnap.mode === "practice"
      ? { mode: rawSnap.mode }
      : {}),
    ...(typeof rawSnap.rapidFire === "boolean"
      ? { rapidFire: rawSnap.rapidFire }
      : {}),
    ...(typeof rawSnap.timerInitialSec === "number"
      ? { timerInitialSec: Math.max(0, Math.floor(rawSnap.timerInitialSec)) }
      : {}),
    ...(typeof rawSnap.timerRemainingSec === "number"
      ? { timerRemainingSec: Math.max(0, Math.floor(rawSnap.timerRemainingSec)) }
      : {}),
    ...(Object.keys(optionOrders).length > 0 ? { optionOrders } : {}),
    ...(Object.keys(flags).length > 0 ? { flags } : {}),
  };

  return {
    courseId: resolveSubjectId(courseId),
    questionIds,
    answers,
    currentIndex,
    filterSnapshot,
    elapsedSeconds,
    updatedAt,
  };
}

export function saveQuizDraft(
  courseId: string,
  draft: Omit<QuizDraft, "courseId" | "updatedAt"> & { updatedAt?: string }
): void {
  if (!safeStorage.isAvailable() || draft.questionIds.length === 0) return;
  const canonicalId = resolveSubjectId(courseId);
  const payload: QuizDraft = {
    courseId: canonicalId,
    questionIds: draft.questionIds,
    answers: draft.answers,
    currentIndex: draft.currentIndex,
    filterSnapshot: draft.filterSnapshot,
    elapsedSeconds: draft.elapsedSeconds,
    updatedAt: draft.updatedAt ?? new Date().toISOString(),
  };
  safeStorage.setJson(getQuizDraftKey(canonicalId), payload);
}

export function readQuizDraft(courseId: string): QuizDraft | null {
  if (!safeStorage.isAvailable()) return null;
  const canonicalId = resolveSubjectId(courseId);
  const key = getQuizDraftKey(canonicalId);
  const raw = safeStorage.getJson<unknown>(key, null);
  if (raw === null) return null;

  const valid = sanitizeDraft(raw, canonicalId);
  if (!valid) {
    // Auto-clean expired (>= 7 days) or corrupted drafts
    safeStorage.removeItem(key);
    return null;
  }
  return valid;
}

export function clearQuizDraft(courseId: string): void {
  safeStorage.removeItem(getQuizDraftKey(courseId));
}

export function readAllActiveQuizDrafts(courseIds: readonly string[]): QuizDraft[] {
  if (!safeStorage.isAvailable()) return [];
  const drafts: QuizDraft[] = [];
  const seen = new Set<string>();
  for (const id of courseIds) {
    const canonical = resolveSubjectId(id);
    if (seen.has(canonical)) continue;
    seen.add(canonical);
    const draft = readQuizDraft(canonical);
    if (draft && draft.questionIds.length > 0) {
      drafts.push(draft);
    }
  }
  return drafts.sort(
    (a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)
  );
}

export function clearAllQuizDrafts(courseIds: readonly string[]): void {
  const keys = courseIds.map((id) => getQuizDraftKey(id));
  safeStorage.clearKeys(keys);
}
