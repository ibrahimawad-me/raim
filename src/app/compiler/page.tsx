"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Copy, Play, RotateCcw, Terminal } from "lucide-react";
import {
  COMPILER_PRESETS,
  consumeCompilerPrefill,
  runLocalSandbox,
  type CompilerExecutionResult,
  type CompilerLanguage,
} from "@/lib/compiler";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { useRaim } from "@/lib/providers";

const LANG_OPTIONS = [
  { value: "cpp" as const, label: "C++ 20" },
  { value: "cs" as const, label: "C# .NET 10" },
];

export default function CompilerPage() {
  const { uiLang, copy, showToast } = useRaim();

  const [language, setLanguage] = useState<CompilerLanguage>("cpp");
  const [presetId, setPresetId] = useState<string>("hello");
  const [code, setCode] = useState<string>(COMPILER_PRESETS.cpp[0].code);
  const [stdin, setStdin] = useState<string>(COMPILER_PRESETS.cpp[0].stdin);
  const [result, setResult] = useState<CompilerExecutionResult | null>(null);
  const [copied, setCopied] = useState(false);

  const presets = COMPILER_PRESETS[language];
  const currentPreset = useMemo(
    () => presets.find((p) => p.id === presetId) ?? presets[0],
    [presets, presetId]
  );

  // Load code passed from LearnTab "Try in Compiler" if present
  useEffect(() => {
    const prefill = consumeCompilerPrefill();
    if (prefill) {
      setLanguage(prefill.language);
      setCode(prefill.code);
      setStdin("");
      setResult(null);
    }
  }, []);

  const handleLanguageChange = (nextLang: CompilerLanguage) => {
    setLanguage(nextLang);
    const nextPresets = COMPILER_PRESETS[nextLang];
    const match =
      nextPresets.find((p) => p.id === presetId) ?? nextPresets[0];
    setPresetId(match.id);
    setCode(match.code);
    setStdin(match.stdin);
    setResult(null);
  };

  const handlePresetChange = (nextId: string) => {
    setPresetId(nextId);
    const match = presets.find((p) => p.id === nextId) ?? presets[0];
    setCode(match.code);
    setStdin(match.stdin);
    setResult(null);
  };

  const handleReset = () => {
    setCode(currentPreset.code);
    setStdin(currentPreset.stdin);
    setResult(null);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    showToast(copy.compilerPage.copied);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleRun = () => {
    const output = runLocalSandbox(language, code, stdin);
    setResult(output);
  };

  const lineCount = Math.max(16, code.split("\n").length);

  return (
    <div className="mx-auto max-w-[1140px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p
            className={`text-[11.5px] font-medium text-[var(--text-tertiary)] ${
              uiLang === "ar"
                ? "tracking-normal"
                : "font-mono uppercase tracking-[0.14em]"
            }`}
          >
            {copy.compilerPage.eyebrow}
          </p>
          <h1 className="mt-1.5 text-[26px] sm:text-[32px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal">
            {copy.compilerPage.title}
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)] max-w-[60ch]">
            {copy.compilerPage.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div dir="ltr">
            <SegmentedControl<CompilerLanguage>
              options={LANG_OPTIONS}
              value={language}
              onChange={handleLanguageChange}
              ariaLabel="Compiler language"
            />
          </div>

          <label className="inline-flex items-center gap-2">
            <span className="sr-only">{copy.compilerPage.presetLabel}</span>
            <select
              value={presetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="h-10 rounded-xl bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            >
              {presets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {uiLang === "ar" ? preset.labelAr : preset.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Main Split Workbench (Bottom-Aligned via items-stretch) */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] gap-6 items-stretch lg:min-h-[480px]">
        {/* Code Editor Card */}
        <SpecularCard className="rounded-[22px] p-5 h-full flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2 shrink-0">
            <span
              dir="ltr"
              className="inline-flex items-center gap-2 font-mono text-[12px] font-medium text-[var(--text-primary)]"
            >
              <Terminal className="h-3.5 w-3.5 text-[var(--text-tertiary)]" strokeWidth={1.6} />
              <span>{currentPreset.filename}</span>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
              >
                {copied ? (
                  <Check
                    className="h-3.5 w-3.5 text-[var(--status-correct)]"
                    strokeWidth={1.8}
                  />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>
                  {copied ? copy.compilerPage.copied : copy.compilerPage.copy}
                </span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.compilerPage.reset}</span>
              </button>
            </div>
          </div>

          <div
            dir="ltr"
            className="flex-1 min-h-[380px] grid grid-cols-[44px_1fr] overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-left"
          >
            <div
              aria-hidden="true"
              className="select-none border-r border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 py-3.5 px-2.5 text-right font-mono text-[12.5px] leading-[1.65] text-[var(--text-tertiary)] tabular-nums"
            >
              {Array.from({ length: lineCount }, (_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              spellCheck={false}
              aria-label="Source code editor"
              className="h-full min-h-[380px] w-full resize-none bg-transparent py-3.5 px-4 font-mono text-[12.5px] leading-[1.65] text-[var(--text-primary)] focus:outline-none whitespace-pre overflow-x-auto"
            />
          </div>
        </SpecularCard>

        {/* Right/End Column: stdin + Run + stdout (Full-height match) */}
        <div className="h-full flex flex-col gap-4">
          <SpecularCard className="rounded-[22px] p-5 space-y-3 shrink-0">
            <div className="flex items-center justify-between gap-2 text-[12.5px]">
              <span className="font-medium text-[var(--text-secondary)]">
                {copy.compilerPage.stdinTitle}
              </span>
              <span dir="ltr" className="font-mono text-[11px] text-[var(--text-tertiary)]">
                UTF-8
              </span>
            </div>

            <textarea
              rows={4}
              dir="ltr"
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              spellCheck={false}
              className="w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-3 font-mono text-[12.5px] leading-[1.6] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] resize-none text-left"
            />

            <button
              type="button"
              onClick={handleRun}
              className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[13.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
            >
              <Play className="h-4 w-4" strokeWidth={1.6} />
              <span>{copy.compilerPage.runCode}</span>
            </button>
          </SpecularCard>

          <SpecularCard className="rounded-[22px] p-5 flex-1 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 text-[12.5px] shrink-0">
              <span className="font-medium text-[var(--text-secondary)]">
                {copy.compilerPage.stdoutTitle}
              </span>
              <span
                className={`text-[11.5px] font-medium tabular-nums ${
                  !result
                    ? "text-[var(--text-tertiary)]"
                    : result.status === "ok"
                      ? "text-[var(--status-correct)]"
                      : "text-[var(--status-wrong)]"
                }`}
              >
                {!result
                  ? copy.compilerPage.ready
                  : result.status === "ok"
                    ? `${copy.compilerPage.compiledOk} · ${result.runtimeMs} ms`
                    : copy.compilerPage.compileError}
              </span>
            </div>

            <pre
              dir="ltr"
              className={`flex-1 min-h-[140px] overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5 font-mono text-[12.5px] leading-[1.65] text-left whitespace-pre-wrap ${
                result?.status === "compile_error"
                  ? "text-[var(--status-wrong)]"
                  : "text-[var(--text-primary)]"
              }`}
            >
              {result
                ? result.status === "ok"
                  ? result.stdout
                  : result.stderr
                : copy.compilerPage.emptyPrompt}
            </pre>

            <p className="text-[12px] leading-[1.6] text-[var(--text-tertiary)] shrink-0">
              {copy.compilerPage.phase2Note}
            </p>
          </SpecularCard>
        </div>
      </div>
    </div>
  );
}
