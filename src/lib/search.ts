import { SUBJECTS, isSubjectOpen } from "@/content/registry";
import { getAllSubjectBundles } from "@/content/subjects";
import type { LearnBlock } from "@/types/curriculum";

function flattenBlocksText(blocks?: LearnBlock[]): string {
  if (!blocks || !blocks.length) return "";
  const parts: string[] = [];
  for (const block of blocks) {
    if (block.type === "bullets" || block.type === "traps") {
      if (block.title) parts.push(block.title);
      parts.push(...block.items);
    } else if (block.type === "compare") {
      if (block.title) parts.push(block.title);
      parts.push(...block.headers);
      for (const row of block.rows) parts.push(...row);
    } else if (block.type === "code") {
      if (block.filename) parts.push(block.filename);
      if (block.caption) parts.push(block.caption);
      parts.push(block.code);
    } else if (block.type === "formula") {
      if (block.title) parts.push(block.title);
      parts.push(block.latex);
      for (const sym of block.symbols) {
        parts.push(sym.symbol, sym.meaning, sym.unit ?? "");
      }
      if (block.workedExample) {
        parts.push(
          block.workedExample.given,
          ...block.workedExample.steps,
          block.workedExample.result
        );
      }
    }
  }
  return parts.join(" ");
}

export type SearchCategory =
  | "courses"
  | "lessons"
  | "questions"
  | "labs"
  | "actions";

export type QuickActionId =
  | "toggle-theme"
  | "switch-lang"
  | "toggle-sound"
  | "open-compiler"
  | "open-leaderboard"
  | "open-backup"
  | "open-shortcuts"
  | "open-about"
  | "replay-intro";

export interface SearchItem {
  id: string;
  category: SearchCategory;
  title: string;
  titleAr?: string;
  subtitle: string;
  subtitleAr?: string;
  badge?: string;
  badgeAr?: string;
  nativeLang: "ar" | "en";
  href?: string;
  actionId?: QuickActionId;
  /** Pre-normalized primary text (title, code, id) for high-weight scoring */
  primaryNorm: string;
  /** Pre-normalized full searchable corpus */
  corpusNorm: string;
}

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/**
 * Lightweight Arabic & Latin normalization:
 * - Strips Arabic diacritics/tashkeel & tatweel
 * - Normalizes أ/إ/آ/ٱ -> ا, ة -> ه, ى -> ي, ؤ -> و, ئ -> ي
 * - Lowercases Latin and collapses whitespace
 */
