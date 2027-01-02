import { resolveSubjectId } from "@/content/aliases";
import { safeStorage } from "@/lib/safe-storage";
import type { AcademicTrack, WorkspaceTab } from "@/types/curriculum";

export type ThemeMode = "light" | "dark";
export type UiLanguage = "en" | "ar";
export type ExplanationLanguage = "ar" | "en";

export interface LastVisitedState {
  subjectId: string;
  tab?: WorkspaceTab;
  lessonId?: string;
  updatedAt: string;
}

export interface SubjectProgress {
  masteredQuestionIds: string[];
  answeredQuestionIds: string[];
  completedLectureIds: string[];
  completedLessonIds: string[];
}

export interface MistakeReportRecord {
  id: string;
  context: string;
  message: string;
  createdAt: string;
}

export interface RaimStoredState {
  version: 1;
  theme: ThemeMode;
  uiLang: UiLanguage;
  explanationLang: ExplanationLanguage;
  soundEnabled: boolean;
  selectedTrack: AcademicTrack;
  manualCompletedSubjectIds: string[];
  displayName?: string;
  lastVisited: LastVisitedState;
  progress: Record<string, SubjectProgress>;
  reports: MistakeReportRecord[];
}

export const STORAGE_KEY = "raim:state:v1";
export const INTRO_SESSION_KEY = "raim:intro:seen:v1";
export const FALLBACK_DEFAULT_SUBJECT_ID = "cse014";
export const SENTINEL_DEFAULT_UPDATED_AT = "2026-12-27T00:00:00.000Z";

export const DEFAULT_STATE: RaimStoredState = {
  version: 1,
  theme: "dark",
  uiLang: "ar",
  explanationLang: "ar",
  soundEnabled: true,
  selectedTrack: "CS",
  manualCompletedSubjectIds: [],
  lastVisited: {
    subjectId: FALLBACK_DEFAULT_SUBJECT_ID,
    tab: "overview",
    updatedAt: SENTINEL_DEFAULT_UPDATED_AT,
  },
  progress: {},
  reports: [],
};

const VALID_TRACKS: ReadonlySet<string> = new Set(["CS", "AI", "CSE", "AIE"]);

const VALID_TABS: ReadonlySet<string> = new Set([
  "overview",
  "learn",
  "practice",
  "review",
  "banks",
  "mistakes",
  "exam-night",
  "practical",
]);

function isValidTrack(value: unknown): value is AcademicTrack {
  return typeof value === "string" && VALID_TRACKS.has(value);
}

function isValidTheme(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark";
}

function isValidLang(value: unknown): value is UiLanguage {
  return value === "en" || value === "ar";
}

function isValidTab(value: unknown): value is WorkspaceTab {
  return typeof value === "string" && VALID_TABS.has(value);
}

function sanitizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function mergeUniqueStrings(a: string[], b: string[]): string[] {
  if (!a.length) return b;
  if (!b.length) return a;
  return Array.from(new Set([...a, ...b]));
}

/**
 * Sanitizes and idempotently migrates legacy subject IDs
 * (arabic-101 -> lan011, mgt-101 -> mgt101, cs-101 -> cse014, math-101 -> mat114)
 * without losing any saved lesson or question progress.
 */
function sanitizeProgress(raw: unknown): Record<string, SubjectProgress> {
  if (!raw || typeof raw !== "object") return {};
  const result: Record<string, SubjectProgress> = {};
  for (const [rawSubjectId, entry] of Object.entries(
    raw as Record<string, unknown>
  )) {
    if (!entry || typeof entry !== "object") continue;
    const subjectId = resolveSubjectId(rawSubjectId);
    const record = entry as Record<string, unknown>;
    const incoming: SubjectProgress = {
      masteredQuestionIds: sanitizeStringArray(record.masteredQuestionIds),
      answeredQuestionIds: sanitizeStringArray(record.answeredQuestionIds),
      completedLectureIds: sanitizeStringArray(record.completedLectureIds),
      completedLessonIds: sanitizeStringArray(record.completedLessonIds),
    };
    const existing = result[subjectId];
    if (existing) {
      result[subjectId] = {
        masteredQuestionIds: mergeUniqueStrings(
          existing.masteredQuestionIds,
          incoming.masteredQuestionIds
        ),
        answeredQuestionIds: mergeUniqueStrings(
          existing.answeredQuestionIds,
          incoming.answeredQuestionIds
        ),
        completedLectureIds: mergeUniqueStrings(
          existing.completedLectureIds,
          incoming.completedLectureIds
        ),
        completedLessonIds: mergeUniqueStrings(
          existing.completedLessonIds,
          incoming.completedLessonIds
        ),
      };
    } else {
      result[subjectId] = incoming;
    }
  }
  return result;
}

