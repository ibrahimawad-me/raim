"use client";

import React, { useMemo, useRef } from "react";
import { tokenizeCode, tokenColorVar } from "@/lib/syntax";

interface HighlightedCodeProps {
  code: string;
  className?: string;
}

/**
 * Static Obsidian Studio syntax-highlighted code block.
 */
export function HighlightedCode({ code, className = "" }: HighlightedCodeProps) {
  const tokens = useMemo(() => tokenizeCode(code), [code]);

  return (
    <code className={className}>
      {tokens.map((tok, idx) => (
        <span
          key={idx}
          style={{ color: tokenColorVar(tok.type) }}
          className={tok.type === "comment" ? "italic" : undefined}
        >
          {tok.value}
        </span>
      ))}
    </code>
  );
}

interface CodeEditorProps {
  value: string;
  onChange: (nextValue: string) => void;
  ariaLabel: string;
  minHeightClass?: string;
  className?: string;
}

/**
 * Synchronized syntax-highlighted code editor with line-number gutter.
 * Uses identical font-mono metrics & scroll synchronization between the
 * visual Obsidian Studio token overlay and the native textarea so caret
 * placement, selection, and copy/paste remain 100% pixel-accurate.
 */
export function CodeEditor({
  value,
  onChange,
  ariaLabel,
  minHeightClass = "min-h-[360px]",
  className = "",
}: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const lineCount = useMemo(
    () => Math.max(16, value.split("\n").length),
    [value]
  );

  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  return (
    <div
      dir="ltr"
      lang="en"
      className={`grid grid-cols-[44px_1fr] overflow-hidden rounded-[12px] recessed-well text-left ${minHeightClass} ${className}`}
    >
      {/* Line Number Gutter */}
      <div
        ref={gutterRef}
        aria-hidden="true"
        className="select-none overflow-hidden border-r border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 py-3.5 px-2.5 text-right font-mono text-[12.5px] leading-[1.65] text-[var(--text-tertiary)] tabular-nums"
      >
        {Array.from({ length: lineCount }, (_, i) => (
          <div key={i}>{i + 1}</div>
        ))}
      </div>

      {/* Synchronized Highlight Overlay + Transparent Native Textarea */}
      <div className="relative overflow-hidden">
        <pre
          ref={preRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 m-0 overflow-hidden py-3.5 px-4 font-mono text-[12.5px] leading-[1.65] whitespace-pre [tab-size:4]"
        >
          <HighlightedCode code={`${value}\n`} />
        </pre>

        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onScroll={syncScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          className={`relative z-10 h-full w-full ${minHeightClass} resize-none bg-transparent py-3.5 px-4 font-mono text-[12.5px] leading-[1.65] text-transparent caret-[var(--text-primary)] selection:bg-[var(--accent)]/25 focus:outline-none whitespace-pre overflow-auto [tab-size:4]`}
        />
      </div>
    </div>
  );
}
