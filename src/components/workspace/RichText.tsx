import React from "react";

interface RichTextProps {
  text: string;
  className?: string;
}

/**
 * Renders inline backtick-wrapped code segments (`int x`) as crisp monospace pills
 * while keeping surrounding prose in its native proportional typeface.
 */
export function RichText({ text, className = "" }: RichTextProps) {
  const parts = text.split(/(`[^`]+`)/g);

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
        return <React.Fragment key={index}>{part}</React.Fragment>;
      })}
    </span>
  );
}
