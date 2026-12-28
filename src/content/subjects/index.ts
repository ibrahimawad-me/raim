import { resolveSubjectId } from "@/content/aliases";
import { SUBJECTS, getSubjectById } from "@/content/registry";
import { RAW_BUNDLES } from "@/content/subjects/raw-loader";
import type { SubjectContentBundle } from "@/types/curriculum";

const BUNDLE_MAP: Record<string, SubjectContentBundle> = Object.fromEntries(
  SUBJECTS.map((subject) => {
    const raw = RAW_BUNDLES[subject.id];
    const bundle: SubjectContentBundle = {
      subject,
      lectures: raw?.lectures ?? [],
      pdfs: raw?.pdfs ?? [],
      ...(raw?.examNightSheet ? { examNightSheet: raw.examNightSheet } : {}),
      questions: raw?.questions ?? [],
      ...(raw?.practicalProblems
        ? { practicalProblems: raw.practicalProblems }
        : {}),
    };
    return [subject.id, bundle];
  })
);

export function getAllSubjectBundles(): SubjectContentBundle[] {
  return SUBJECTS.map((subject) => BUNDLE_MAP[subject.id]);
}

export function getSubjectContent(
  subjectId: string
): SubjectContentBundle | null {
  const canonicalId = resolveSubjectId(subjectId);
  if (BUNDLE_MAP[canonicalId]) {
    return BUNDLE_MAP[canonicalId];
  }

  const subject = getSubjectById(canonicalId);
  if (!subject) return null;

  return {
    subject,
    lectures: [],
    pdfs: [],
    questions: [],
  };
}