export function normalizeSearchText(input: string): string {
  return input
    .normalize("NFKC")
    .replace(ARABIC_DIACRITICS_RE, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

let cachedIndex: SearchItem[] | null = null;

function buildSearchIndex(): SearchItem[] {
  const items: SearchItem[] = [];
  const bundles = getAllSubjectBundles();

  // 1. Courses
  for (const subject of SUBJECTS) {
    const primary = `${subject.code} ${subject.title} ${subject.titleAr}`;
    const corpus = `${primary} ${subject.description} ${subject.descriptionAr}`;
    const open = isSubjectOpen(subject.status);
    items.push({
      id: `course:${subject.id}`,
      category: "courses",
      title: subject.title,
      titleAr: subject.titleAr,
      subtitle: open
        ? `${subject.code} · ${subject.questionCount} Qs`
        : `${subject.code} · Coming soon`,
      subtitleAr: open
        ? `${subject.code} · ${subject.questionCount} سؤال`
        : `${subject.code} · قريبًا`,
      badge: subject.code,
      nativeLang: "en",
      href: open ? `/subjects/${subject.id}` : "/",
      primaryNorm: normalizeSearchText(primary),
      corpusNorm: normalizeSearchText(corpus),
    });
  }

  for (const bundle of bundles) {
    const { subject, lectures, pdfs, examNightSheet, questions, practicalProblems } =
      bundle;

    // 2. Learn Lessons
    for (const chapter of lectures) {
      for (const section of chapter.sections) {
        const cleanTitle = section.title.replace(/`/g, "");
        const primary = `${subject.code} ${section.number} ${cleanTitle} ${chapter.title}`;
        const blocksCorpus = flattenBlocksText(section.blocks);
        const corpus = `${primary} ${section.guidingQuestion} ${section.content} ${section.examNote ?? ""} ${section.rememberBox ?? ""} ${section.quickSummary ?? ""} ${blocksCorpus}`;
        items.push({
          id: `lesson:${subject.id}:${section.id}`,
          category: "lessons",
          title: `${section.number} ${cleanTitle}`,
          subtitle: `${subject.code} · ${chapter.title}`,
          badge: "Lesson",
          badgeAr: "درس",
          nativeLang: subject.lang,
          href: `/subjects/${subject.id}?tab=learn&lesson=${encodeURIComponent(section.id)}`,
          primaryNorm: normalizeSearchText(primary),
          corpusNorm: normalizeSearchText(corpus),
        });
      }
    }

    // 2b. Exam Night distinctions & key rules (under Lessons)
    if (examNightSheet) {
      for (let idx = 0; idx < examNightSheet.distinctions.length; idx++) {
        const d = examNightSheet.distinctions[idx];
        const title = `${d.leftLabel} vs. ${d.rightLabel}`;
        const primary = `${subject.code} ${d.leftLabel} ${d.rightLabel}`;
        const corpus = `${primary} ${d.leftDetail} ${d.rightDetail} ${d.examTrap ?? ""}`;
        items.push({
          id: `exam-night-dist:${subject.id}:${idx}`,
          category: "lessons",
          title,
          subtitle: `${subject.code} · Exam Night`,
          subtitleAr: `${subject.code} · ليلة الامتحان`,
          badge: "Exam Night",
          badgeAr: "ليلة الامتحان",
          nativeLang: subject.lang,
          href: `/subjects/${subject.id}?tab=exam-night`,
          primaryNorm: normalizeSearchText(primary),
          corpusNorm: normalizeSearchText(corpus),
        });
      }
      for (let idx = 0; idx < examNightSheet.keyNumbers.length; idx++) {
        const kn = examNightSheet.keyNumbers[idx];
        const primary = `${subject.code} ${kn.value} ${kn.label}`;
        const corpus = `${primary} ${kn.note ?? ""}`;
        items.push({
          id: `exam-night-rule:${subject.id}:${idx}`,
          category: "lessons",
          title: `${kn.value} — ${kn.label}`,
          subtitle: `${subject.code} · Exam Night`,
          subtitleAr: `${subject.code} · ليلة الامتحان`,
          badge: "Exam Night",
          badgeAr: "ليلة الامتحان",
          nativeLang: subject.lang,
          href: `/subjects/${subject.id}?tab=exam-night`,
          primaryNorm: normalizeSearchText(primary),
          corpusNorm: normalizeSearchText(corpus),
        });
      }
    }

    // 2c. PDFs (under Lessons)
    for (const pdf of pdfs) {
      const primary = `${subject.code} ${pdf.title} ${pdf.titleAr ?? ""}`;
      items.push({
        id: `pdf:${subject.id}:${pdf.id}`,
        category: "lessons",
        title: pdf.title,
        titleAr: pdf.titleAr,
        subtitle: `${subject.code} · PDF (${pdf.sizeLabel ?? pdf.category})`,
        subtitleAr: `${subject.code} · ملف PDF (${pdf.sizeLabel ?? pdf.category})`,
        badge: "PDF",
        badgeAr: "PDF",
        nativeLang: /[\u0600-\u06FF]/.test(pdf.title) ? "ar" : "en",
        href: `/subjects/${subject.id}?tab=overview`,
        primaryNorm: normalizeSearchText(primary),
        corpusNorm: normalizeSearchText(`${primary} ${pdf.category}`),
      });
    }

    // 3. Questions (all 363+ verified questions)
    for (const q of questions) {
      const cleanQ = q.question.replace(/`/g, "");
      const primary = `${q.id} ${cleanQ}`;
      const corpus = `${primary} ${q.options.join(" ")} ${q.explanation} ${q.explanationAr ?? ""} ${q.explanationEn ?? ""} ${q.hintAr ?? ""} ${q.code ?? ""} ${subject.code}`;
      items.push({
        id: `q:${subject.id}:${q.id}`,
        category: "questions",
        title: cleanQ,
        subtitle: `${subject.code} · ${q.id}`,
        badge: q.id,
        nativeLang: subject.lang,
        href: `/subjects/${subject.id}?tab=banks&sub=browser&q=${encodeURIComponent(q.id)}`,
        primaryNorm: normalizeSearchText(primary),
        corpusNorm: normalizeSearchText(corpus),
      });
    }

    // 4. Practical Labs
    if (practicalProblems) {
      for (const prob of practicalProblems) {
        const primary = `${subject.code} ${prob.id} ${prob.title} ${prob.topic}`;
        const corpus = `${primary} ${prob.brief} ${prob.hint} ${prob.ioContract}`;
        items.push({
          id: `lab:${subject.id}:${prob.id}`,
          category: "labs",
          title: prob.title,
          subtitle: `${subject.code} · ${prob.topic}`,
          badge: "Lab",
          badgeAr: "معمل",
          nativeLang: subject.lang,
          href: `/subjects/${subject.id}?tab=practical&problem=${encodeURIComponent(prob.id)}`,
          primaryNorm: normalizeSearchText(primary),
          corpusNorm: normalizeSearchText(corpus),
        });
      }
    }
  }

  // 5. Quick Actions
  const actions: Array<{
    actionId: QuickActionId;
    title: string;
    titleAr: string;
    subtitle: string;
    subtitleAr: string;
    keywords: string;
    href?: string;
  }> = [
    {
      actionId: "toggle-theme",
      title: "Toggle Light / Dark Theme",
      titleAr: "تبديل المظهر الفاتح / الداكن",
      subtitle: "Switch between Ceramic Light and Obsidian Dark",
      subtitleAr: "التبديل بين المظهر الفاتح والداكن",
      keywords: "theme dark light mode appearance المظهر الداكن الفاتح",
    },
    {
      actionId: "switch-lang",
      title: "Switch Interface Language (EN / AR)",
      titleAr: "تبديل لغة الواجهة (عربي / إنجليزي)",
      subtitle: "Toggle full bilingual RTL / LTR chrome",
      subtitleAr: "التبديل الكامل بين العربية والإنجليزية",
      keywords: "language arabic english rtl ltr عربي انجليزي اللغه",
    },
    {
      actionId: "toggle-sound",
      title: "Toggle Tactile Sound",
      titleAr: "تفعيل / كتم الأصوات اللمسية",
      subtitle: "Whisper-quiet micro-mechanical audio feedback",
      subtitleAr: "أصوات لمسية هادئة للتنقل والإجابات",
      keywords: "sound audio mute tactile click الصوت كتم",
    },
    {
      actionId: "open-compiler",
      title: "Open Interactive Compiler",
      titleAr: "فتح المترجم التفاعلي",
      subtitle: "C++ 20 & C# .NET 10 sandbox workbench",
      subtitleAr: "بيئة تشغيل C++ 20 و C# .NET 10",
      keywords: "compiler cpp c++ c# sandbox run code المترجم",
      href: "/compiler",
    },
    {
      actionId: "open-leaderboard",
      title: "Open Leaderboard",
      titleAr: "فتح لوحة الترتيب",
      subtitle: "Optional zero-PII academic standings",
      subtitleAr: "لوحة الترتيب الاختيارية دون بيانات شخصية",
      keywords: "leaderboard rank score الترتيب",
      href: "/leaderboard",
    },
    {
      actionId: "open-backup",
      title: "Data & Backup",
      titleAr: "البيانات والنسخ الاحتياطي",
      subtitle: "Export or restore local progress JSON",
      subtitleAr: "تصدير أو استعادة التقدم المحلي",
      keywords: "backup export import json reset النسخ الاحتياطي البيانات",
    },
    {
      actionId: "open-shortcuts",
      title: "Keyboard Shortcuts",
      titleAr: "اختصارات لوحة المفاتيح",
      subtitle: "View quiz, focus mode, and palette shortcuts",
      subtitleAr: "عرض اختصارات الامتحان ووضع التركيز والبحث",
      keywords: "shortcuts keys keyboard help الاختصارات",
    },
    {
      actionId: "replay-intro",
      title: "Replay Opening Intro",
      titleAr: "إعادة عرض المقدمة",
      subtitle: "Play the 3.2s optical keynote sequence",
      subtitleAr: "تشغيل العرض الافتتاحي للمنصة",
      keywords: "intro replay animation المقدمة",
    },
    {
      actionId: "open-about",
      title: "About Raim & Direct Contact",
      titleAr: "عن Raim والتواصل المباشر",
      subtitle: "Founder colophon, LinkedIn, Email & WhatsApp",
      subtitleAr: "بيانات المؤسس وروابط التواصل المباشر",
      keywords: "about founder ibrahim awad contact email linkedin whatsapp عن ريم التواصل ابراهيم عوض",
    },
  ];

  for (const act of actions) {
    items.push({
      id: `action:${act.actionId}`,
      category: "actions",
      title: act.title,
      titleAr: act.titleAr,
      subtitle: act.subtitle,
      subtitleAr: act.subtitleAr,
      badge: "Action",
      badgeAr: "إجراء",
      nativeLang: "en",
      href: act.href,
      actionId: act.actionId,
      primaryNorm: normalizeSearchText(`${act.title} ${act.titleAr}`),
      corpusNorm: normalizeSearchText(
        `${act.title} ${act.titleAr} ${act.subtitle} ${act.subtitleAr} ${act.keywords}`
      ),
    });
  }

  return items;
}

export function getSearchIndex(): SearchItem[] {
  if (!cachedIndex) {
    cachedIndex = buildSearchIndex();
  }
  return cachedIndex;
}

const CATEGORY_LIMITS: Record<SearchCategory, number> = {
  courses: 6,
  lessons: 5,
  questions: 8,
  labs: 4,
  actions: 5,
};

export function querySearchIndex(rawQuery: string): Record<SearchCategory, SearchItem[]> {
  const index = getSearchIndex();
  const grouped: Record<SearchCategory, SearchItem[]> = {
    courses: [],
    lessons: [],
    questions: [],
    labs: [],
    actions: [],
  };

  const norm = normalizeSearchText(rawQuery);
  if (!norm) {
    // Default instant state: all 6 semester courses + top quick actions
    grouped.courses = index.filter((i) => i.category === "courses").slice(0, 6);
    grouped.labs = index.filter((i) => i.category === "labs").slice(0, 2);
    grouped.actions = index.filter((i) => i.category === "actions").slice(0, 5);
    return grouped;
  }

  const tokens = norm.split(" ").filter(Boolean);
  const scored: Array<{ item: SearchItem; score: number }> = [];

  for (const item of index) {
    let matchesAll = true;
    for (const token of tokens) {
      if (!item.corpusNorm.includes(token)) {
        matchesAll = false;
        break;
      }
    }
    if (!matchesAll) continue;

    let score = 1;
    if (item.primaryNorm === norm) score += 100;
    else if (item.primaryNorm.startsWith(norm)) score += 60;
    else if (item.primaryNorm.includes(norm)) score += 35;
    else if (tokens.every((t) => item.primaryNorm.includes(t))) score += 20;

    if (item.category === "courses") score += 12;
    else if (item.category === "actions") score += 8;
    else if (item.category === "lessons" || item.category === "labs") score += 6;

    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);

  for (const { item } of scored) {
    const bucket = grouped[item.category];
    if (bucket.length < CATEGORY_LIMITS[item.category]) {
      bucket.push(item);
    }
  }

  return grouped;
}
