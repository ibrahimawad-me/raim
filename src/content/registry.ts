import { LEGACY_SUBJECT_ID_MAP, resolveSubjectId } from "@/content/aliases";
import { RAW_BUNDLES } from "@/content/subjects/raw-loader";
import type {
  AcademicLevel,
  AcademicSemester,
  AcademicTrack,
  Subject,
  SubjectStatus,
  UpdateDropItem,
} from "@/types/curriculum";

export { LEGACY_SUBJECT_ID_MAP, resolveSubjectId };

export const ACADEMIC_TRACKS: readonly AcademicTrack[] = [
  "CS",
  "AI",
  "CSE",
  "AIE",
] as const;
export const ACADEMIC_LEVELS: readonly AcademicLevel[] = [1, 2, 3, 4] as const;
export const ACADEMIC_SEMESTERS: readonly AcademicSemester[] = [1, 2] as const;

export const DEFAULT_SUBJECT_ID = "cse014";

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
 * Official NMU Fall 2026–2027 Level 1 · Semester 1 Multi-Track Curriculum Registry.
 * Tracks: CS, AI, CSE, AIE.
 * Every `examDates[track]` entry is the exact exam end datetime in EET (+02:00).
 */
const SUBJECT_SEEDS: SubjectSeed[] = [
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
    tracks: ["CS", "AI", "CSE", "AIE"],
    examDates: {
      CS: "2026-12-26T12:00:00+02:00",
      AI: "2026-12-26T12:00:00+02:00",
      CSE: "2026-12-26T12:00:00+02:00",
      AIE: "2026-12-26T12:00:00+02:00",
    },
    examDate: "2026-12-26T12:00:00+02:00",
    hasCompiler: false,
    description:
      "Stakeholders, decision-making, control process, negotiation, power, and emotions.",
    descriptionAr:
      "أصحاب المصلحة واتخاذ القرارات وعملية الرقابة والتفاوض والقوة والمشاعر.",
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
    tracks: ["CS", "AI", "CSE", "AIE"],
    examDates: {
      CS: "2026-12-27T15:00:00+02:00",
      AI: "2026-12-27T15:00:00+02:00",
      CSE: "2026-12-27T15:00:00+02:00",
      AIE: "2026-12-27T15:00:00+02:00",
    },
    examDate: "2026-12-27T15:00:00+02:00",
    hasCompiler: false,
    description:
      "Grammar, syntax, linguistic communication, punctuation, and Arabic lexicons.",
    descriptionAr:
      "الكلمة والكلام والإعراب والبناء والتواصل اللغوي والترقيم والمعاجم.",
  },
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
    tracks: ["CS", "AI"],
    examDates: {
      CS: "2026-12-30T15:00:00+02:00",
      AI: "2026-12-30T15:00:00+02:00",
    },
    examDate: "2026-12-30T15:00:00+02:00",
    hasCompiler: false,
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
    verificationBadge: "10 lectures & verified banks",
    verificationBadgeAr: "10 محاضرات وبنوك مراجَعة",
    status: "active",
    tracks: ["CS", "AI"],
    examDates: {
      CS: "2027-01-02T15:00:00+02:00",
      AI: "2027-01-02T15:00:00+02:00",
    },
    examDate: "2027-01-02T15:00:00+02:00",
    hasCompiler: false,
    description:
      "Electrostatics, Gauss's law, electric potential, capacitance, DC/AC circuits, magnetism, and geometric optics.",
    descriptionAr:
      "الكهرباء الساكنة وقانون جاوس والجهد والمكثفات ودوائر التيار المستمر والمتردد والمغناطيسية والبصريات الهندسية.",
  },
  {
    id: "cse014",
    code: "CSE014",
    title: "Structured Programming",
    titleAr: "البرمجة الهيكلية (C#)",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-28",
    verificationBadge: "Full 10-chapter C# book & verified banks",
    verificationBadgeAr: "كتاب C# الكامل (10 فصول) والبنوك المراجَعة",
    status: "active",
    tracks: ["CS", "AI", "CSE", "AIE"],
    examDates: {
      CS: "2027-01-04T15:00:00+02:00",
      AI: "2027-01-04T15:00:00+02:00",
      CSE: "2027-01-04T15:00:00+02:00",
      AIE: "2027-01-04T15:00:00+02:00",
    },
    examDate: "2027-01-04T15:00:00+02:00",
    hasCompiler: true,
    hasPracticalLab: false,
    description:
      "Pure C# (.NET): syntax, types & casting, operators, branching, loops, 1D/2D arrays, methods/ref, unsafe pointers, and gradebook case study.",
    descriptionAr:
      "البرمجة بلغة C# (.NET): الأساسيات والتحويل والعوامل والشروط والحلقات والمصفوفات والدوال والمؤشرات (unsafe) ودراسة الحالة.",
  },
  {
    id: "mat111",
    code: "MAT111",
    title: "Mathematics I",
    titleAr: "الرياضيات ١",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2027-01-02",
    verificationBadge: "In preparation",
    verificationBadgeAr: "قيد الإعداد",
    status: "active",
    tracks: ["CSE", "AIE"],
    examDates: {
      CSE: "2027-01-11T12:00:00+02:00",
      AIE: "2027-01-11T12:00:00+02:00",
    },
    examDate: "2027-01-11T12:00:00+02:00",
    hasCompiler: false,
    description:
      "Engineering calculus I: functions, limits, differentiation rules, transcendental functions, and integration foundations.",
    descriptionAr:
      "التفاضل والتكامل للهندسة ١: الدوال والنهايات وقواعد الاشتقاق والدوال المتسامية وأساسيات التكامل.",
  },
  {
    id: "mat114",
    code: "MAT114",
    title: "Analytical Geometry & Calculus I",
    titleAr: "الهندسة التحليلية والتفاضل والتكامل ١",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2027-01-02",
    verificationBadge: "10 lectures, 3 TestBanks, 10 Tutorials & 22 PDFs",
    verificationBadgeAr: "10 محاضرات و 3 بنوك و 10 توتوريال و 22 ملف PDF",
    status: "active",
    tracks: ["CS", "AI"],
    examDates: {
      CS: "2027-01-12T15:00:00+02:00",
      AI: "2027-01-12T15:00:00+02:00",
    },
    examDate: "2027-01-12T15:00:00+02:00",
    hasCompiler: false,
    description:
      "Inequalities, lines, functions, inverses, trig, exp/log, limits, continuity, asymptotes, derivatives & curve analysis.",
    descriptionAr:
      "المتباينات والخطوط والدوال والعكسية والمثلثية والأسية واللوغاريتمية والنهايات والاتصال وخطوط التقارب والاشتقاق وتطبيقاته.",
  },
  {
    id: "phy212",
    code: "PHY212",
    title: "Introduction to Engineering Physics",
    titleAr: "مقدمة في الفيزياء الهندسية",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2027-01-02",
    verificationBadge: "In preparation",
    verificationBadgeAr: "قيد الإعداد",
    status: "active",
    tracks: ["CSE", "AIE"],
    examDates: {
      CSE: "2027-01-14T12:00:00+02:00",
      AIE: "2027-01-14T12:00:00+02:00",
    },
    examDate: "2027-01-14T12:00:00+02:00",
    hasCompiler: false,
    description:
      "Units, vectors, elasticity, fluid mechanics, thermal physics, waves, and engineering electromagnetism fundamentals.",
    descriptionAr:
      "الوحدات والمتجهات والمرونة وميكانيكا الموائع والفيزياء الحرارية والموجات وأساسيات الكهرومغناطيسية الهندسية.",
  },
  {
    id: "mat123",
    code: "MAT123",
    title: "Mechanics",
    titleAr: "الميكانيكا",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2027-01-02",
    verificationBadge: "Coming soon",
    verificationBadgeAr: "قريبًا",
    status: "coming_soon",
    tracks: ["CSE", "AIE"],
    examDates: {
      CSE: "2027-01-16T12:00:00+02:00",
      AIE: "2027-01-16T12:00:00+02:00",
    },
    examDate: "2027-01-16T12:00:00+02:00",
    hasCompiler: false,
    comingSoon: true,
    description:
      "Statics, particle equilibrium, moments & couples, kinematics, and Newton's laws of rigid-body motion.",
    descriptionAr:
      "الاستاتيكا واتزان الجسيمات والعزوم والازدواجات والكينماتيكا وقوانين نيوتن لحركة الأجسام.",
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

export function getSubjectExamDate(
  subject: Pick<Subject, "examDates" | "examDate">,
  track?: AcademicTrack
): string | undefined {
  if (track && subject.examDates?.[track]) {
    return subject.examDates[track];
  }
  if (subject.examDate) {
    return subject.examDate;
  }
  if (subject.examDates) {
    const first = Object.values(subject.examDates).find(
      (val): val is string => typeof val === "string" && val.length > 0
    );
    if (first) return first;
  }
  return undefined;
}

export function isExamFinished(
  subject: Pick<Subject, "examDates" | "examDate" | "status">,
  track?: AcademicTrack,
  now: Date = new Date()
): boolean {
  const examIso = getSubjectExamDate(subject, track);
  if (examIso) {
    const ts = Date.parse(examIso);
    if (!Number.isNaN(ts)) {
      return ts <= now.getTime();
    }
  }
  return subject.status === "completed";
}

export function getSubjectsForTrack(
  track: AcademicTrack,
  level?: AcademicLevel,
  semester?: AcademicSemester
): Subject[] {
  return SUBJECTS.filter((subject) => {
    if (!subject.tracks.includes(track)) return false;
    if (level !== undefined && subject.level !== level) return false;
    if (semester !== undefined && subject.semester !== semester) return false;
    return true;
  });
}

export const LATEST_DROPS: UpdateDropItem[] = [
  {
    id: "drop-mat114-wave3b",
    subjectId: "mat114",
    tab: "banks",
    courseCode: "MAT114",
    title: `${RAW_BUNDLES.mat114.questions.length} verified calculus MCQs, ${RAW_BUNDLES.mat114.writtenProblems?.length ?? 0} written problems & ${RAW_BUNDLES.mat114.pdfs.length} PDFs`,
    titleAr: `${RAW_BUNDLES.mat114.questions.length} سؤال تفاضل و ${RAW_BUNDLES.mat114.writtenProblems?.length ?? 0} مسألة مقالية و ${RAW_BUNDLES.mat114.pdfs.length} ملف PDF`,
    detail: "All 3 Practice TestBanks, Lectures 1–10 & Tutorials 1–10 with EN/Masri explanations and Exam Night formula sheet",
    detailAr: "بنوك التدريب الـ 3 والمحاضرات 1–10 والتوتوريال 1–10 مع شرح مصري/إنجليزي وورقة ليلة الامتحان",
    date: "Jan 2",
    dateAr: "2 يناير",
    isNew: true,
  },
  {
    id: "drop-cse014-wave3",
    subjectId: "cse014",
    tab: "banks",
    courseCode: "CSE014",
    title: `${RAW_BUNDLES.cse014.questions.length} verified C# questions, ${RAW_BUNDLES.cse014.lectures.length} modules & ${RAW_BUNDLES.cse014.pdfs.length} PDFs`,
    titleAr: `${RAW_BUNDLES.cse014.questions.length} سؤال C# مراجَع و ${RAW_BUNDLES.cse014.lectures.length} وحدات شرح و ${RAW_BUNDLES.cse014.pdfs.length} ملف PDF`,
    detail: "Complete 10-chapter C# textbook (incl. Ch. 9 unsafe pointers), Official Bank, Exercises 1–2 & Labs 1–10",
    detailAr: "الكتاب الكامل (10 فصول شاملة المؤشرات في C#) وبنك الأسئلة الرسمي والتمارين والمعامل 1–10",
    date: "Dec 28",
    dateAr: "28 ديسمبر",
    isNew: true,
  },
  {
    id: "drop-phy211-wave2",
    subjectId: "phy211",
    tab: "banks",
    courseCode: "PHY211",
    title: `${RAW_BUNDLES.phy211.questions.length} verified MCQs, ${RAW_BUNDLES.phy211.lectures.length} formula modules & ${RAW_BUNDLES.phy211.pdfs.length} PDFs`,
    titleAr: `${RAW_BUNDLES.phy211.questions.length} سؤالًا مراجَعًا و ${RAW_BUNDLES.phy211.lectures.length} وحدات قوانين و ${RAW_BUNDLES.phy211.pdfs.length} ملف PDF`,
    detail: "All official assignments solved verbatim, past exam questions, and 5-mark Essay Blueprint PDF",
    detailAr: "حل جميع الشيتات الرسمية نصًا وأسئلة الامتحانات السابقة ومخطط سؤال الـ 5 درجات المضمون لليلة الامتحان",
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
  },
];

export const DROPPING_NEXT: UpdateDropItem[] = [
  {
    id: "next-mat111-wave4",
    subjectId: "mat111",
    courseCode: "MAT111",
    title: "Mathematics I — Engineering Calculus Vault",
    titleAr: "الرياضيات ١ — خزنة التفاضل والتكامل الهندسي",
    detail: "CSE & AIE · Exam Jan 11 · 12:00 PM — Limits, derivatives, and integration drills",
    detailAr: "هندسة الحاسب والذكاء الاصطناعي · امتحان 11 يناير · 12:00 م",
    date: "Jan 11",
    dateAr: "11 يناير",
  },
  {
    id: "next-phy212-wave4",
    subjectId: "phy212",
    courseCode: "PHY212",
    title: "Introduction to Engineering Physics — Study Pack",
    titleAr: "مقدمة في الفيزياء الهندسية — حزمة المراجعة",
    detail: "CSE & AIE · Exam Jan 14 · 12:00 PM — Verified lectures and official sheets",
    detailAr: "هندسة الحاسب والذكاء الاصطناعي · امتحان 14 يناير · 12:00 م",
    date: "Jan 14",
    dateAr: "14 يناير",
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
    ? new Date(`${trimmed}T15:00:00+02:00`)
    : new Date(trimmed);

  if (Number.isNaN(target.getTime())) {
    return { kind: "none" };
  }

  if (target.getTime() <= now.getTime()) {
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
