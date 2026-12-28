export type AcademicLevel = 1 | 2 | 3 | 4;
export type AcademicSemester = 1 | 2;
export type ContentLanguage = "ar" | "en";
export type SubjectStatus = "live" | "coming-soon";

export type WorkspaceTab =
  | "overview"
  | "learn"
  | "banks"
  | "mistakes"
  | "exam-night"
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
  /** Optional ISO date string (e.g. "2027-01-12"); countdown hides cleanly when unset. */
  examDate?: string;
}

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
  examNote?: string;
  rememberBox?: string;
  quickSummary?: string[];
}

export interface Lecture {
  id: string;
  subjectId: string;
  number: number;
  title: string;
  summary: string;
  updatedAt: string;
  sections: LessonSection[];
}

export type PdfCategory = "slides" | "summary" | "past-exam";

export interface PdfResource {
  id: string;
  title: string;
  lectureNo?: number;
  lectureGroup: string;
  lectureGroupAr?: string;
  category: PdfCategory;
  url: string;
  size?: string;
  updatedAt?: string;
  isNew?: boolean;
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
