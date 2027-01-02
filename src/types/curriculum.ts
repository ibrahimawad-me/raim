export type AcademicTrack = "CS" | "AI" | "CSE" | "AIE";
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
  tracks: AcademicTrack[];
  /** ISO datetime strings in EET (+02:00) representing exam end times per track */
  examDates: Partial<Record<AcademicTrack, string>>;
  hasCompiler?: boolean;
  comingSoon?: boolean;
  hasPracticalLab?: boolean;
  /** Primary ISO datetime string in EET (+02:00) for backward compatibility */
  examDate?: string;
}

export interface LearnBulletsBlock {
  type: "bullets";
  title?: string;
  items: string[];
  masriTitle?: string;
  masriItems?: string[];
}

export interface LearnCompareBlock {
  type: "compare";
  title?: string;
  headers: string[];
  rows: string[][];
  masriTitle?: string;
  masriHeaders?: string[];
  masriRows?: string[][];
}

export interface LearnCodeBlock {
  type: "code";
  language: "csharp" | "cpp" | "cs";
  filename?: string;
  code: string;
  caption?: string;
  masriCaption?: string;
}

export interface LearnFormulaSymbol {
  symbol: string;
  meaning: string;
  unit?: string;
  masriMeaning?: string;
}

export interface LearnFormulaWorkedExample {
  given: string;
  steps: string[];
  result: string;
  masriGiven?: string;
  masriSteps?: string[];
  masriResult?: string;
}

export interface LearnFormulaBlock {
  type: "formula";
  title?: string;
  latex: string;
  symbols: LearnFormulaSymbol[];
  workedExample?: LearnFormulaWorkedExample;
  masriTitle?: string;
  masriNote?: string;
}

export interface LearnTrapsBlock {
  type: "traps";
  title?: string;
  items: string[];
  masriTitle?: string;
  masriItems?: string[];
}

export interface LearnIntuitionBlock {
  type: "intuition";
  title: string;
  body: string;
  keyTakeaway?: string;
  masriTitle?: string;
  masriBody?: string;
  masriKeyTakeaway?: string;
}

export interface LearnDecisionMatrixBlock {
  type: "decisionMatrix";
  title: string;
  headers: string[];
  rows: string[][];
  masriTitle?: string;
  masriHeaders?: string[];
  masriRows?: string[][];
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
  masriTitle?: string;
  masriProblem?: string;
  masriSteps?: string[];
  masriFinalAnswer?: string;
}

export interface LearnSelfCheckItem {
  question: string;
  code?: string;
  answer: string;
  explanation?: string;
  masriQuestion?: string;
  masriAnswer?: string;
  masriExplanation?: string;
}

export interface LearnSelfCheckBlock {
  type: "selfCheck";
  title?: string;
  items: LearnSelfCheckItem[];
  masriTitle?: string;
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
    masriCaption?: string;
  };
  blocks?: LearnBlock[];
  examNote?: string;
  rememberBox?: string;
  quickSummary?: string[];
  masriTitle?: string;
  masriGuidingQuestion?: string;
  masriContent?: string;
  masriBody?: string[];
  masriExamNote?: string;
  masriRememberBox?: string;
  masriQuickSummary?: string[];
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
  labelAr?: string;
  value: string;
  valueAr?: string;
  isNumeric?: boolean;
  note?: string;
  noteAr?: string;
}

export interface ExamNightDistinction {
  leftLabel: string;
  leftLabelAr?: string;
  rightLabel: string;
  rightLabelAr?: string;
  leftDetail: string;
  leftDetailAr?: string;
  rightDetail: string;
  rightDetailAr?: string;
  examTrap?: string;
  examTrapAr?: string;
}

export interface ExamNightFormulaOrProof {
  title: string;
  titleAr?: string;
  expression: string;
  isCode?: boolean;
  note?: string;
  noteAr?: string;
}

export interface ExamNightSheet {
  keyNumbers: ExamNightNumberItem[];
  distinctions: ExamNightDistinction[];
  keyFormulasOrProofs: ExamNightFormulaOrProof[];
}

export type QuestionType = "mcq" | "tf";
export type QuestionSourceBadge =
  | "doctor"
  | "past-exam"
  | "lab-assignment"
  | "lecture";

export interface Question {
  id: string;
  subjectId: string;
  lectureId: string;
  type: QuestionType;
  sourceBadge: QuestionSourceBadge;
  question: string;
  code?: string;
  /** Optional relative path under `/images/...` validated on disk in `public/` */
  imageUrl?: string;
  /** Accessible description for `imageUrl` */
  imageAlt?: string;
  options: string[];
  correctAnswerText: string;
  /** Optional raw 0-based index supported in JSON drops; normalized to correctAnswerText */
  correctIndex?: number;
  hintAr?: string;
  explanation: string;
  /** Masri Arabic explanation (default when present) */
  explanationAr?: string;
  /** English explanation (secondary toggle or fallback) */
  explanationEn?: string;
  /** Optional compact variable trace table displayed alongside the explanation */
  traceTable?: LearnWorkedExampleTraceTable;
  conflictNote?: string;
}

export interface WrittenProblem {
  id: string;
  lectureId: string;
  number: number;
  title: string;
  titleAr?: string;
  sourceBadge: QuestionSourceBadge;
  sourceRef: string;
  sourceRefAr?: string;
  prompt: string;
  promptAr?: string;
  imageUrl?: string;
  imageAlt?: string;
  solutionStepsEn: string[];
  solutionStepsAr: string[];
  finalAnswer?: string;
  finalAnswerAr?: string;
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
  writtenProblems?: WrittenProblem[];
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
