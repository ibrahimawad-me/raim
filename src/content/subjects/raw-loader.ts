import { resolveSubjectId } from "@/content/aliases";
import type {
  ExamNightSheet,
  LearnWorkedExampleTraceTable,
  Lecture,
  PdfResource,
  PracticalProblem,
  Question,
  QuestionSourceBadge,
  QuestionType,
  SubjectContentBundle,
  WrittenProblem,
} from "@/types/curriculum";
import { ARABIC_101_RAW } from "@/content/subjects/arabic-101";
import { MGT_101_RAW } from "@/content/subjects/mgt-101";
import generatedPdfsRaw from "@/content/generated/pdfs.json";

import psc101Questions from "@/content/subjects/psc101/questions.json";
import psc101Learn from "@/content/subjects/psc101/learn.json";
import psc101ExamNight from "@/content/subjects/psc101/exam-night.json";

import phy211Questions from "@/content/subjects/phy211/questions.json";
import phy211Learn from "@/content/subjects/phy211/learn.json";
import phy211ExamNight from "@/content/subjects/phy211/exam-night.json";

import cse014Questions from "@/content/subjects/cse014/questions.json";
import cse014Learn from "@/content/subjects/cse014/learn.json";
import cse014ExamNight from "@/content/subjects/cse014/exam-night.json";

import lan011Questions from "@/content/subjects/lan011/questions.json";
import lan011Learn from "@/content/subjects/lan011/learn.json";
import lan011ExamNight from "@/content/subjects/lan011/exam-night.json";

import mgt101Questions from "@/content/subjects/mgt101/questions.json";
import mgt101Learn from "@/content/subjects/mgt101/learn.json";
import mgt101ExamNight from "@/content/subjects/mgt101/exam-night.json";

import mat111Questions from "@/content/subjects/mat111/questions.json";
import mat111Learn from "@/content/subjects/mat111/learn.json";
import mat111ExamNight from "@/content/subjects/mat111/exam-night.json";

import mat114Questions from "@/content/subjects/mat114/questions.json";
import mat114Learn from "@/content/subjects/mat114/learn.json";
import mat114ExamNight from "@/content/subjects/mat114/exam-night.json";
import mat114Written from "@/content/subjects/mat114/written.json";

import phy212Questions from "@/content/subjects/phy212/questions.json";
import phy212Learn from "@/content/subjects/phy212/learn.json";
import phy212ExamNight from "@/content/subjects/phy212/exam-night.json";

import mat123Questions from "@/content/subjects/mat123/questions.json";
import mat123Learn from "@/content/subjects/mat123/learn.json";
import mat123ExamNight from "@/content/subjects/mat123/exam-night.json";

export type RawSubjectPayload = Omit<SubjectContentBundle, "subject">;

interface RawJsonQuestion {
  id: string;
  subjectId?: string;
  lectureId?: string;
  type?: QuestionType;
  sourceBadge?: QuestionSourceBadge;
  question?: string;
  prompt?: string;
  code?: string;
  imageUrl?: string;
  imageAlt?: string;
  options: string[];
  correctAnswerText?: string;
  correctIndex?: number;
  hintAr?: string;
  explanation?: string;
  explanationAr?: string;
  explanationEn?: string;
  traceTable?: LearnWorkedExampleTraceTable;
  conflictNote?: string;
}

const VALID_SOURCE_BADGES: ReadonlySet<QuestionSourceBadge> = new Set([
  "doctor",
  "past-exam",
  "lab-assignment",
  "lecture",
]);

function normalizeSourceBadge(badge?: string): QuestionSourceBadge {
  if (badge && VALID_SOURCE_BADGES.has(badge as QuestionSourceBadge)) {
    return badge as QuestionSourceBadge;
  }
  return "doctor";
}

const generatedPdfs = (generatedPdfsRaw as PdfResource[]).map((item) => ({
  ...item,
  subjectId: resolveSubjectId(item.subjectId),
}));

function inferQuestionType(options: string[], explicit?: QuestionType): QuestionType {
  if (explicit === "mcq" || explicit === "tf") return explicit;
  if (options.length === 2) {
    const norm = options.map((o) => o.trim().toLowerCase());
    if (
      (norm.includes("true") && norm.includes("false")) ||
      (norm.includes("صواب") && norm.includes("خطأ")) ||
      (norm.includes("صح") && norm.includes("خطأ"))
    ) {
      return "tf";
    }
  }
  return "mcq";
}

