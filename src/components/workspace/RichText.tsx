import React from "react";

interface RichTextProps {
  text: string;
  className?: string;
}

const LATIN_ONLY_RE = /[A-Za-z]/;
const ARABIC_CHAR_RE = /[\u0600-\u06FF]/;

/**
 * Renders inline backtick-wrapped code segments (`int x`) as crisp monospace pills
 * and **bold** segments (isolating English exam keywords with dir="ltr" inside RTL prose)
 * while keeping surrounding prose in its native proportional typeface.
 */
export function RichText({ text, className = "" }: RichTextProps) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return (
    <span className={className}>
      {parts.map((part, index) => {
        if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
          const code = part.slice(1, -1);
          return (
            <code
              key={index}
              dir="ltr"
              className="mx-0.5 inline-block rounded-md bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-1.5 py-0.5 font-mono text-[0.86em] font-medium text-[var(--text-primary)] align-baseline"
            >
              {code}
            </code>
          );
        }

        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          const boldText = part.slice(2, -2);
          const isEnglishKeyword =
            LATIN_ONLY_RE.test(boldText) && !ARABIC_CHAR_RE.test(boldText);
          return (
            <strong
              key={index}
              dir={isEnglishKeyword ? "ltr" : undefined}
              className={`font-semibold text-[var(--text-primary)] ${
                isEnglishKeyword ? "inline-block" : ""
              }`}
            >
              {boldText}
            </strong>
          );
        }

        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
}