function sanitizeReports(raw: unknown): MistakeReportRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is MistakeReportRecord => {
      if (!item || typeof item !== "object") return false;
      const rec = item as Record<string, unknown>;
      return (
        typeof rec.id === "string" &&
        typeof rec.context === "string" &&
        typeof rec.message === "string" &&
        typeof rec.createdAt === "string"
      );
    })
    .slice(0, 50);
}

export function sanitizeStoredState(raw: unknown): RaimStoredState {
  if (!raw || typeof raw !== "object") return DEFAULT_STATE;
  const parsed = raw as Partial<RaimStoredState>;
  const lastVisitedRaw = parsed.lastVisited as
    | (Partial<LastVisitedState> & { lectureId?: string })
    | undefined;

  const lastVisited: LastVisitedState =
    lastVisitedRaw && typeof lastVisitedRaw.subjectId === "string"
      ? {
          subjectId: resolveSubjectId(lastVisitedRaw.subjectId),
          tab: isValidTab(lastVisitedRaw.tab)
            ? lastVisitedRaw.tab
            : "overview",
          lessonId:
            typeof lastVisitedRaw.lessonId === "string"
              ? lastVisitedRaw.lessonId
              : typeof lastVisitedRaw.lectureId === "string"
                ? lastVisitedRaw.lectureId
                : undefined,
          updatedAt:
            typeof lastVisitedRaw.updatedAt === "string"
              ? lastVisitedRaw.updatedAt
              : DEFAULT_STATE.lastVisited.updatedAt,
        }
      : DEFAULT_STATE.lastVisited;

  return {
    version: 1,
    theme: isValidTheme(parsed.theme) ? parsed.theme : DEFAULT_STATE.theme,
    uiLang: isValidLang(parsed.uiLang) ? parsed.uiLang : DEFAULT_STATE.uiLang,
    explanationLang: isValidLang(parsed.explanationLang)
      ? parsed.explanationLang
      : DEFAULT_STATE.explanationLang,
    soundEnabled:
      typeof parsed.soundEnabled === "boolean"
        ? parsed.soundEnabled
        : DEFAULT_STATE.soundEnabled,
    selectedTrack: isValidTrack(parsed.selectedTrack)
      ? parsed.selectedTrack
      : DEFAULT_STATE.selectedTrack,
    manualCompletedSubjectIds: Array.from(
      new Set(
        sanitizeStringArray(parsed.manualCompletedSubjectIds).map((id) =>
          resolveSubjectId(id)
        )
      )
    ),
    displayName:
      typeof parsed.displayName === "string" && parsed.displayName.trim()
        ? parsed.displayName.trim().slice(0, 40)
        : undefined,
    lastVisited,
    progress: sanitizeProgress(parsed.progress),
    reports: sanitizeReports(parsed.reports),
  };
}

export function readStoredState(): RaimStoredState {
  if (!safeStorage.isAvailable()) return DEFAULT_STATE;

  const raw = safeStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return DEFAULT_STATE;
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    const sanitized = sanitizeStoredState(parsed);
    // Persist migrated state idempotently if legacy subject IDs or new defaults were upgraded
    if (JSON.stringify(parsed) !== JSON.stringify(sanitized)) {
      writeStoredState(sanitized);
    }
    return sanitized;
  } catch {
    return DEFAULT_STATE;
  }
}

export function writeStoredState(state: RaimStoredState): void {
  safeStorage.setJson(STORAGE_KEY, state);
}

export function getMasteryPercent(
  progress: Record<string, SubjectProgress>,
  subjectId: string,
  totalQuestions: number
): number {
  if (totalQuestions <= 0) return 0;
  const canonicalId = resolveSubjectId(subjectId);
  const mastered = progress[canonicalId]?.masteredQuestionIds.length ?? 0;
  return Math.min(100, Math.round((mastered / totalQuestions) * 100));
}

export function exportStoredStateJson(state: RaimStoredState): string {
  return JSON.stringify(state, null, 2);
}