function normalizeQuestion(
  raw: RawJsonQuestion,
  subjectId: string
): Question {
  const options = Array.isArray(raw.options) ? raw.options : [];
  let correctAnswerText =
    typeof raw.correctAnswerText === "string" ? raw.correctAnswerText : "";

  if (
    !correctAnswerText &&
    typeof raw.correctIndex === "number" &&
    raw.correctIndex >= 0 &&
    raw.correctIndex < options.length
  ) {
    correctAnswerText = options[raw.correctIndex];
  }

  return {
    id: raw.id,
    subjectId,
    lectureId: raw.lectureId || `${subjectId}-lec-1`,
    type: inferQuestionType(options, raw.type),
    sourceBadge: normalizeSourceBadge(raw.sourceBadge),
    question: raw.question ?? raw.prompt ?? "",
    ...(raw.code ? { code: raw.code } : {}),
    ...(raw.imageUrl ? { imageUrl: raw.imageUrl } : {}),
    ...(raw.imageAlt ? { imageAlt: raw.imageAlt } : {}),
    options,
    correctAnswerText,
    ...(typeof raw.correctIndex === "number"
      ? { correctIndex: raw.correctIndex }
      : {}),
    ...(raw.hintAr ? { hintAr: raw.hintAr } : {}),
    explanation: raw.explanation ?? raw.explanationAr ?? raw.explanationEn ?? "",
    ...(raw.explanationAr ? { explanationAr: raw.explanationAr } : {}),
    ...(raw.explanationEn ? { explanationEn: raw.explanationEn } : {}),
    ...(raw.traceTable ? { traceTable: raw.traceTable } : {}),
    ...(raw.conflictNote ? { conflictNote: raw.conflictNote } : {}),
  };
}

function normalizeLectures(rawLectures: Lecture[], subjectId: string): Lecture[] {
  return rawLectures.map((lec, idx) => ({
    ...lec,
    subjectId,
    number: typeof lec.number === "number" ? lec.number : idx + 1,
    updatedAt: lec.updatedAt || "2026-12-28",
  }));
}

function normalizePracticalProblems(
  problems: PracticalProblem[] | undefined,
  subjectId: string
): PracticalProblem[] | undefined {
  if (!problems || problems.length === 0) return undefined;
  return problems.map((p) => ({
    ...p,
    subjectId,
  }));
}

function isNonEmptyExamNight(sheet?: Partial<ExamNightSheet> | null): sheet is ExamNightSheet {
  if (!sheet || typeof sheet !== "object") return false;
  const kn = Array.isArray(sheet.keyNumbers) ? sheet.keyNumbers.length : 0;
  const dist = Array.isArray(sheet.distinctions) ? sheet.distinctions.length : 0;
  const form = Array.isArray(sheet.keyFormulasOrProofs)
    ? sheet.keyFormulasOrProofs.length
    : 0;
  return kn + dist + form > 0;
}

function mergeExamNightSheets(
  base?: ExamNightSheet,
  extra?: Partial<ExamNightSheet> | null
): ExamNightSheet | undefined {
  const hasBase = isNonEmptyExamNight(base);
  const hasExtra = isNonEmptyExamNight(extra);
  if (!hasBase && !hasExtra) return undefined;
  if (hasBase && !hasExtra) return base;
  if (!hasBase && hasExtra) {
    return {
      keyNumbers: extra.keyNumbers ?? [],
      distinctions: extra.distinctions ?? [],
      keyFormulasOrProofs: extra.keyFormulasOrProofs ?? [],
    };
  }
  return {
    keyNumbers: [...(base?.keyNumbers ?? []), ...(extra?.keyNumbers ?? [])],
    distinctions: [...(base?.distinctions ?? []), ...(extra?.distinctions ?? [])],
    keyFormulasOrProofs: [
      ...(base?.keyFormulasOrProofs ?? []),
      ...(extra?.keyFormulasOrProofs ?? []),
    ],
  };
}

