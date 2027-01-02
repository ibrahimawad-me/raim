"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Eraser,
  Loader2,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Terminal,
  X,
} from "lucide-react";
import {
  COMPILER_DRAFT_KEY,
  COMPILER_PRESETS,
  consumeCompilerHandoff,
  executeCode,
  hasCachedCompileResult,
  isAbortError,
  parseCompilerErrorLines,
  type CompilerExecutionResult,
  type CompilerLanguage,
} from "@/lib/compiler";
import { sound } from "@/lib/sound";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { CodeEditor } from "@/components/ui/CodeEditor";
import { safeStorage } from "@/lib/safe-storage";
import { useRaim } from "@/lib/providers";

const LANG_OPTIONS = [
  { value: "cs" as const, label: "C#" },
  { value: "cpp" as const, label: "C++" },
];

type MobilePaneTab = "code" | "output";
type ExpandedPane = "none" | "editor" | "output";

const QUICK_SYMBOLS = ["{", "}", "(", ")", ";", "*", "&"] as const;

const DEFAULT_EDITOR_PCT = 58;
const DEFAULT_STDIN_PCT = 35;
const REMOTE_RUN_COOLDOWN_MS = 1000;

interface StoredCompilerDraft {
  language: CompilerLanguage;
  presetId: string;
  code: string;
  stdin: string;
  handoffFilename: string | null;
  editorSplitPct?: number;
  stdinSplitPct?: number;
}

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

function copyTextFallback(text: string): void {
  const ta = document.createElement("textarea");
  ta.value = text;
  document.body.appendChild(ta);
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

/**
 * Strips comments and string/character literals so input-detection regexes
 * never false-trigger on commented-out code or string literals.
 */
function stripCommentsAndStrings(src: string): string {
  return src.replace(
    /\/\*[\s\S]*?\*\/|\/\/.*$|@"(?:""|[^"])*"|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/gm,
    " "
  );
}

