import { LEGACY_SUBJECT_ID_MAP, resolveSubjectId } from "@/content/aliases";
import { RAW_BUNDLES } from "@/content/subjects/raw-loader";
import type {
  AcademicLevel,
  AcademicSemester,
  Subject,
  SubjectStatus,
  UpdateDropItem,
} from "@/types/curriculum";

export { LEGACY_SUBJECT_ID_MAP, resolveSubjectId };

export const ACADEMIC_LEVELS: readonly AcademicLevel[] = [1, 2, 3, 4] as const;
export const ACADEMIC_SEMESTERS: readonly AcademicSemester[] = [1, 2] as const;

export const DEFAULT_SUBJECT_ID = "phy211";

type SubjectSeed = Omit<
  Subject,
  "questionCount" | "mcqCount" | "tfCount" | "lectureCount"
>;

function hydrateSubjectCounts(seed: SubjectSeed): Subject {
  const payload = RAW_BUNDLES[seed.id];
  const questions = payload?.questions ?? [];
  const lectures = payload?.lectures ?? [];
  const mcqCount = questions.filter((q) => q.type === "mcq").length;
  const tfCount = questions.filter((q) => q.type === "tf").length;
  const sampleText =
    questions[0]?.question ||
    lectures[0]?.title ||
    payload?.examNightSheet?.keyNumbers[0]?.label ||
    "";
  const detectedLang = sampleText
    ? /[\u0600-\u06FF]/.test(sampleText)
      ? "ar"
      : "en"
    : seed.lang;

  return {
    ...seed,
    lang: detectedLang,
    questionCount: questions.length,
    mcqCount,
    tfCount,
    lectureCount: lectures.length,
  };
}

/**
 * Official NMU Fall 2026–2027 Level 1 · Semester 1 Curriculum Registry.
 * Ordered for maximum exam-week utility:
 *  1–2: Upcoming active exams (PSC101, PHY211)
 *  3–4: Completed exam archives open for revision (LAN011, MGT101)
 *  5–6: Coming soon (CSE014, MAT114)
 */
const SUBJECT_SEEDS: SubjectSeed[] = [
  {
    id: "psc101",
    code: "PSC101",
    title: "Introduction to Law and Human Rights",
    titleAr: "مدخل إلى القانون وحقوق الإنسان",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-28",
    verificationBadge: "Doctor bank & lectures verified",
    verificationBadgeAr: "بنك المادة والمحاضرات مراجَعة",
    status: "active",
    examDate: "2026-12-30T13:00:00+02:00",
    description:
      "Concept & sources of law in Egypt, public/private branches, legal personality, UDHR, and human rights treaties.",
    descriptionAr:
      "مفهوم ومصادر القانون في مصر وفروعه العامة والخاصة والشخصية القانونية والإعلان العالمي لحقوق الإنسان.",
  },
  {
    id: "phy211",
    code: "PHY211",
    title: "Physics II",
    titleAr: "الفيزياء ٢",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-28",
    verificationBadge: "10 lectures & 5 banks verified",
    verificationBadgeAr: "10 محاضرات و 5 بنوك مراجَعة",
    status: "active",
    examDate: "2027-01-02T13:00:00+02:00",
    description:
      "Electrostatics, Gauss's law, electric potential, capacitance, DC/AC circuits, magnetism, and geometric optics.",
    descriptionAr:
      "الكهرباء الساكنة وقانون جاوس والجهد والمكثفات ودوائر التيار المستمر والمتردد والمغناطيسية والبصريات الهندسية.",
  },
  {
    id: "lan011",
    code: "LAN011",
    title: "Arabic Language",
    titleAr: "اللغة العربية",
    level: 1,
    semester: 1,
    lang: "ar",
    updatedAt: "2026-12-27",
    verificationBadge: "Verified against lectures",
    verificationBadgeAr: "مُراجع على المحاضرات",
    status: "completed",
    examDate: "2026-12-27T13:00:00+02:00",
    description:
      "Grammar, syntax, linguistic communication, punctuation, and Arabic lexicons.",
    descriptionAr:
      "الكلمة والكلام والإعراب والبناء والتواصل اللغوي والترقيم والمعاجم.",
  },
  {
    id: "mgt101",
    code: "MGT101",
    title: "Introduction to Management",
    titleAr: "مقدمة في الإدارة",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-26",
    verificationBadge: "Doctor test bank verified",
    verificationBadgeAr: "مُراجع من بنك أسئلة المادة",
    status: "completed",
    examDate: "2026-12-26T10:00:00+02:00",
    description:
      "Stakeholders, decision-making, control process, negotiation, power, and emotions.",
    descriptionAr:
      "أصحاب المصلحة واتخاذ القرارات وعملية الرقابة والتفاوض والقوة والمشاعر.",
  },
  {
    id: "cse014",
    code: "CSE014",
    title: "Structured Programming (C#)",
    titleAr: "البرمجة الهيكلية (C#)",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-28",
    verificationBadge: "Coming Soon · C#",
    verificationBadgeAr: "قريبًا · C#",
    status: "coming_soon",
    examDate: "2027-01-04T13:00:00+02:00",
    description:
      "Coming Soon — Structured Programming (C#): control flow, value types, methods, arrays, and exam drills.",
    descriptionAr:
      "قريبًا — البرمجة الهيكلية (C#): التحكم في التدفق والأنواع والدوال والمصفوفات وتدريبات الامتحان.",
  },
  {
    id: "mat114",
    code: "MAT114",
    title: "Analytical Geometry & Calculus I",
    titleAr: "الهندسة التحليلية والتفاضل والتكامل ١",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-28",
    verificationBadge: "In preparation",
    verificationBadgeAr: "قيد الإعداد",
    status: "coming_soon",
    examDate: "2027-01-12T13:00:00+02:00",
    description:
      "Conic sections, limits, continuity, derivatives, optimization, and definite integrals.",
    descriptionAr:
      "القطوع المخروطية والنهايات والاتصال والاشتقاق وتطبيقات التكامل المحدد.",
  },
];

