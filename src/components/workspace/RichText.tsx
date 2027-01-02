import React from "react";

interface RichTextProps {
  text: string;
  className?: string;
}

const LATIN_OR_DIGIT_RE = /[A-Za-z0-9]/;
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

/**
 * Renders inline backtick-wrapped code/symbol segments (`int x`) as crisp LTR
 * monospace pills and **bold** segments (isolating English exam keywords and
 * signed tokens via <bdi dir="ltr"> so RTL prose wraps naturally without bidi flips).
 */
export function RichText({ text, className = "" }: RichTextProps) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          const code = part.slice(1, -1);
          const isArabicCode = ARABIC_CHAR_RE.test(code);
          if (isArabicCode) {
            return (
              <strong
                key={index}
                className="font-semibold text-[var(--text-primary)]"
              >
                <bdi dir="rtl">{code}</bdi>
              </strong>
            );
          }
          return (
            <code
              key={index}
              dir="ltr"
              translate="no"
              style={{ unicodeBidi: "isolate" }}
              className="mx-0.5 inline-block rounded-md bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[0.86em] font-medium text-[var(--text-primary)] align-baseline"
            >
              {code}
            </code>
          );
        }

        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          const boldText = part.slice(2, -2);
          const isLtrTerm =
            LATIN_OR_DIGIT_RE.test(boldText) && !ARABIC_CHAR_RE.test(boldText);
          return (
            <strong
              key={index}
              className="font-semibold text-[var(--text-primary)]"
            >
              {isLtrTerm ? (
                <bdi dir="ltr" style={{ unicodeBidi: "isolate" }}>
                  {boldText}
                </bdi>
              ) : (
                boldText
              )}
            </strong>
          );
        }

        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
}