export default function CompilerPage() {
  const { uiLang, copy, showToast } = useRaim();

  const [language, setLanguage] = useState<CompilerLanguage>("cs");
  const [presetId, setPresetId] = useState<string>("hello");
  const [code, setCode] = useState<string>(COMPILER_PRESETS.cs[0].code);
  const [stdin, setStdin] = useState<string>(COMPILER_PRESETS.cs[0].stdin);
  const [result, setResult] = useState<CompilerExecutionResult | null>(null);
  const [codeEditedSinceRun, setCodeEditedSinceRun] = useState(false);
  const [running, setRunning] = useState(false);
  const [coolingDown, setCoolingDown] = useState(false);
  const [elapsedSec, setElapsedSec] = useState<string>("0.0");
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedOut, setCopiedOut] = useState(false);
  const [handoffFilename, setHandoffFilename] = useState<string | null>(null);
  const [handoffSource, setHandoffSource] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<MobilePaneTab>("code");
  const [mobileStdinOpen, setMobileStdinOpen] = useState(false);
  const [expandedPane, setExpandedPane] = useState<ExpandedPane>("none");
  const [editorSplitPct, setEditorSplitPct] = useState<number>(DEFAULT_EDITOR_PCT);
  const [stdinSplitPct, setStdinSplitPct] = useState<number>(DEFAULT_STDIN_PCT);
  const [isMac, setIsMac] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState<"editor" | "io" | null>(null);

  const hydratedRef = useRef(false);
  const handoffCheckedRef = useRef(false);
  const draftLockedByHandoffRef = useRef(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const activeRunIdRef = useRef(0);
  const cooldownUntilRef = useRef(0);
  const cooldownTimerRef = useRef<number | null>(null);
  const splitContainerRef = useRef<HTMLDivElement>(null);
  const ioContainerRef = useRef<HTMLDivElement>(null);
  const desktopStdinRef = useRef<HTMLTextAreaElement>(null);
  const mobileStdinRef = useRef<HTMLTextAreaElement>(null);
  const mobileEditorTextareaRef = useRef<HTMLTextAreaElement>(null);
  const copyRef = useRef(copy);
  copyRef.current = copy;

  const presets = COMPILER_PRESETS[language];
  const currentPreset = useMemo(
    () => presets.find((p) => p.id === presetId) ?? presets[0],
    [presets, presetId]
  );

  // Detect platform shortcut label + hydrate handoff first, then localStorage draft
  useEffect(() => {
    if (typeof navigator !== "undefined") {
      setIsMac(/Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent));
    }

    if (handoffCheckedRef.current) return;
    handoffCheckedRef.current = true;

    const handoff = consumeCompilerHandoff();
    if (handoff) {
      const nextPresets = COMPILER_PRESETS[handoff.language];
      draftLockedByHandoffRef.current = true;
      setLanguage(handoff.language);
      setPresetId(nextPresets[0].id);
      setCode(handoff.code);
      setHandoffFilename(handoff.filename ?? null);
      setHandoffSource(handoff.sourceTitle);
      setStdin("");
      setResult(null);
      setCodeEditedSinceRun(false);
      setMobileTab("code");
      hydratedRef.current = true;
      showToast(copyRef.current.compilerPage.loadedFromNotice(handoff.sourceTitle));
      return;
    }

    const parsed = safeStorage.getJson<Partial<StoredCompilerDraft> | null>(
      COMPILER_DRAFT_KEY,
      null
    );
    if (parsed) {
      const draftLang: CompilerLanguage =
        parsed.language === "cpp" ? "cpp" : "cs";
      const validPresets = COMPILER_PRESETS[draftLang];
      const draftPreset =
        validPresets.find((p) => p.id === parsed.presetId) ?? validPresets[0];

      setLanguage(draftLang);
      setPresetId(draftPreset.id);
      if (typeof parsed.code === "string" && parsed.code.length > 0) {
        setCode(parsed.code);
      } else {
        setCode(draftPreset.code);
      }
      if (typeof parsed.stdin === "string") {
        setStdin(parsed.stdin);
      } else {
        setStdin(draftPreset.stdin);
      }
      setHandoffFilename(
        typeof parsed.handoffFilename === "string"
          ? parsed.handoffFilename
          : null
      );
      if (typeof parsed.editorSplitPct === "number") {
        setEditorSplitPct(clamp(parsed.editorSplitPct, 32, 74));
      }
      if (typeof parsed.stdinSplitPct === "number") {
        setStdinSplitPct(clamp(parsed.stdinSplitPct, 18, 72));
      }
    }

    hydratedRef.current = true;
  }, [showToast]);

  // Persist current language, code, stdin, and split layout to localStorage
  // Skips overwriting existing saved drafts during a read-only handoff until the student edits
  useEffect(() => {
    if (
      !hydratedRef.current ||
      draftLockedByHandoffRef.current ||
      typeof window === "undefined"
    ) {
      return;
    }
    const payload: StoredCompilerDraft = {
      language,
      presetId,
      code,
      stdin,
      handoffFilename,
      editorSplitPct,
      stdinSplitPct,
    };
    safeStorage.setJson(COMPILER_DRAFT_KEY, payload);
  }, [
    language,
    presetId,
    code,
    stdin,
    handoffFilename,
    editorSplitPct,
    stdinSplitPct,
  ]);

  // Abort any in-flight run and clear cooldown timer on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      if (cooldownTimerRef.current !== null) {
        window.clearTimeout(cooldownTimerRef.current);
      }
    };
  }, []);

  // Live elapsed timer ("Running… 1.2s") while remote compile is active
  useEffect(() => {
    if (!running) {
      setElapsedSec("0.0");
      return;
    }
    const startedAt = performance.now();
    setElapsedSec("0.0");
    const interval = window.setInterval(() => {
      const secs = (performance.now() - startedAt) / 1000;
      setElapsedSec(secs.toFixed(1));
    }, 100);
    return () => window.clearInterval(interval);
  }, [running]);

  const cancelInFlight = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  const handleCancelRun = useCallback(() => {
    sound.tick();
    activeRunIdRef.current += 1;
    cancelInFlight();
    setRunning(false);
  }, [cancelInFlight]);

  const isCurrentCached = hasCachedCompileResult(language, code, stdin);
  const isCooldownBlocked = coolingDown && !isCurrentCached;

  const handleRun = useCallback(async () => {
    if (running) return;
    const instantCacheHit = hasCachedCompileResult(language, code, stdin);
    if (!instantCacheHit && Date.now() < cooldownUntilRef.current) {
      return;
    }

    cancelInFlight();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const runId = ++activeRunIdRef.current;

    sound.compileRun();
    setRunning(true);
    setCodeEditedSinceRun(false);

    try {
      const output = await executeCode(language, code, stdin, {
        signal: controller.signal,
      });
      if (runId !== activeRunIdRef.current || controller.signal.aborted) return;

      setResult(output);
      setCodeEditedSinceRun(false);
      setMobileTab("output");
      if (expandedPane === "editor") {
        setExpandedPane("none");
      }

      // Apply 1000ms anti-spam cooldown ONLY after remote runs (never on 0ms client cache hits)
      if (!output.cached) {
        cooldownUntilRef.current = Date.now() + REMOTE_RUN_COOLDOWN_MS;
        setCoolingDown(true);
        if (cooldownTimerRef.current !== null) {
          window.clearTimeout(cooldownTimerRef.current);
        }
        cooldownTimerRef.current = window.setTimeout(() => {
          setCoolingDown(false);
          cooldownTimerRef.current = null;
        }, REMOTE_RUN_COOLDOWN_MS);
      }

      if (output.status === "ok") {
        sound.compilePass();
      } else {
        sound.wrong();
      }
    } catch (err) {
      if (isAbortError(err) || controller.signal.aborted) {
        return;
      }
    } finally {
      if (runId === activeRunIdRef.current) {
        setRunning(false);
        abortControllerRef.current = null;
      }
    }
  }, [cancelInFlight, code, expandedPane, language, running, stdin]);

  // Global ⌘+Enter / Ctrl+Enter shortcut anywhere on the Compiler page
  useEffect(() => {
    const onWindowKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        if (e.defaultPrevented) return;
        e.preventDefault();
        void handleRun();
      }
    };
    window.addEventListener("keydown", onWindowKeyDown);
    return () => window.removeEventListener("keydown", onWindowKeyDown);
  }, [handleRun]);

  const handleCodeChange = useCallback((nextCode: string) => {
    draftLockedByHandoffRef.current = false;
    setCode(nextCode);
    setCodeEditedSinceRun(true);
  }, []);

  const handleInsertQuickSymbol = useCallback(
    (symbol: string) => {
      sound.tick();
      const ta = mobileEditorTextareaRef.current;
      if (!ta) {
        handleCodeChange(code + symbol);
        return;
      }
      const start = ta.selectionStart ?? code.length;
      const end = ta.selectionEnd ?? start;
      const next = code.slice(0, start) + symbol + code.slice(end);
      handleCodeChange(next);
      requestAnimationFrame(() => {
        ta.focus();
        const caret = start + symbol.length;
        ta.setSelectionRange(caret, caret);
      });
    },
    [code, handleCodeChange]
  );

  const handleLanguageChange = (nextLang: CompilerLanguage) => {
    draftLockedByHandoffRef.current = false;
    activeRunIdRef.current += 1;
    cancelInFlight();
    setRunning(false);
    setLanguage(nextLang);
    setHandoffFilename(null);
    setHandoffSource(null);
    const nextPresets = COMPILER_PRESETS[nextLang];
    const match =
      nextPresets.find((p) => p.id === presetId) ?? nextPresets[0];
    setPresetId(match.id);
    setCode(match.code);
    setStdin(match.stdin);
    setResult(null);
    setCodeEditedSinceRun(false);
  };

  const handlePresetChange = (nextId: string) => {
    draftLockedByHandoffRef.current = false;
    sound.tick();
    activeRunIdRef.current += 1;
    cancelInFlight();
    setRunning(false);
    setHandoffFilename(null);
    setHandoffSource(null);
    setPresetId(nextId);
    const match = presets.find((p) => p.id === nextId) ?? presets[0];
    setCode(match.code);
    setStdin(match.stdin);
    setResult(null);
    setCodeEditedSinceRun(false);
  };

  const handleReset = () => {
    draftLockedByHandoffRef.current = false;
    sound.tick();
    activeRunIdRef.current += 1;
    cancelInFlight();
    setRunning(false);
    setHandoffFilename(null);
    setHandoffSource(null);
    setCode(currentPreset.code);
    setStdin(currentPreset.stdin);
    setResult(null);
    setCodeEditedSinceRun(false);
  };

  const handleCopyCode = async () => {
    sound.tick();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      copyTextFallback(code);
    }
    setCopiedCode(true);
    showToast(copy.compilerPage.copied);
    window.setTimeout(() => setCopiedCode(false), 1600);
  };

  const outputText = useMemo(() => {
    if (!result) return "";
    if (result.status === "ok") {
      const chunks = [result.stdout];
      if (result.stderr) chunks.push(result.stderr);
      const joined = chunks.filter(Boolean).join("\n");
      return joined || "(no output)";
    }
    return (
      result.compileOutput ||
      result.stderr ||
      result.stdout ||
      "Execution failed."
    );
  }, [result]);

  // Extract 1-based error line numbers for CodeEditor highlighting, clearing immediately on edit
  const activeErrorLines = useMemo(() => {
    if (codeEditedSinceRun || !result || result.status === "ok") return [];
    const diag = [result.compileOutput, result.stderr]
      .filter(Boolean)
      .join("\n");
    return parseCompilerErrorLines(diag);
  }, [codeEditedSinceRun, result]);

  const handleCopyOutput = async () => {
    if (!result) return;
    sound.tick();
    try {
      await navigator.clipboard.writeText(outputText);
    } catch {
      copyTextFallback(outputText);
    }
    setCopiedOut(true);
    showToast(copy.compilerPage.outputCopied);
    window.setTimeout(() => setCopiedOut(false), 1600);
  };

  const handleClearOutput = () => {
    if (!result) return;
    sound.tick();
    setResult(null);
    setCodeEditedSinceRun(false);
  };

  const toggleExpandPane = (target: "editor" | "output") => {
    sound.tick();
    setExpandedPane((prev) => (prev === target ? "none" : target));
  };

  const handleFocusInput = useCallback(() => {
    sound.tick();
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileTab("code");
      setMobileStdinOpen(true);
      requestAnimationFrame(() => {
        mobileStdinRef.current?.focus();
      });
      return;
    }
    if (expandedPane === "output") {
      setExpandedPane("none");
      requestAnimationFrame(() => {
        desktopStdinRef.current?.focus();
      });
    } else {
      desktopStdinRef.current?.focus();
    }
  }, [expandedPane]);

  // Detect whether code reads from stdin outside comments and string literals
  const codeReadsStdin = useMemo(() => {
    const stripped = stripCommentsAndStrings(code);
    return language === "cs"
      ? /\bConsole\s*\.\s*Read(?:Line|Key)?\s*\(/.test(stripped)
      : /\b(?:std::)?cin\s*>>|\bgetline\s*\(|\bscanf\s*\(|\bgetchar\s*\(/.test(
          stripped
        );
  }, [code, language]);

  const showEmptyStdinWarning = codeReadsStdin && stdin.trim().length === 0;

  // Post-run interactive terminal guidance when program failed looking for stdin
  const showPostRunEmptyStdinBanner = useMemo(() => {
    if (running || !result || result.status === "ok") return false;
    if (!codeReadsStdin || stdin.trim().length > 0) return false;

    const combinedDiag = `${result.stderr ?? ""}\n${result.compileOutput ?? ""}`;
    const hasRuntimeFailureSignal =
      result.status === "runtime_error" ||
      /FormatException|ArgumentNullException|NullReferenceException|InvalidOperationException|EndOfStreamException|OverflowException|Unhandled exception|Terminated by signal/i.test(
        combinedDiag
      );

    return hasRuntimeFailureSignal;
  }, [codeReadsStdin, result, running, stdin]);

  const codeLineCount = useMemo(() => code.split("\n").length, [code]);

  const providerBadgeText = useMemo(() => {
    if (!result) {
      return language === "cs" ? "Live .NET 10 C#" : "Live GCC 14 C++20";
    }
    if (result.provider === "local-preview") {
      return copy.compilerPage.offlinePreviewBadge;
    }
    return result.engineLabel;
  }, [result, language, copy.compilerPage.offlinePreviewBadge]);

  // Pointer drag handlers for desktop resizable split dividers (workbench is locked to dir="ltr")
  const startEditorSplitDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging("editor");

    const onMove = (ev: PointerEvent) => {
      const container = splitContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0) return;
      const rawPct = ((ev.clientX - rect.left) / rect.width) * 100;
      setEditorSplitPct(clamp(rawPct, 32, 74));
    };

    const onUp = () => {
      setIsDragging(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const startIoSplitDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging("io");

    const onMove = (ev: PointerEvent) => {
      const container = ioContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.height <= 0) return;
      const rawPct = ((ev.clientY - rect.top) / rect.height) * 100;
      setStdinSplitPct(clamp(rawPct, 18, 72));
    };

    const onUp = () => {
      setIsDragging(null);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const mobileTabOptions = useMemo(
    () => [
      { value: "code" as const, label: copy.compilerPage.tabCode },
      { value: "output" as const, label: copy.compilerPage.tabOutput },
    ],
    [copy.compilerPage.tabCode, copy.compilerPage.tabOutput]
  );

  const activeFilename = handoffFilename ?? currentPreset.filename;
  const shortcutHint = isMac ? "⌘↵" : "Ctrl↵";
  const uiDir = uiLang === "ar" ? "rtl" : "ltr";

  const renderStatusReadout = () => {
    if (running) {
      return (
        <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
          <span>{copy.compilerPage.runningPrefix}</span>
          <span dir="ltr" className="font-mono tabular-nums">
            {elapsedSec}s
          </span>
        </span>
      );
    }
    if (!result) {
      return (
        <span className="text-[var(--text-tertiary)]">
          {copy.compilerPage.ready}
        </span>
      );
    }
    if (result.status === "ok") {
      return (
        <span className="inline-flex items-center gap-1.5 text-[var(--status-correct)]">
          <span>{copy.compilerPage.compiledOk}</span>
          <span>·</span>
          {result.cached ? (
            <span
              className={
                uiLang === "ar" ? "tracking-normal" : "font-mono tabular-nums"
              }
            >
              {copy.compilerPage.cachedBadge}
            </span>
          ) : (
            <span dir="ltr" className="font-mono tabular-nums">
              {result.runtimeMs} ms
            </span>
          )}
        </span>
      );
    }
    return (
      <span className="text-[var(--status-wrong)]">
        {result.status === "compile_error"
          ? copy.compilerPage.compileError
          : copy.compilerPage.runtimeError}
      </span>
    );
  };

  const renderStdinWarningBadge = () => {
    if (!showEmptyStdinWarning) return null;
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-warning)]">
        <AlertCircle className="h-3 w-3 shrink-0" strokeWidth={1.6} />
        <span>{copy.compilerPage.emptyStdinWarning}</span>
      </span>
    );
  };

  const renderPostRunEmptyStdinBanner = () => {
    if (!showPostRunEmptyStdinBanner) return null;
    return (
      <div
        dir={uiDir}
        lang={uiLang}
        className="mx-3.5 mt-3 rounded-[11px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0"
      >
        <div className="flex items-start gap-2 min-w-0 flex-1">
          <AlertCircle
            className="h-4 w-4 text-[var(--status-warning)] shrink-0 mt-0.5"
            strokeWidth={1.6}
          />
          <p className="text-[12px] leading-[1.55] text-[var(--text-primary)]">
            {copy.compilerPage.postRunEmptyStdinHint}
          </p>
        </div>

        <button
          type="button"
          onClick={handleFocusInput}
          className="inline-flex h-7 items-center rounded-lg border border-[var(--status-warning-border)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] shrink-0 cursor-pointer"
        >
          {copy.compilerPage.focusInputBtn}
        </button>
      </div>
    );
  };

  const renderOutputBody = () => {
    if (running && !result) {
      return (
        <div
          dir={uiDir}
          className="flex-1 min-h-0 flex items-center justify-center p-6 text-[13px] text-[var(--text-secondary)]"
        >
          <div className="inline-flex items-center gap-2.5">
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
            <span>{copy.compilerPage.runningPrefix}</span>
            <span dir="ltr" className="font-mono tabular-nums">
              {elapsedSec}s
            </span>
          </div>
        </div>
      );
    }

    if (result) {
      return (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {renderPostRunEmptyStdinBanner()}
          <pre
            dir="ltr"
            translate="no"
            className={`flex-1 min-h-0 overflow-auto px-4 py-3.5 font-mono text-[12.5px] leading-[1.65] text-left whitespace-pre-wrap break-words ${
              running ? "opacity-60 transition-opacity" : ""
            } ${
              result.status !== "ok"
                ? "text-[var(--status-wrong)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            {outputText}
          </pre>
        </div>
      );
    }

    return (
      <div
        dir={uiDir}
        lang={uiLang}
        className={`flex-1 min-h-0 px-4 py-3.5 text-[12.5px] leading-[1.65] text-[var(--text-tertiary)] text-start ${
          uiLang === "ar" ? "tracking-normal" : "font-mono"
        }`}
      >
        {copy.compilerPage.emptyPrompt}
      </div>
    );
  };

  return (
    <div
      className={`mx-auto w-full max-w-[1440px] px-3 sm:px-6 pt-3 sm:pt-4 pb-24 md:pb-6 ${
        isDragging ? "select-none" : ""
      }`}
    >
      {/* Unified Monochrome Editorial IDE Studio Frame */}
      <div className="rounded-[20px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-[0_1px_2px_rgba(0,0,0,0.04)] overflow-hidden flex flex-col lg:h-[calc(100dvh-136px)] min-h-[580px]">
        {/* Subtle One-Line Handoff Notice (e.g. Loaded from CSE014) */}
        {handoffSource && (
          <div
            dir={uiDir}
            lang={uiLang}
            className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 px-3.5 sm:px-4 py-1.5 text-[12px] text-[var(--text-secondary)] shrink-0"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[var(--text-primary)] shrink-0"
              />
              <span className="truncate font-medium text-[var(--text-primary)]">
                {copy.compilerPage.loadedFromNotice(handoffSource)}
              </span>
              {handoffFilename && (
                <span
                  dir="ltr"
                  className="hidden sm:inline font-mono text-[11px] text-[var(--text-tertiary)]"
                >
                  · {handoffFilename}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                sound.tick();
                setHandoffSource(null);
              }}
              aria-label={copy.compilerPage.dismissNotice}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          </div>
        )}

        {/* Slim Single-Row IDE Toolbar */}
        <div
          dir={uiDir}
          className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/35 px-3 sm:px-4 py-2.5 shrink-0"
        >
          {/* Start Cluster: Language + Preset + Active File */}
          <div className="flex flex-wrap items-center gap-2">
            <div dir="ltr">
              <SegmentedControl<CompilerLanguage>
                options={LANG_OPTIONS}
                value={language}
                onChange={handleLanguageChange}
                ariaLabel="Compiler language"
              />
            </div>

            <label className="inline-flex items-center">
              <span className="sr-only">{copy.compilerPage.presetLabel}</span>
              <select
                value={presetId}
                onChange={(e) => handlePresetChange(e.target.value)}
                className="h-9 rounded-[10px] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-3 text-[16px] sm:text-[12.5px] font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)] transition-colors cursor-pointer"
              >
                {presets.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {uiLang === "ar" ? preset.labelAr : preset.label}
                  </option>
                ))}
              </select>
            </label>

            <span
              dir="ltr"
              className="hidden xl:inline-flex items-center gap-1.5 rounded-[9px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/70 px-2.5 py-1 font-mono text-[11.5px] text-[var(--text-secondary)]"
            >
              <Terminal
                className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
                strokeWidth={1.6}
              />
              <span>{activeFilename}</span>
            </span>
          </div>

          {/* End Cluster: Engine + Latency Pill, Copy, Reset, Primary Run + Cancel */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Live Engine + Latency Pill */}
            <div
              className={`hidden sm:inline-flex h-8 items-center gap-2 rounded-full border px-3 text-[11.5px] font-medium ${
                result?.provider === "local-preview"
                  ? "bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning)]"
                  : "bg-[var(--surface-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full ${
                  running
                    ? "bg-[var(--accent)] animate-pulse"
                    : result?.provider === "local-preview"
                      ? "bg-[var(--status-warning)]"
                      : result && result.status !== "ok"
                        ? "bg-[var(--status-wrong)]"
                        : "bg-[var(--status-correct)]"
                }`}
              />
              <span
                dir={
                  result?.provider === "local-preview" && uiLang === "ar"
                    ? "rtl"
                    : "ltr"
                }
                className={
                  result?.provider === "local-preview" && uiLang === "ar"
                    ? "tracking-normal"
                    : "font-mono"
                }
              >
                {providerBadgeText}
              </span>
              {running ? (
                <>
                  <span className="text-[var(--text-tertiary)]">·</span>
                  <span
                    dir="ltr"
                    className="font-mono tabular-nums text-[var(--text-primary)]"
                  >
                    {elapsedSec}s
                  </span>
                </>
              ) : result ? (
                <>
                  <span className="text-[var(--text-tertiary)]">·</span>
                  {result.cached ? (
                    <span
                      className={`text-[var(--status-correct)] ${
                        uiLang === "ar"
                          ? "tracking-normal"
                          : "font-mono tabular-nums"
                      }`}
                    >
                      {copy.compilerPage.cachedBadge}
                    </span>
                  ) : (
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums text-[var(--text-primary)]"
                    >
                      {result.runtimeMs} ms
                    </span>
                  )}
                </>
              ) : null}
            </div>

            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              {copiedCode ? (
                <Check
                  className="h-3.5 w-3.5 text-[var(--status-correct)]"
                  strokeWidth={1.8}
                />
              ) : (
                <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
              )}
              <span className="hidden sm:inline">
                {copiedCode ? copy.compilerPage.copied : copy.compilerPage.copy}
              </span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden sm:inline">{copy.compilerPage.reset}</span>
            </button>

            {/* Primary Run + Mid-Flight Cancel (Desktop Toolbar) */}
            <div className="hidden lg:inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleRun()}
                disabled={running || isCooldownBlocked}
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-65 disabled:cursor-not-allowed text-[var(--btn-primary-fg)] ps-3.5 pe-3 text-[12.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
              >
                {running ? (
                  <>
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      strokeWidth={1.6}
                    />
                    <span>{copy.compilerPage.runningPrefix}</span>
                    <span dir="ltr" className="font-mono tabular-nums">
                      {elapsedSec}s
                    </span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>{copy.compilerPage.runCode}</span>
                    <kbd
                      dir="ltr"
                      className="ms-0.5 rounded-[5px] border border-current/20 px-1.5 py-0.5 font-mono text-[10.5px] leading-none opacity-80"
                    >
                      {shortcutHint}
                    </kbd>
                  </>
                )}
              </button>

              {running && (
                <button
                  type="button"
                  onClick={handleCancelRun}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-3 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.compilerPage.cancelRun}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ============================================================ */}
        {/* DESKTOP (lg+): Resizable Split Workbench (Locked dir="ltr")   */}
        {/* ============================================================ */}
        <div
          ref={splitContainerRef}
          dir="ltr"
          className="hidden lg:flex flex-1 min-h-0 relative"
        >
          {/* Left Pane: Source Code Editor */}
          {expandedPane !== "output" && (
            <div
              style={{
                width:
                  expandedPane === "editor" ? "100%" : `${editorSplitPct}%`,
              }}
              className="h-full min-h-0 flex flex-col"
            >
              <div
                dir={uiDir}
                className="flex h-9 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/20 px-3.5 text-[12px] shrink-0"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Terminal
                    className="h-3.5 w-3.5 text-[var(--text-tertiary)] shrink-0"
                    strokeWidth={1.6}
                  />
                  <span
                    dir="ltr"
                    className="font-mono text-[12px] font-medium text-[var(--text-primary)] truncate"
                  >
                    {activeFilename}
                  </span>
                  <span className="text-[var(--text-tertiary)]">·</span>
                  <span className="text-[11.5px] text-[var(--text-tertiary)] tabular-nums">
                    {copy.compilerPage.linesCount(codeLineCount)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => toggleExpandPane("editor")}
                  aria-label={
                    expandedPane === "editor"
                      ? copy.compilerPage.restorePane
                      : copy.compilerPage.expandPane
                  }
                  title={
                    expandedPane === "editor"
                      ? copy.compilerPage.restorePane
                      : copy.compilerPage.expandPane
                  }
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                >
                  {expandedPane === "editor" ? (
                    <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  ) : (
                    <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                  )}
                </button>
              </div>

              <CodeEditor
                value={code}
                onChange={handleCodeChange}
                ariaLabel="Source code editor"
                minHeightClass="min-h-0"
                borderless
                errorLines={activeErrorLines}
                onRunShortcut={() => void handleRun()}
                className="flex-1 h-full"
              />
            </div>
          )}

          {/* Draggable Horizontal Axis Divider (Editor 58% <-> I/O Console 42%) */}
          {expandedPane === "none" && (
            <div
              role="separator"
              tabIndex={0}
              aria-orientation="vertical"
              aria-label={copy.compilerPage.resizeEditorAria}
              aria-valuemin={32}
              aria-valuemax={74}
              aria-valuenow={Math.round(editorSplitPct)}
              onPointerDown={startEditorSplitDrag}
              onDoubleClick={() => setEditorSplitPct(DEFAULT_EDITOR_PCT)}
              onKeyDown={(e) => {
                if (e.key === "ArrowLeft") {
                  e.preventDefault();
                  setEditorSplitPct((p) => clamp(p - 2, 32, 74));
                } else if (e.key === "ArrowRight") {
                  e.preventDefault();
                  setEditorSplitPct((p) => clamp(p + 2, 32, 74));
                }
              }}
              className="group relative z-20 -mx-1 w-2 shrink-0 cursor-col-resize flex items-center justify-center focus:outline-none touch-none"
            >
              <span
                aria-hidden="true"
                className={`h-full w-px transition-colors ${
                  isDragging === "editor"
                    ? "bg-[var(--accent)]"
                    : "bg-[var(--border-hairline)] group-hover:bg-[var(--border-strong)]"
                }`}
              />
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute h-7 w-1 rounded-full transition-opacity ${
                  isDragging === "editor"
                    ? "bg-[var(--accent)] opacity-100"
                    : "bg-[var(--text-tertiary)]/50 opacity-0 group-hover:opacity-100"
                }`}
              />
            </div>
          )}

          {/* Right Column: I/O Console (Input 35% + Output 65%) */}
          {expandedPane !== "editor" && (
            <div
              ref={ioContainerRef}
              style={{
                width:
                  expandedPane === "output"
                    ? "100%"
                    : `${100 - editorSplitPct}%`,
              }}
              className="h-full min-h-0 flex flex-col"
            >
              {/* Top Pane: Input (stdin) */}
              {expandedPane !== "output" && (
                <div
                  style={{ height: `${stdinSplitPct}%` }}
                  className="min-h-0 flex flex-col"
                >
                  <div
                    dir={uiDir}
                    className="flex h-9 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/20 px-3.5 text-[12px] shrink-0"
                  >
                    <span className="font-medium text-[var(--text-secondary)]">
                      {copy.compilerPage.stdinTitle}
                    </span>

                    {showEmptyStdinWarning ? (
                      renderStdinWarningBadge()
                    ) : (
                      <span
                        dir="ltr"
                        className="font-mono text-[11px] text-[var(--text-tertiary)]"
                      >
                        UTF-8
                      </span>
                    )}
                  </div>

                  <textarea
                    ref={desktopStdinRef}
                    dir="ltr"
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        e.preventDefault();
                        void handleRun();
                      }
                    }}
                    placeholder={copy.compilerPage.stdinPlaceholder}
                    spellCheck={false}
                    className="flex-1 w-full min-h-0 resize-none bg-transparent px-4 py-3 font-mono text-[12.5px] leading-[1.6] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]/70 focus:outline-none text-left"
                  />
                </div>
              )}

              {/* Draggable Vertical Axis Divider (Input 35% <-> Output 65%) */}
              {expandedPane === "none" && (
                <div
                  role="separator"
                  tabIndex={0}
                  aria-orientation="horizontal"
                  aria-label={copy.compilerPage.resizeIoAria}
                  aria-valuemin={18}
                  aria-valuemax={72}
                  aria-valuenow={Math.round(stdinSplitPct)}
                  onPointerDown={startIoSplitDrag}
                  onDoubleClick={() => setStdinSplitPct(DEFAULT_STDIN_PCT)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowUp") {
                      e.preventDefault();
                      setStdinSplitPct((p) => clamp(p - 3, 18, 72));
                    } else if (e.key === "ArrowDown") {
                      e.preventDefault();
                      setStdinSplitPct((p) => clamp(p + 3, 18, 72));
                    }
                  }}
                  className="group relative z-20 -my-1 h-2 shrink-0 cursor-row-resize flex items-center justify-center focus:outline-none touch-none"
                >
                  <span
                    aria-hidden="true"
                    className={`w-full h-px transition-colors ${
                      isDragging === "io"
                        ? "bg-[var(--accent)]"
                        : "bg-[var(--border-hairline)] group-hover:bg-[var(--border-strong)]"
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute w-7 h-1 rounded-full transition-opacity ${
                      isDragging === "io"
                        ? "bg-[var(--accent)] opacity-100"
                        : "bg-[var(--text-tertiary)]/50 opacity-0 group-hover:opacity-100"
                    }`}
                  />
                </div>
              )}

              {/* Bottom Pane: Output (stdout) */}
              <div
                style={{
                  height:
                    expandedPane === "output"
                      ? "100%"
                      : `${100 - stdinSplitPct}%`,
                }}
                className="min-h-0 flex flex-col bg-[var(--surface-subtle)]/15"
              >
                <div
                  dir={uiDir}
                  className="flex h-9 items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/20 px-3.5 text-[12px] shrink-0"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-medium text-[var(--text-secondary)] truncate">
                      {copy.compilerPage.stdoutTitle}
                    </span>
                    <span className="text-[var(--text-tertiary)]">·</span>
                    <span className="text-[11.5px] font-medium truncate">
                      {renderStatusReadout()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={handleCopyOutput}
                      disabled={!result}
                      title={copy.compilerPage.copyOutput}
                      aria-label={copy.compilerPage.copyOutput}
                      className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      {copiedOut ? (
                        <Check
                          className="h-3 w-3 text-[var(--status-correct)]"
                          strokeWidth={1.8}
                        />
                      ) : (
                        <Copy className="h-3 w-3" strokeWidth={1.6} />
                      )}
                      <span>
                        {copiedOut
                          ? copy.compilerPage.copied
                          : copy.compilerPage.copy}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleClearOutput}
                      disabled={!result}
                      title={copy.compilerPage.clearOutput}
                      aria-label={copy.compilerPage.clearOutput}
                      className="inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
                    >
                      <Eraser className="h-3 w-3" strokeWidth={1.6} />
                      <span>{copy.compilerPage.clearOutput}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleExpandPane("output")}
                      aria-label={
                        expandedPane === "output"
                          ? copy.compilerPage.restorePane
                          : copy.compilerPage.expandPane
                      }
                      title={
                        expandedPane === "output"
                          ? copy.compilerPage.restorePane
                          : copy.compilerPage.expandPane
                      }
                      className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                    >
                      {expandedPane === "output" ? (
                        <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                      )}
                    </button>
                  </div>
                </div>

                {renderOutputBody()}

                {result?.provider === "local-preview" && (
                  <div
                    dir={uiDir}
                    className="border-t border-[var(--border-hairline)] px-3.5 py-2 text-[11.5px] text-[var(--status-warning)] shrink-0"
                  >
                    {copy.compilerPage.offlineFallbackNote}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ============================================================ */}
        {/* MOBILE / TABLET (< lg): Segmented Tabs (Code | Output)       */}
        {/* ============================================================ */}
        <div dir={uiDir} className="flex lg:hidden flex-1 flex-col min-h-[440px]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/20 px-3 py-2 shrink-0">
            <SegmentedControl<MobilePaneTab>
              options={mobileTabOptions}
              value={mobileTab}
              onChange={setMobileTab}
              ariaLabel="Compiler workspace view"
            />

            <span className="text-[11.5px] font-medium">
              {renderStatusReadout()}
            </span>
          </div>

          {mobileTab === "code" && (
            <div className="flex-1 flex flex-col min-h-[380px]">
              {/* File Strip + Collapsible Stdin Toggle */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3 py-2 text-[11.5px] text-[var(--text-secondary)]">
                <span dir="ltr" className="inline-flex items-center gap-1.5 font-mono">
                  <Terminal
                    className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
                    strokeWidth={1.6}
                  />
                  <span>{activeFilename}</span>
                </span>

                <button
                  type="button"
                  onClick={() => {
                    sound.tick();
                    setMobileStdinOpen((v) => !v);
                  }}
                  aria-expanded={mobileStdinOpen}
                  className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                    showEmptyStdinWarning
                      ? "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] text-[var(--status-warning)]"
                      : mobileStdinOpen || stdin.trim().length > 0
                        ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  <span>{copy.compilerPage.tabInput}</span>
                  {showEmptyStdinWarning && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full bg-[var(--status-warning)]"
                    />
                  )}
                </button>
              </div>

              {/* Collapsible Stdin Tray inside Code Pane */}
              {mobileStdinOpen && (
                <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/35 px-3 py-2.5 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11.5px]">
                    <span className="font-medium text-[var(--text-secondary)]">
                      {copy.compilerPage.stdinTitle}
                    </span>
                    {renderStdinWarningBadge()}
                  </div>
                  <textarea
                    ref={mobileStdinRef}
                    dir="ltr"
                    rows={3}
                    value={stdin}
                    onChange={(e) => setStdin(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                        e.preventDefault();
                        void handleRun();
                      }
                    }}
                    placeholder={copy.compilerPage.stdinPlaceholder}
                    spellCheck={false}
                    className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-3 py-2 font-mono text-[16px] sm:text-[13px] leading-[1.55] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]/70 focus:outline-none focus:border-[var(--accent)] text-left"
                  />
                </div>
              )}

              {/* Compact Quick-Symbol Row for Mobile Coding ({ } ( ) ; * &) */}
              <div
                dir="ltr"
                translate="no"
                className="flex items-center justify-between gap-1.5 border-b border-white/[0.08] bg-[#10131A] px-2.5 py-1.5"
              >
                {QUICK_SYMBOLS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => handleInsertQuickSymbol(sym)}
                    aria-label={`Insert ${sym}`}
                    className="flex-1 min-h-[34px] max-w-[48px] rounded-lg border border-white/[0.1] bg-white/[0.06] active:bg-white/[0.16] font-mono text-[14px] font-medium text-[#E5E7EB] transition-colors cursor-pointer"
                  >
                    {sym}
                  </button>
                ))}
              </div>

              <CodeEditor
                value={code}
                onChange={handleCodeChange}
                textareaRef={mobileEditorTextareaRef}
                ariaLabel="Source code editor"
                minHeightClass="min-h-[340px]"
                borderless
                errorLines={activeErrorLines}
                onRunShortcut={() => void handleRun()}
                className="flex-1"
              />
            </div>
          )}

          {mobileTab === "output" && (
            <div className="flex-1 flex flex-col min-h-[380px]">
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-3.5 py-2 text-[12px]">
                <span className="font-medium text-[var(--text-secondary)]">
                  {copy.compilerPage.stdoutTitle}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleCopyOutput}
                    disabled={!result}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11.5px] font-medium text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    {copiedOut ? (
                      <Check
                        className="h-3 w-3 text-[var(--status-correct)]"
                        strokeWidth={1.8}
                      />
                    ) : (
                      <Copy className="h-3 w-3" strokeWidth={1.6} />
                    )}
                    <span>
                      {copiedOut
                        ? copy.compilerPage.copied
                        : copy.compilerPage.copy}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleClearOutput}
                    disabled={!result}
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 text-[11.5px] font-medium text-[var(--text-secondary)] disabled:opacity-40 cursor-pointer"
                  >
                    <Eraser className="h-3 w-3" strokeWidth={1.6} />
                    <span>{copy.compilerPage.clearOutput}</span>
                  </button>
                </div>
              </div>

              {renderOutputBody()}

              {result?.provider === "local-preview" && (
                <div className="border-t border-[var(--border-hairline)] px-3.5 py-2 text-[11.5px] text-[var(--status-warning)]">
                  {copy.compilerPage.offlineFallbackNote}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile / Tablet Floating Run Bar (< lg) */}
      <div
        dir={uiDir}
        className="lg:hidden sticky bottom-[max(0.75rem,env(safe-area-inset-bottom))] md:bottom-4 z-30 mt-3"
      >
        <div className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/90 backdrop-blur-md p-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.12)] flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={running || isCooldownBlocked}
            className="flex-1 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] disabled:opacity-65 disabled:cursor-not-allowed text-[var(--btn-primary-fg)] text-[13.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
          >
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.6} />
                <span>{copy.compilerPage.runningPrefix}</span>
                <span dir="ltr" className="font-mono tabular-nums">
                  {elapsedSec}s
                </span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" strokeWidth={1.6} />
                <span>{copy.compilerPage.runCode}</span>
              </>
            )}
          </button>

          {running && (
            <button
              type="button"
              onClick={handleCancelRun}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3.5 text-[13px] font-medium text-[var(--text-primary)] active:scale-[0.985] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.compilerPage.cancelRun}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
