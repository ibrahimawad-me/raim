import { getSubjectById } from "@/content/registry";
import type { SubjectContentBundle } from "@/types/curriculum";
import { ARABIC_101_CONTENT } from "@/content/subjects/arabic-101";
import { MGT_101_CONTENT } from "@/content/subjects/mgt-101";
import { CS_101_CONTENT } from "@/content/subjects/cs-101";

const CONTENT_MAP: Record<string, SubjectContentBundle> = {
  "arabic-101": ARABIC_101_CONTENT,
  "mgt-101": MGT_101_CONTENT,
  "cs-101": CS_101_CONTENT,
};

export function getAllSubjectBundles(): SubjectContentBundle[] {
  return Object.values(CONTENT_MAP);
}

export function getSubjectContent(
  subjectId: string
): SubjectContentBundle | null {
  if (CONTENT_MAP[subjectId]) {
    return CONTENT_MAP[subjectId];
  }

  const subject = getSubjectById(subjectId);
  if (!subject) return null;

  return {
    subject,
    lectures: [],
    pdfs: [],
    questions: [],
  };
}
