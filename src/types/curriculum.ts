export type AcademicLevel = 1 | 2 | 3 | 4;
export type AcademicSemester = 1 | 2;
export type ContentLanguage = "ar" | "en";
export type SubjectStatus = "active" | "completed" | "coming_soon";

export type PrimaryWorkspaceTab =
  | "learn"
  | "practice"
  | "review"
  | "exam-night";

export type WorkspaceTab =
  | PrimaryWorkspaceTab
  | "overview"
  | "banks"
  | "mistakes"
  | "practical";

export interface Subject {
  id: string;
  code: string;
  title: string;
  titleAr: string;
  level: AcademicLevel;
  semester: AcademicSemester;
  lang: ContentLanguage;
  updatedAt: string;
  verificationBadge: string;
  verificationBadgeAr: string;
  status: SubjectStatus;
  description: string;
  descriptionAr: string;
  questionCount: number;
  mcqCount: number;
  tfCount: number;
  lectureCount: number;
  hasPracticalLab?: boolean;
  /** ISO datetime string with Cairo offset (e.g. "2026-12-30T13:00:00+02:00") */
  examDate?: string;
}

export interface LearnBulletsBlock {
  type: "bullets";
  title?: string;
  items: string[];
}

export interface LearnCompareBlock {
  type: "compare";
  title?: string;
  headers: string[];
  rows: string[][];
}

export interface LearnCodeBlock {
  type: "code";
  language: "csharp" | "cpp" | "cs";
  filename?: string;
  code: string;
  caption?: string;
}

export interface LearnFormulaSymbol {
  symbol: string;
  meaning: string;
  unit?: string;
}

export interface LearnFormulaWorkedExample {
  given: string;
  steps: string[];
  result: string;
}

export interface LearnFormulaBlock {
  type: "formula";
  title?: string;
  latex: string;
  symbols: LearnFormulaSymbol[];
  workedExample?: LearnFormulaWorkedExample;
}

export interface LearnTrapsBlock {
  type: "traps";
  title?: string;
  items: string[];
}

export interface LearnIntuitionBlock {
  type: "intuition";
  title: string;
  body: string;
  keyTakeaway?: string;
}

export interface LearnDecisionMatrixBlock {
  type: "decisionMatrix";
  title: string;
  headers: string[];
  rows: string[][];
}

export interface LearnWorkedExampleTraceTable {
  headers: string[];
  rows: string[][];
}

export interface LearnWorkedExampleBlock {
  type: "workedExample";
  title: string;
  problem: string;
  code?: string;
  steps: string[];
  traceTable?: LearnWorkedExampleTraceTable;
  finalAnswer: string;
}

export interface LearnSelfCheckItem {
  question: string;
  code?: string;
  answer: string;
  explanation?: string;
}

export interface LearnSelfCheckBlock {
  type: "selfCheck";
  title?: string;
  items: LearnSelfCheckItem[];
}

export type LearnBlock =
  | LearnBulletsBlock
  | LearnCompareBlock
  | LearnCodeBlock
  | LearnFormulaBlock
  | LearnTrapsBlock
  | LearnIntuitionBlock
  | LearnDecisionMatrixBlock
  | LearnWorkedExampleBlock
  | LearnSelfCheckBlock;

export interface LessonSection {
  id: string;
  number: string;
  title: string;
  guidingQuestion: string;
  content: string;
  isExamFocused?: boolean;
  updatedAt?: string;
  codeSnippet?: {
    language: string;
    filename?: string;
    code: string;
    caption?: string;
  };
  blocks?: LearnBlock[];
  examNote?: string;
  rememberBox?: string;
  quickSummary?: string[];
  masriTitle?: string;
  masriBody?: string[];
}

export interface Lecture {
  id: string;
  subjectId: string;
  number: number;
  title: string;
  summary: string;
  updatedAt: string;
  estimatedMinutes?: number;
  relatedDeck?: string;
  masriTitle?: string;
  masriSummary?: string;
  masriBody?: string[];
  examTraps?: string[];
  sections: LessonSection[];
}

export type PdfCategory =
  | "lecture"
  | "summary"
  | "bank"
  | "sheet"
  | "resource";

export interface PdfResource {
  id: string;
  subjectId: string;
  title: string;
  titleAr?: string;
  category: PdfCategory;
  url: string;
  fileName?: string;
  sizeLabel?: string;
  isExternal?: boolean;
}

export interface ExamNightNumberItem {
  label: string;
  value: string;
  isNumeric?: boolean;
  note?: string;
}

export interface ExamNightDistinction {
  leftLabel: string;
  rightLabel: string;
  leftDetail: string;
  rightDetail: string;
  examTrap?: string;
}

export interface ExamNightFormulaOrProof {
  title: string;
  expression: string;
  isCode?: boolean;
  note?: string;
}

export interface ExamNightSheet {
  keyNumbers: ExamNightNumberItem[];
  distinctions: ExamNightDistinction[];
  keyFormulasOrProofs: ExamNightFormulaOrProof[];
}

export type QuestionType = "mcq" | "tf";
export type QuestionSourceBadge = "doctor" | "past-exam" | "ai-practice";

export interface Question {
  id: string;
  subjectId: string;
  lectureId: string;
  type: QuestionType;
  sourceBadge: QuestionSourceBadge;
  question: string;
  code?: string;
  options: string[];
  correctAnswerText: string;
  /** Optional raw 0-based index supported in JSON drops; normalized to correctAnswerText */
  correctIndex?: number;
  hintAr?: string;
  explanation: string;
  conflictNote?: string;
}

export interface PracticalProblem {
  id: string;
  subjectId: string;
  title: string;
  topic: string;
  expected: boolean;
  brief: string;
  ioContract: string;
  sampleInput: string;
  sampleOutput: string;
  hint: string;
  starterCode: string;
  requiredPatterns: string[];
}

export interface SubjectContentBundle {
  subject: Subject;
  lectures: Lecture[];
  pdfs: PdfResource[];
  examNightSheet?: ExamNightSheet;
  questions: Question[];
  practicalProblems?: PracticalProblem[];
}

export interface UpdateDropItem {
  id: string;
  subjectId?: string;
  tab?: WorkspaceTab;
  courseCode: string;
  title: string;
  titleAr: string;
  detail: string;
  detailAr: string;
  date: string;
  dateAr: string;
  isNew?: boolean;
}
