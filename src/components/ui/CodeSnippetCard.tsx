"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Copy, Play, Terminal } from "lucide-react";
import { getSubjectById } from "@/content/registry";
import {
  prepareCSharpSnippetForLab,
  setCompilerHandoff,
} from "@/lib/compiler";
import { HighlightedCode } from "@/components/ui/CodeEditor";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";

interface CodeSnippetCardProps {
  code: string;
  subjectId: string;
  subjectCode: string;
  language?: string;
  filename?: string;
  caption?: string;
  showCopy?: boolean;
  compact?: boolean;
  className?: string;
}

export function CodeSnippetCard({
  code,
  subjectId,
  subjectCode,
  language,
  filename,
  caption,
  showCopy = false,
  compact = false,
  className = "",
}: CodeSnippetCardProps) {
  const router = useRouter();
  const { uiLang, copy, showToast } = useRaim();
  const [copied, setCopied] = useState(false);

  const isCse014 = subjectId.toLowerCase() === "cse014";
  const subjectRecord = getSubjectById(subjectId);
  const normalizedLang = (language ?? (isCse014 ? "csharp" : "cpp")).toLowerCase();
  const isCSharp =
    normalizedLang === "csharp" || normalizedLang === "cs" || normalizedLang === "c#";
  const showRunInLab = Boolean(subjectRecord?.hasCompiler);
  const displayFilename =
    filename ?? (isCSharp ? "Program.cs" : "main.cpp");

  const handleCopy = async (event: React.MouseEvent) => {
    event.stopPropagation();
    sound.tick();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    showToast(copy.workspace.learn.copiedCode);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleRunInLab = (event: React.MouseEvent) => {
    event.stopPropagation();
    sound.thock();
    const preparedCode = isCSharp ? prepareCSharpSnippetForLab(code) : code;
    setCompilerHandoff({
      language: isCSharp ? "csharp" : "cpp",
      code: preparedCode,
      sourceTitle: subjectCode,
      filename: displayFilename,
    });
    router.push("/compiler");
  };

  return (
    <div
      dir="ltr"
      lang="en"
      translate="no"
      className={`max-w-full overflow-hidden rounded-[14px] recessed-well text-left ${className}`}
    >
      {(showRunInLab || showCopy || filename) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-3.5 py-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-tertiary)]">
            <Terminal className="h-3 w-3 shrink-0" strokeWidth={1.6} />
            <span>{displayFilename}</span>
          </span>

          <div className="flex items-center gap-1.5 no-print">
            {showCopy && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-primary)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check
                      className="h-3.5 w-3.5 text-[var(--status-correct)]"
                      strokeWidth={1.8}
                    />
                    <span>{copy.workspace.learn.copiedCode}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{copy.workspace.learn.copyCode}</span>
                  </>
                )}
              </button>
            )}

            {showRunInLab && (
              <button
                type="button"
                onClick={handleRunInLab}
                dir={uiLang === "ar" ? "rtl" : "ltr"}
                lang={uiLang}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--btn-primary-bg)] text-[var(--text-primary)] hover:text-[var(--btn-primary-fg)] px-2.5 text-[11.5px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer ${
                  uiLang === "ar" ? "tracking-normal" : ""
                }`}
              >
                <span>{copy.workspace.banks.browser.runInCompiler}</span>
                <Play
                  className="h-2.5 w-2.5 shrink-0 fill-current rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </button>
            )}
          </div>
        </div>
      )}

      <pre
        translate="no"
        className={`max-w-full overflow-x-auto font-mono text-[var(--text-primary)] ${
          compact
            ? "p-3.5 text-[12.5px] leading-[1.6]"
            : "p-4 text-[13px] leading-[1.65]"
        }`}
      >
        <HighlightedCode code={code} />
      </pre>

      {caption && (
        <div className="border-t border-[var(--border-hairline)] px-4 py-2 font-mono text-[11.5px] text-[var(--text-tertiary)]">
          {caption}
        </div>
      )}
    </div>
  );
}