function normalizeWrittenProblems(
  rawWritten: unknown,
  subjectId: string
): WrittenProblem[] {
  if (!Array.isArray(rawWritten) || rawWritten.length === 0) return [];
  return (rawWritten as WrittenProblem[]).map((item, idx) => ({
    ...item,
    lectureId: item.lectureId || `${subjectId}-lec-1`,
    number: typeof item.number === "number" ? item.number : idx + 1,
    sourceBadge: normalizeSourceBadge(item.sourceBadge),
    solutionStepsEn: Array.isArray(item.solutionStepsEn)
      ? item.solutionStepsEn
      : [],
    solutionStepsAr: Array.isArray(item.solutionStepsAr)
      ? item.solutionStepsAr
      : [],
  }));
}

function buildPayload(
  subjectId: string,
  params: {
    base?: Omit<SubjectContentBundle, "subject" | "pdfs">;
    jsonQuestions?: unknown;
    jsonLearn?: unknown;
    jsonExamNight?: unknown;
    jsonWritten?: unknown;
  }
): RawSubjectPayload {
  const baseLectures = params.base?.lectures ?? [];
  const extraLectures = Array.isArray(params.jsonLearn)
    ? (params.jsonLearn as Lecture[])
    : [];
  const lectures = normalizeLectures(
    [...baseLectures, ...extraLectures],
    subjectId
  );

  const baseQuestions = (params.base?.questions ?? []) as RawJsonQuestion[];
  const extraQuestions = Array.isArray(params.jsonQuestions)
    ? (params.jsonQuestions as RawJsonQuestion[])
    : [];
  const questions = [...baseQuestions, ...extraQuestions].map((q) =>
    normalizeQuestion(q, subjectId)
  );

  const pdfs = generatedPdfs.filter((p) => p.subjectId === subjectId);
  const examNightSheet = mergeExamNightSheets(
    params.base?.examNightSheet,
    params.jsonExamNight as Partial<ExamNightSheet> | null
  );
  const practicalProblems = normalizePracticalProblems(
    params.base?.practicalProblems,
    subjectId
  );
  const writtenProblems = normalizeWrittenProblems(
    params.jsonWritten,
    subjectId
  );

  return {
    lectures,
    pdfs,
    ...(examNightSheet ? { examNightSheet } : {}),
    questions,
    ...(writtenProblems.length > 0 ? { writtenProblems } : {}),
    ...(practicalProblems ? { practicalProblems } : {}),
  };
}

export const RAW_BUNDLES: Record<string, RawSubjectPayload> = {
  psc101: buildPayload("psc101", {
    jsonQuestions: psc101Questions,
    jsonLearn: psc101Learn,
    jsonExamNight: psc101ExamNight,
  }),
  phy211: buildPayload("phy211", {
    jsonQuestions: phy211Questions,
    jsonLearn: phy211Learn,
    jsonExamNight: phy211ExamNight,
  }),
  cse014: buildPayload("cse014", {
    jsonQuestions: cse014Questions,
    jsonLearn: cse014Learn,
    jsonExamNight: cse014ExamNight,
  }),
  lan011: buildPayload("lan011", {
    base: ARABIC_101_RAW,
    jsonQuestions: lan011Questions,
    jsonLearn: lan011Learn,
    jsonExamNight: lan011ExamNight,
  }),
  mgt101: buildPayload("mgt101", {
    base: MGT_101_RAW,
    jsonQuestions: mgt101Questions,
    jsonLearn: mgt101Learn,
    jsonExamNight: mgt101ExamNight,
  }),
  mat111: buildPayload("mat111", {
    jsonQuestions: mat111Questions,
    jsonLearn: mat111Learn,
    jsonExamNight: mat111ExamNight,
  }),
  mat114: buildPayload("mat114", {
    jsonQuestions: mat114Questions,
    jsonLearn: mat114Learn,
    jsonExamNight: mat114ExamNight,
    jsonWritten: mat114Written,
  }),
  phy212: buildPayload("phy212", {
    jsonQuestions: phy212Questions,
    jsonLearn: phy212Learn,
    jsonExamNight: phy212ExamNight,
  }),
  mat123: buildPayload("mat123", {
    jsonQuestions: mat123Questions,
    jsonLearn: mat123Learn,
    jsonExamNight: mat123ExamNight,
  }),
};
