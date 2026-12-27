export const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

export function hasArabic(text: string | undefined | null): boolean {
  if (!text) return false;
  return ARABIC_SCRIPT_RE.test(text);
}
