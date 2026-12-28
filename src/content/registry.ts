import type {
  AcademicLevel,
  AcademicSemester,
  Subject,
  UpdateDropItem,
} from "@/types/curriculum";

export const ACADEMIC_LEVELS: readonly AcademicLevel[] = [1, 2, 3, 4] as const;
export const ACADEMIC_SEMESTERS: readonly AcademicSemester[] = [1, 2] as const;

export const DEFAULT_SUBJECT_ID = "cs-101";

export const SUBJECTS: Subject[] = [
  {
    id: "arabic-101",
    code: "ARABIC 101",
    title: "Arabic Language",
    titleAr: "اللغة العربية",
    level: 1,
    semester: 1,
    lang: "ar",
    updatedAt: "2026-12-27",
    verificationBadge: "Verified against lectures",
    verificationBadgeAr: "مُراجع على المحاضرات",
    status: "live",
    description: "Grammar, syntax, linguistic communication, punctuation, and Arabic lexicons.",
    descriptionAr: "الكلمة والكلام والإعراب والبناء والتواصل اللغوي والترقيم والمعاجم.",
    questionCount: 245,
    mcqCount: 111,
    tfCount: 134,
    lectureCount: 9,
  },
  {
    id: "mgt-101",
    code: "MGT 101",
    title: "Principles of Management",
    titleAr: "مبادئ الإدارة",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-26",
    verificationBadge: "Doctor test bank verified",
    verificationBadgeAr: "مُراجع من بنك أسئلة المادة",
    status: "live",
    description: "Stakeholders, decision-making, control process, negotiation, power, and emotions.",
    descriptionAr: "أصحاب المصلحة واتخاذ القرارات وعملية الرقابة والتفاوض والقوة والمشاعر.",
    questionCount: 100,
    mcqCount: 100,
    tfCount: 0,
    lectureCount: 4,
  },
  {
    id: "cs-101",
    code: "CS 101",
    title: "C++ Structured Programming",
    titleAr: "البرمجة الهيكلية بلغة C++",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-27",
    verificationBadge: "Syllabus & labs verified",
    verificationBadgeAr: "مطابق للمنهج والمعامل",
    status: "live",
    description: "Control flow, functions, arrays, pointers, and tracing drills.",
    descriptionAr: "التحكم في التدفق والدوال والمصفوفات والمؤشرات وتتبع الكود.",
    questionCount: 18,
    mcqCount: 13,
    tfCount: 5,
    lectureCount: 2,
    hasPracticalLab: true,
  },
  {
    id: "math-101",
    code: "MATH 101",
    title: "Discrete Mathematics",
    titleAr: "الرياضيات المتقطعة",
    level: 1,
    semester: 1,
    lang: "en",
    updatedAt: "2026-12-20",
    verificationBadge: "In preparation",
    verificationBadgeAr: "قيد الإعداد",
    status: "coming-soon",
    description: "Propositional logic, sets, relations, proofs, and graph basics.",
    descriptionAr: "المنطق الرياضي والمجموعات والعلاقات والإثباتات وأساسيات الرسوم.",
    questionCount: 0,
    mcqCount: 0,
    tfCount: 0,
    lectureCount: 0,
  },
];

export const LATEST_DROPS: UpdateDropItem[] = [
  {
    id: "drop-arb101-bank",
    subjectId: "arabic-101",
    tab: "banks",
    courseCode: "ARABIC 101",
    title: "245 verified questions across 9 lectures",
    titleAr: "245 سؤالًا مراجَعًا عبر 9 محاضرات كاملة",
    detail: "9 balanced exam models, coverage matrix, and Exam Night sheet",
    detailAr: "9 نماذج امتحانات متوازنة ومصفوفة تغطية وورقة ليلة الامتحان",
    date: "Dec 27",
    dateAr: "27 ديسمبر",
    isNew: true,
  },
  {
    id: "drop-mgt101-bank",
    subjectId: "mgt-101",
    tab: "banks",
    courseCode: "MGT 101",
    title: "100-question bilingual final test bank",
    titleAr: "بنك النهائي الكامل (100 سؤال مع تلميحات وشرح عربي)",
    detail: "4 final topics with Arabic hints, explanations, and 4 balanced models",
    detailAr: "4 محاور نهائية بتلميحات وشرح عربي مع 4 نماذج متوازنة",
    date: "Dec 27",
    dateAr: "27 ديسمبر",
    isNew: true,
  },
  {
    id: "drop-cs101-lab",
    subjectId: "cs-101",
    tab: "practical",
    courseCode: "CS 101",
    title: "C++ reader, 18 drills & Practical Lab",
    titleAr: "شرح C++ و 18 سؤال تتبّع والمعمل العملي",
    detail: "Pointers, tracing drills, and interactive C++ practical problems",
    detailAr: "المؤشرات وتتبع الكود ومسائل الامتحان العملي التفاعلية",
    date: "Dec 27",
    dateAr: "27 ديسمبر",
    isNew: true,
  },
];

export const DROPPING_NEXT: UpdateDropItem[] = [
  {
    id: "next-math101-logic",
    subjectId: "math-101",
    courseCode: "MATH 101",
    title: "Discrete Mathematics — Logic & Proofs",
    titleAr: "الرياضيات المتقطعة — المنطق والإثباتات",
    detail: "Truth tables, quantifiers, and induction sheet",
    detailAr: "جداول الصواب والمكممات وملخص الاستقراء الرياضي",
    date: "In Review",
    dateAr: "قيد المراجعة",
  },
  {
    id: "next-cs102-oop",
    courseCode: "CS 102",
    title: "Object-Oriented Programming",
    titleAr: "البرمجة كائنية التوجه",
    detail: "Classes, inheritance, polymorphism, and lab sheets",
    detailAr: "الفئات والوراثة وتعدد الأشكال وشيتات المعمل",
    date: "Sem 2",
    dateAr: "الفصل 2",
  },
];

export function getSubjectById(id: string): Subject | undefined {
  return SUBJECTS.find((subject) => subject.id === id);
}

export function getLiveSubjects(): Subject[] {
  return SUBJECTS.filter((subject) => subject.status === "live");
}

export function getSubjectsByTerm(
  level: AcademicLevel,
  semester: AcademicSemester
): Subject[] {
  return SUBJECTS.filter(
    (subject) => subject.level === level && subject.semester === semester
  );
}

/**
 * Returns non-negative days remaining until an optional ISO examDate (YYYY-MM-DD).
 * Returns null cleanly when examDate is unset, invalid, or already passed.
 */
export function getDaysUntilExam(
  examDate?: string,
  now: Date = new Date()
): number | null {
  if (!examDate) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(examDate.trim());
  if (!match) return null;
  const target = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  if (Number.isNaN(target.getTime())) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffMs = target.getTime() - today.getTime();
  const days = Math.round(diffMs / 86_400_000);
  if (days < 0) return null;
  return days;
}
