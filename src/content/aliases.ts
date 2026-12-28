export const LEGACY_SUBJECT_ID_MAP: Record<string, string> = {
  "arabic-101": "lan011",
  "mgt-101": "mgt101",
  "cs-101": "cse014",
  "math-101": "mat114",
};

export function resolveSubjectId(id: string): string {
  const trimmed = id.trim();
  return LEGACY_SUBJECT_ID_MAP[trimmed] ?? trimmed;
}

export function isLegacySubjectId(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(LEGACY_SUBJECT_ID_MAP, id.trim());
}