export const SUBJECTS: Subject[] = SUBJECT_SEEDS.map(hydrateSubjectCounts);

export const TOTAL_VERIFIED_QUESTIONS: number = SUBJECTS.reduce(
  (sum, subject) => sum + subject.questionCount,
  0
);

export function isSubjectOpen(status: SubjectStatus): boolean {
  return status === "active" || status === "completed";
}

export const LATEST_DROPS: UpdateDropItem[] = [
  {
    id: "drop-phy211-wave2",
    subjectId: "phy211",
    tab: "banks",
    courseCode: "PHY211",
    title: `${RAW_BUNDLES.phy211.questions.length} verified MCQs, ${RAW_BUNDLES.phy211.lectures.length} formula modules & ${RAW_BUNDLES.phy211.pdfs.length} PDFs`,
    titleAr: `${RAW_BUNDLES.phy211.questions.length} سؤالًا مراجَعًا و ${RAW_BUNDLES.phy211.lectures.length} وحدات قوانين و ${RAW_BUNDLES.phy211.pdfs.length} ملف PDF`,
    detail: "All 5 assignments solved verbatim, Lecture 10 Optics MCQs, and 5-mark Essay Blueprint PDF",
    detailAr: "حل جميع الشيتات الخمسة نصًا وبنك البصريات ومخطط سؤال الـ 5 درجات المضمون لليلة الامتحان",
    date: "Dec 28",
    dateAr: "28 ديسمبر",
    isNew: true,
  },
  {
    id: "drop-psc101-wave1",
    subjectId: "psc101",
    tab: "banks",
    courseCode: "PSC101",
    title: `${RAW_BUNDLES.psc101.questions.length} verified questions, ${RAW_BUNDLES.psc101.lectures.length} modules & ${RAW_BUNDLES.psc101.pdfs.length} PDFs`,
    titleAr: `${RAW_BUNDLES.psc101.questions.length} سؤالًا موثّقًا و ${RAW_BUNDLES.psc101.lectures.length} وحدات شرح و ${RAW_BUNDLES.psc101.pdfs.length} ملف PDF`,
    detail: "Full Dr. Abdellatif Questions Bank, weekly quizzes, legal terminology, and Exam Night PDF",
    detailAr: "بنك د. محمد عبد اللطيف الكامل واختبارات المحاضرات والمصطلحات القانونية وورقة ليلة الامتحان",
    date: "Dec 28",
    dateAr: "28 ديسمبر",
    isNew: true,
  },
  {
    id: "drop-lan011-bank",
    subjectId: "lan011",
    tab: "banks",
    courseCode: "LAN011",
    title: `${RAW_BUNDLES.lan011.questions.length} verified questions across ${RAW_BUNDLES.lan011.lectures.length} lectures`,
    titleAr: `${RAW_BUNDLES.lan011.questions.length} سؤالًا مراجَعًا عبر ${RAW_BUNDLES.lan011.lectures.length} محاضرات كاملة`,
    detail: "9 balanced exam models, coverage matrix, and Exam Night PDF sheet",
    detailAr: "9 نماذج امتحانات متوازنة ومصفوفة تغطية وورقة ليلة الامتحان",
    date: "Dec 27",
    dateAr: "27 ديسمبر",
  },
];

