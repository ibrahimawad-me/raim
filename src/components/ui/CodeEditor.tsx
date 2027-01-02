"use client";

import React, { useMemo, useRef } from "react";
import { tokenizeCode, tokenColorVar } from "@/lib/syntax";

interface HighlightedCodeProps {
  code: string;
  className?: string;
}

/**
 * Shared exact integer font metrics (13px font / 21px line-height) applied
 * identically across gutter, syntax overlay, error-line bands, and textarea
 * to prevent sub-pixel rounding drift on long files.
 */
const EDITOR_FONT_METRICS =
  "font-mono text-[13px] leading-[21px] [tab-size:4]";
const EDITOR_LINE_HEIGHT_PX = 21;
const EDITOR_PAD_TOP_PX = 14;

/**
 * Static Obsidian Studio syntax-highlighted code block.
 */
export function HighlightedCode({ code, className = "" }: HighlightedCodeProps) {
  const tokens = useMemo(() => tokenizeCode(code), [code]);

  return (
    <code translate="no" className={className}>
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
  borderless?: boolean;
  errorLines?: number[];
  onRunShortcut?: () => void;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

/**
 * Synchronized syntax-highlighted code editor with line-number gutter and
 * error-line highlighting. Uses transform-locked translate3d scroll syncing
 * and exact integer 21px line metrics so caret, syntax highlight, and gutter
 * stay 100% pixel-aligned at every vertical and horizontal scroll position.
 */
export function CodeEditor({
  value,
  onChange,
  ariaLabel,
  minHeightClass = "min-h-[360px]",
  className = "",
  borderless = false,
  errorLines,
  onRunShortcut,
  textareaRef,
}: CodeEditorProps) {
  const preRef = useRef<HTMLPreElement>(null);
  const gutterInnerRef = useRef<HTMLDivElement>(null);
  const errorBandLayerRef = useRef<HTMLDivElement>(null);

  const actualLineCount = useMemo(() => value.split("\n").length, [value]);
  const displayLineCount = useMemo(
    () => Math.max(18, actualLineCount),
    [actualLineCount]
  );

  const errorLineSet = useMemo(() => {
    if (!errorLines || errorLines.length === 0) return new Set<number>();
    return new Set(
      errorLines.filter((n) => n >= 1 && n <= actualLineCount)
    );
  }, [errorLines, actualLineCount]);

  const activeErrorLines = useMemo(
    () => Array.from(errorLineSet),
    [errorLineSet]
  );

  const syncScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    const { scrollTop, scrollLeft } = e.currentTarget;
    if (preRef.current) {
      preRef.current.style.transform = `translate3d(${-scrollLeft}px, ${-scrollTop}px, 0)`;
    }
    if (gutterInnerRef.current) {
      gutterInnerRef.current.style.transform = `translate3d(0, ${-scrollTop}px, 0)`;
    }
    if (errorBandLayerRef.current) {
      errorBandLayerRef.current.style.transform = `translate3d(0, ${-scrollTop}px, 0)`;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;

    if ((e.metaKey || e.ctrlKey) && e.key === "Enter" && onRunShortcut) {
      e.preventDefault();
      onRunShortcut();
      return;
    }

    const target = e.currentTarget;
    const start = target.selectionStart;
    const end = target.selectionEnd;

    // Tab / Shift+Tab indentation & unindentation
    if (e.key === "Tab" && !e.altKey && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();

      if (e.shiftKey) {
        const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
        const adjustedEnd =
          end > start && value[end - 1] === "\n" ? end - 1 : end;
        const nextNewline = value.indexOf("\n", adjustedEnd);
        const blockEnd = nextNewline === -1 ? value.length : nextNewline;

        const lines = value.slice(lineStart, blockEnd).split("\n");
        let firstRemoved = 0;
        let totalRemoved = 0;

        const unindented = lines.map((line, idx) => {
          const match = /^(\t| {1,4})/.exec(line);
          const removed = match ? match[0].length : 0;
          if (idx === 0) firstRemoved = removed;
          totalRemoved += removed;
          return removed > 0 ? line.slice(removed) : line;
        });

        if (totalRemoved === 0) return;

        const next = `${value.slice(0, lineStart)}${unindented.join("\n")}${value.slice(blockEnd)}`;
        const nextStart = Math.max(lineStart, start - firstRemoved);
        const nextEnd = Math.max(nextStart, end - totalRemoved);
        onChange(next);
        requestAnimationFrame(() => {
          target.selectionStart = nextStart;
          target.selectionEnd = nextEnd;
        });
        return;
      }

      // Multi-line selection Tab indent
      if (start !== end && value.slice(start, end).includes("\n")) {
        const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
        const adjustedEnd = value[end - 1] === "\n" ? end - 1 : end;
        const nextNewline = value.indexOf("\n", adjustedEnd);
        const blockEnd = nextNewline === -1 ? value.length : nextNewline;

        const lines = value.slice(lineStart, blockEnd).split("\n");
        const indented = lines.map((line) => `    ${line}`);
        const next = `${value.slice(0, lineStart)}${indented.join("\n")}${value.slice(blockEnd)}`;
        const nextStart = start + 4;
        const nextEnd = end + lines.length * 4;
        onChange(next);
        requestAnimationFrame(() => {
          target.selectionStart = nextStart;
          target.selectionEnd = nextEnd;
        });
        return;
      }

      // Single-caret / single-line Tab insert 4 spaces
      const next = `${value.slice(0, start)}    ${value.slice(end)}`;
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = start + 4;
        target.selectionEnd = start + 4;
      });
      return;
    }

    // Smart Enter auto-indentation & {|} block expansion
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey
    ) {
      e.preventDefault();
      const lineStart = value.lastIndexOf("\n", Math.max(0, start - 1)) + 1;
      const beforeOnLine = value.slice(lineStart, start);
      const baseIndent = /^[ \t]*/.exec(beforeOnLine)?.[0] ?? "";
      const trimmedBefore = beforeOnLine.trimEnd();
      const afterSlice = value.slice(end);

      // Expand {|} cleanly onto an indented middle line with aligned closing }
      const closingBraceMatch = /^([ \t]*)\}/.exec(afterSlice);
      if (trimmedBefore.endsWith("{") && closingBraceMatch) {
        const innerIndent = `${baseIndent}    `;
        const consumedSpaces = closingBraceMatch[1].length;
        const insertion = `\n${innerIndent}\n${baseIndent}`;
        const next = `${value.slice(0, start)}${insertion}${value.slice(end + consumedSpaces)}`;
        const caretPos = start + 1 + innerIndent.length;
        onChange(next);
        requestAnimationFrame(() => {
          target.selectionStart = caretPos;
          target.selectionEnd = caretPos;
        });
        return;
      }

      const nextIndent = trimmedBefore.endsWith("{")
        ? `${baseIndent}    `
        : baseIndent;
      const insertion = `\n${nextIndent}`;
      const next = `${value.slice(0, start)}${insertion}${value.slice(end)}`;
      const caretPos = start + insertion.length;
      onChange(next);
      requestAnimationFrame(() => {
        target.selectionStart = caretPos;
        target.selectionEnd = caretPos;
      });
    }
  };

  return (
    <div
      dir="ltr"
      lang="en"
      translate="no"
      className={`grid grid-cols-[48px_1fr] grid-rows-[minmax(0,1fr)] overflow-hidden text-left code-slate ${
        borderless
          ? "border-0"
          : "rounded-[12px]"
      } ${minHeightClass} ${className}`}
    >
      {/* Line Number Gutter (transform-synced to textarea scrollTop) */}
      <div
        aria-hidden="true"
        className="relative select-none overflow-hidden border-r border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55"
      >
        <div
          ref={gutterInnerRef}
          className={`pt-[14px] pb-12 px-2.5 text-right ${EDITOR_FONT_METRICS} tabular-nums will-change-transform`}
        >
          {Array.from({ length: displayLineCount }, (_, i) => {
            const lineNo = i + 1;
            const isError = errorLineSet.has(lineNo);
            return (
              <div
                key={lineNo}
                className={
                  isError
                    ? "text-[var(--status-wrong)] font-semibold"
                    : "text-[var(--text-tertiary)]"
                }
              >
                {lineNo}
              </div>
            );
          })}
        </div>
      </div>

      {/* Synchronized Error Bands + Highlight Overlay + Native Textarea */}
      <div className="relative min-h-0 overflow-hidden">
        {/* Error-Line Horizontal Highlight Bands */}
        {activeErrorLines.length > 0 && (
          <div
            ref={errorBandLayerRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 will-change-transform"
          >
            {activeErrorLines.map((lineNo) => (
              <div
                key={lineNo}
                style={{
                  top: `${EDITOR_PAD_TOP_PX + (lineNo - 1) * EDITOR_LINE_HEIGHT_PX}px`,
                  height: `${EDITOR_LINE_HEIGHT_PX}px`,
                }}
                className="absolute inset-x-0 border-l-2 border-[var(--status-wrong)] bg-[var(--status-wrong-bg)]"
              />
            ))}
          </div>
        )}

        {/* Syntax Highlight Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
        >
          <pre
            ref={preRef}
            className={`m-0 pt-[14px] pb-12 pl-4 pr-12 ${EDITOR_FONT_METRICS} whitespace-pre will-change-transform`}
          >
            <HighlightedCode code={`${value}\n`} />
          </pre>
        </div>

        {/* Native Editable Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onScroll={syncScroll}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          autoCorrect="off"
          aria-label={ariaLabel}
          className={`relative z-10 block h-full w-full min-h-0 resize-none bg-transparent pt-[14px] pb-12 pl-4 pr-12 ${EDITOR_FONT_METRICS} text-transparent caret-[var(--text-primary)] selection:bg-[var(--accent)]/25 focus:outline-none whitespace-pre overflow-auto`}
        />
      </div>
    </div>
  );
}