export const DROPPING_NEXT: UpdateDropItem[] = [
  {
    id: "next-cse014-wave3",
    subjectId: "cse014",
    courseCode: "CSE014",
    title: "Coming Soon — Structured Programming (C#)",
    titleAr: "قريبًا — البرمجة الهيكلية (C#)",
    detail: "Exam Jan 4 · 1:00 PM — C# lectures, verified question bank & exam drills",
    detailAr: "امتحان 4 يناير · 1:00 م — محاضرات C# وبنك الأسئلة المراجَع وتدريبات الامتحان",
    date: "Jan 4",
    dateAr: "4 يناير",
  },
  {
    id: "next-mat114-wave4",
    subjectId: "mat114",
    courseCode: "MAT114",
    title: "Analytical Geometry & Calculus I — Formula Vault",
    titleAr: "الهندسة التحليلية والتفاضل والتكامل ١ — خزنة القوانين",
    detail: "Exam Jan 12 · 1:00 PM — Limits, derivatives, and integration drills",
    detailAr: "امتحان 12 يناير · 1:00 م — النهايات والاشتقاق وتدريبات التكامل",
    date: "Jan 12",
    dateAr: "12 يناير",
  },
];

export function getSubjectById(id: string): Subject | undefined {
  const canonical = resolveSubjectId(id);
  return SUBJECTS.find((subject) => subject.id === canonical);
}

/**
 * Returns all open subjects (both active upcoming exams and completed archives).
 */
export function getLiveSubjects(): Subject[] {
  return SUBJECTS.filter((subject) => isSubjectOpen(subject.status));
}

export function getSubjectsByTerm(
  level: AcademicLevel,
  semester: AcademicSemester
): Subject[] {
  return SUBJECTS.filter(
    (subject) => subject.level === level && subject.semester === semester
  );
}

export type ExamScheduleState =
  | { kind: "none" }
  | { kind: "completed" }
  | { kind: "today"; days: 0; timeEn: string; timeAr: string }
  | { kind: "tomorrow"; days: 1; timeEn: string; timeAr: string }
  | { kind: "upcoming"; days: number; timeEn: string; timeAr: string };

const CAIRO_TZ = "Africa/Cairo";

function getCairoDayStamp(date: Date): number {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAIRO_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = Number(parts.find((p) => p.type === "year")?.value ?? 0);
  const month = Number(parts.find((p) => p.type === "month")?.value ?? 1);
  const day = Number(parts.find((p) => p.type === "day")?.value ?? 1);
  return Date.UTC(year, month - 1, day);
}

function formatCairoTime(date: Date): { timeEn: string; timeAr: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CAIRO_TZ,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).formatToParts(date);

  const hour = parts.find((p) => p.type === "hour")?.value ?? "1";
  const minute = parts.find((p) => p.type === "minute")?.value ?? "00";
  const dayPeriod = (
    parts.find((p) => p.type === "dayPeriod")?.value ?? "PM"
  ).toUpperCase();

  const timeEn = `${hour}:${minute} ${dayPeriod}`;
  const timeAr = `${hour}:${minute} ${dayPeriod === "AM" ? "ص" : "م"}`;
  return { timeEn, timeAr };
}

/**
 * Computes exam schedule state in Cairo (+02:00) calendar days.
 * Never returns negative days: past exams resolve cleanly to `{ kind: "completed" }`.
 */
export function getExamScheduleState(
  examDate?: string,
  status?: SubjectStatus,
  now: Date = new Date()
): ExamScheduleState {
  if (status === "completed") {
    return { kind: "completed" };
  }
  if (!examDate) {
    return { kind: "none" };
  }

  const trimmed = examDate.trim();
  const dateOnlyMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  const target = dateOnlyMatch
    ? new Date(`${trimmed}T13:00:00+02:00`)
    : new Date(trimmed);

  if (Number.isNaN(target.getTime())) {
    return { kind: "none" };
  }

  if (target.getTime() < now.getTime()) {
    return { kind: "completed" };
  }

  const diffDays = Math.round(
    (getCairoDayStamp(target) - getCairoDayStamp(now)) / 86_400_000
  );

  if (diffDays < 0) {
    return { kind: "completed" };
  }

  const { timeEn, timeAr } = formatCairoTime(target);
  if (diffDays === 0) {
    return { kind: "today", days: 0, timeEn, timeAr };
  }
  if (diffDays === 1) {
    return { kind: "tomorrow", days: 1, timeEn, timeAr };
  }
  return { kind: "upcoming", days: diffDays, timeEn, timeAr };
}

/**
 * Returns non-negative days remaining until an optional ISO examDate.
 * Returns null cleanly when examDate is unset, invalid, or already passed.
 */
export function getDaysUntilExam(
  examDate?: string,
  now: Date = new Date()
): number | null {
  const state = getExamScheduleState(examDate, undefined, now);
  if (
    state.kind === "today" ||
    state.kind === "tomorrow" ||
    state.kind === "upcoming"
  ) {
    return state.days;
  }
  return null;
}
