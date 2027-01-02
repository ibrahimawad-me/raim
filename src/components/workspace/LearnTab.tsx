"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import katex from "katex";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronsUpDown,
  Circle,
  Clock,
  Compass,
  Copy,
  FileDown,
  Flag,
  FolderOpen,
  FunctionSquare,
  HelpCircle,
  Info,
  Lightbulb,
  Link2,
  ListChecks,
  Loader2,
  Maximize2,
  Minimize2,
  PanelLeft,
  PenTool,
  Table2,
  Terminal,
  X,
} from "lucide-react";
import type {
  LearnBlock,
  Lecture,
  LessonSection,
  SubjectContentBundle,
} from "@/types/curriculum";
import {
  prepareCSharpSnippetForLab,
  setCompilerHandoff,
} from "@/lib/compiler";
import { hasFormulaSheet } from "@/data/formulas";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { HighlightedCode } from "@/components/ui/CodeEditor";
import { CodeSnippetCard } from "@/components/ui/CodeSnippetCard";
import { FormulaDrawer } from "@/components/ui/FormulaDrawer";
import { OverviewTab } from "@/components/workspace/OverviewTab";
import { RichText } from "@/components/workspace/RichText";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";

interface LearnTabProps {
  bundle: SubjectContentBundle;
  activeLessonId: string | null;
  showOverview?: boolean;
  onSelectOverview?: () => void;
  onSelectLesson: (lessonId: string) => void;
  onStartSmartSession?: () => void;
  onPracticeLecture?: (lectureId: string) => void;
  onOpenBanks?: () => void;
}

function renderKatexHtml(latex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
    });
  } catch {
    return latex;
  }
}

function hasBlockMasri(block: LearnBlock): boolean {
  switch (block.type) {
    case "bullets":
    case "traps":
      return Boolean(block.masriTitle || block.masriItems?.length);
    case "compare":
    case "decisionMatrix":
      return Boolean(
        block.masriTitle ||
          block.masriHeaders?.length ||
          block.masriRows?.length
      );
    case "code":
      return Boolean(block.masriCaption);
    case "formula":
      return Boolean(
        block.masriTitle ||
          block.masriNote ||
          block.symbols.some((s) => Boolean(s.masriMeaning)) ||
          block.workedExample?.masriGiven ||
          block.workedExample?.masriSteps?.length ||
          block.workedExample?.masriResult
      );
    case "intuition":
      return Boolean(
        block.masriTitle || block.masriBody || block.masriKeyTakeaway
      );
    case "workedExample":
      return Boolean(
        block.masriTitle ||
          block.masriProblem ||
          block.masriSteps?.length ||
          block.masriFinalAnswer
      );
    case "selfCheck":
      return Boolean(
        block.masriTitle ||
          block.items.some((item) =>
            Boolean(
              item.masriQuestion || item.masriAnswer || item.masriExplanation
            )
          )
      );
  }
}

function hasSectionStructuredMasri(section: LessonSection): boolean {
  return Boolean(
    section.masriTitle ||
      section.masriGuidingQuestion ||
      section.masriContent ||
      section.masriBody?.length ||
      section.masriExamNote ||
      section.masriRememberBox ||
      section.masriQuickSummary?.length ||
      section.codeSnippet?.masriCaption ||
      section.blocks?.some(hasBlockMasri)
  );
}

function hasLectureMasri(lecture: Lecture): boolean {
  return Boolean(
    lecture.masriTitle ||
      lecture.masriSummary ||
      lecture.masriBody?.length ||
      lecture.examTraps?.length ||
      lecture.sections.some(hasSectionStructuredMasri)
  );
}

export function LearnTab({
  bundle,
  activeLessonId,
  showOverview = false,
  onSelectOverview,
  onSelectLesson,
  onStartSmartSession,
  onPracticeLecture,
  onOpenBanks,
}: LearnTabProps) {
  const router = useRouter();
  const { subject, lectures, questions } = bundle;
  const {
    uiLang,
    copy,
    focusMode,
    setFocusMode,
    toggleFocusMode,
    commandPaletteOpen,
    shortcutsModalOpen,
    aboutModalOpen,
    backupModalOpen,
    reportContext,
    isLectureMastered,
    toggleLectureMastered,
    getMasteredLectureCount,
    openReportModal,
    showToast,
  } = useRaim();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedLessonLink, setCopiedLessonLink] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [lessonMode, setLessonMode] = useState<"en" | "masri">("en");
  const [formulaDrawerOpen, setFormulaDrawerOpen] = useState(false);
  const [expandedSolutions, setExpandedSolutions] = useState<
    Record<string, boolean>
  >({});
  const [revealedChecks, setRevealedChecks] = useState<Record<string, boolean>>(
    {}
  );
  const mobileRailRef = useRef<HTMLDivElement | null>(null);

  // Determine the active lecture from activeLessonId (falls back cleanly to lecture 0)
  const activeLectureIndex = useMemo(() => {
    if (!lectures.length) return -1;
    if (!activeLessonId) return 0;
    const bySection = lectures.findIndex((lec) =>
      lec.sections.some((sec) => sec.id === activeLessonId)
    );
    if (bySection >= 0) return bySection;
    const byLecture = lectures.findIndex((lec) => lec.id === activeLessonId);
    return byLecture >= 0 ? byLecture : 0;
  }, [lectures, activeLessonId]);

  const activeLecture: Lecture | null =
    activeLectureIndex >= 0 ? lectures[activeLectureIndex] : null;
  const prevLecture: Lecture | null =
    activeLectureIndex > 0 ? lectures[activeLectureIndex - 1] : null;
  const nextLecture: Lecture | null =
    activeLectureIndex >= 0 && activeLectureIndex < lectures.length - 1
      ? lectures[activeLectureIndex + 1]
      : null;

  const allLectureIds = useMemo(
    () => lectures.map((lec) => lec.id),
    [lectures]
  );
  const masteredCount = getMasteredLectureCount(subject.id, allLectureIds);
  const masteryPercent = lectures.length
    ? Math.round((masteredCount / lectures.length) * 100)
    : 0;

  // Collect all collapsible workedExample and selfCheck keys in the active lecture
  const collapsibleKeys = useMemo(() => {
    const workedKeys: string[] = [];
    const checkKeys: string[] = [];
    if (!activeLecture) return { workedKeys, checkKeys };

    activeLecture.sections.forEach((sec) => {
      sec.blocks?.forEach((block, bIdx) => {
        const keyId = `${sec.id}-blk-${bIdx}`;
        if (block.type === "workedExample") {
          workedKeys.push(keyId);
        } else if (block.type === "selfCheck") {
          block.items.forEach((_, iIdx) => {
            checkKeys.push(`${keyId}-chk-${iIdx}`);
          });
        }
      });
    });

    return { workedKeys, checkKeys };
  }, [activeLecture]);

  const hasInteractiveSolutions =
    collapsibleKeys.workedKeys.length > 0 ||
    collapsibleKeys.checkKeys.length > 0;

  const allSolutionsExpanded = useMemo(() => {
    if (!hasInteractiveSolutions) return false;
    const allWorked = collapsibleKeys.workedKeys.every(
      (k) => Boolean(expandedSolutions[k])
    );
    const allChecks = collapsibleKeys.checkKeys.every(
      (k) => Boolean(revealedChecks[k])
    );
    return allWorked && allChecks;
  }, [
    hasInteractiveSolutions,
    collapsibleKeys,
    expandedSolutions,
    revealedChecks,
  ]);

  const lectureQuestionCount = useMemo(() => {
    if (!activeLecture) return 0;
    return questions.filter((q) => q.lectureId === activeLecture.id).length;
  }, [questions, activeLecture]);

  // Keep active mobile lecture pill scrolled into view gently
  useEffect(() => {
    if (!mobileRailRef.current) return;
    const selector = showOverview
      ? `[data-lecture-pill="__overview__"]`
      : activeLecture
        ? `[data-lecture-pill="${activeLecture.id}"]`
        : null;
    if (!selector) return;
    const activeBtn = mobileRailRef.current.querySelector<HTMLElement>(selector);
    if (activeBtn) {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
  }, [activeLecture, showOverview]);

  // Smoothly scroll to deep-linked sub-section when opening a specific section link
  useEffect(() => {
    if (showOverview || !activeLessonId || !activeLecture) return;
    const isSubSection =
      activeLecture.sections.length > 1 &&
      activeLecture.sections[0]?.id !== activeLessonId &&
      activeLecture.sections.some((sec) => sec.id === activeLessonId);
    if (!isSubSection || typeof window === "undefined") return;
    const id = window.requestAnimationFrame(() => {
      const el = document.getElementById(`sec-${activeLessonId}`);
      el?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    return () => window.cancelAnimationFrame(id);
  }, [activeLessonId, activeLecture, showOverview]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  // Studio Focus Mode shortcuts in LearnTab (Z toggles, Esc exits)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        commandPaletteOpen ||
        shortcutsModalOpen ||
        aboutModalOpen ||
        backupModalOpen ||
        Boolean(reportContext) ||
        drawerOpen ||
        formulaDrawerOpen
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "Escape" && focusMode) {
        event.preventDefault();
        sound.tick();
        setFocusMode(false);
        return;
      }
      if (event.key.toLowerCase() === "z") {
        event.preventDefault();
        sound.tick();
        toggleFocusMode();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    commandPaletteOpen,
    shortcutsModalOpen,
    aboutModalOpen,
    backupModalOpen,
    reportContext,
    drawerOpen,
    formulaDrawerOpen,
    focusMode,
    setFocusMode,
    toggleFocusMode,
  ]);

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";
  const showFormulaTool = hasFormulaSheet(subject.id);

  const hasMasriContent = useMemo(
    () => (activeLecture ? hasLectureMasri(activeLecture) : false),
    [activeLecture]
  );

  const hasPerSectionOrBlockMasri = useMemo(
    () => Boolean(activeLecture?.sections.some(hasSectionStructuredMasri)),
    [activeLecture]
  );

  const effectiveLessonMode: "en" | "masri" = hasMasriContent
    ? lessonMode
    : "en";

  const handleSelectLecture = (lecture: Lecture, scrollTop = true) => {
    sound.tick();
    const firstSectionId = lecture.sections[0]?.id ?? lecture.id;
    onSelectLesson(firstSectionId);
    setDrawerOpen(false);
    if (scrollTop && typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSelectSection = (lecture: Lecture, section: LessonSection) => {
    sound.tick();
    const sameLecture = activeLecture?.id === lecture.id;
    onSelectLesson(section.id);
    setDrawerOpen(false);
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        const el = document.getElementById(`sec-${section.id}`);
        if (el) {
          el.scrollIntoView({
            behavior: sameLecture ? "smooth" : "auto",
            block: "start",
          });
        }
      });
    }
  };

  const handleToggleAllSolutions = () => {
    sound.tick();
    const target = !allSolutionsExpanded;
    setExpandedSolutions((prev) => {
      const next = { ...prev };
      for (const k of collapsibleKeys.workedKeys) next[k] = target;
      return next;
    });
    setRevealedChecks((prev) => {
      const next = { ...prev };
      for (const k of collapsibleKeys.checkKeys) next[k] = target;
      return next;
    });
  };

  const handleToggleMastered = (lectureId: string) => {
    const nowMastered = toggleLectureMastered(subject.id, lectureId);
    if (nowMastered) sound.confirm();
    else sound.tick();
    showToast(
      nowMastered
        ? copy.workspace.learn.masteredToast
        : copy.workspace.learn.unmasteredToast
    );
  };

  const handlePracticeUnit = () => {
    if (!activeLecture) return;
    sound.thock();
    if (onPracticeLecture) {
      onPracticeLecture(activeLecture.id);
    } else if (onOpenBanks) {
      onOpenBanks();
    }
  };

  const handleCopyLessonLink = async () => {
    if (!activeLecture) return;
    sound.tick();
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/subjects/${subject.id}?tab=learn&unit=${encodeURIComponent(
      activeLecture.id
    )}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopiedLessonLink(true);
    showToast(copy.workspace.learn.lessonLinkCopiedToast);
    window.setTimeout(() => setCopiedLessonLink(false), 1800);
  };

  const handleSaveLecturePdf = async () => {
    if (!activeLecture || exportingPdf) return;
    sound.thock();
    setExportingPdf(true);
    try {
      const { exportLearnLecturePdf } = await import("@/lib/pdf-export");
      await exportLearnLecturePdf(
        subject,
        activeLecture,
        copy,
        effectiveLessonMode
      );
      sound.confirm();
      showToast(copy.workspace.learn.lecturePdfSavedToast);
    } catch {
      sound.wrong();
      showToast(copy.workspace.learn.lecturePdfErrorToast);
    } finally {
      setExportingPdf(false);
    }
  };

  const handleCopyCode = async (code: string, copyKey: string) => {
    sound.tick();
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = code;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    setCopiedId(copyKey);
    showToast(copy.workspace.learn.copiedCode);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === copyKey ? null : prev));
    }, 1800);
  };

  const handleOpenInCompiler = (
    code: string,
    rawLanguage: string,
    filename?: string
  ) => {
    sound.thock();
    const langNorm: "csharp" | "cpp" =
      rawLanguage.toLowerCase() === "cpp" || rawLanguage.toLowerCase() === "c++"
        ? "cpp"
        : "csharp";
    const preparedCode =
      langNorm === "csharp" ? prepareCSharpSnippetForLab(code) : code;
    setCompilerHandoff({
      language: langNorm,
      code: preparedCode,
      sourceTitle: subject.code,
      filename,
    });
    router.push("/compiler");
  };

  const renderCodeCard = (params: {
    keyId: string;
    language: string;
    filename?: string;
    code: string;
    caption?: string;
    captionIsMasri?: boolean;
    compact?: boolean;
  }) => {
    const defaultFilename =
      params.language.toLowerCase() === "cpp" ? "main.cpp" : "Program.cs";
    return (
      <div
        key={params.keyId}
        dir="ltr"
        lang="en"
        translate="no"
        className={`${
          params.compact ? "mt-3.5" : "mt-6"
        } max-w-full overflow-hidden rounded-[14px] recessed-well text-left learn-block-card`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-4 py-2">
          <span className="font-mono text-[11.5px] font-medium text-[var(--text-secondary)]">
            {params.filename ?? defaultFilename}
          </span>

          <div className="flex items-center gap-1.5 no-print">
            <button
              type="button"
              onClick={() => handleCopyCode(params.code, params.keyId)}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-primary)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
            >
              {copiedId === params.keyId ? (
                <>
                  <Check
                    className="h-3.5 w-3.5 text-[var(--status-correct)]"
                    strokeWidth={1.6}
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

            {subject.hasCompiler && (
              <button
                type="button"
                onClick={() =>
                  handleOpenInCompiler(
                    params.code,
                    params.language,
                    params.filename
                  )
                }
                dir={uiLang === "ar" ? "rtl" : "ltr"}
                lang={uiLang}
                className={`inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--btn-primary-bg)] text-[var(--text-primary)] hover:text-[var(--btn-primary-fg)] px-2.5 text-[11.5px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer ${
                  uiLang === "ar" ? "tracking-normal" : ""
                }`}
              >
                <Terminal className="h-3 w-3 shrink-0" strokeWidth={1.6} />
                <span>{copy.workspace.learn.runInLab}</span>
                <ArrowRight
                  className="h-3 w-3 shrink-0 rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </button>
            )}
          </div>
        </div>

        <pre
          translate="no"
          className="max-w-full overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-[var(--text-primary)]"
        >
          <HighlightedCode code={params.code} />
        </pre>

        {params.caption && (
          <div
            dir={params.captionIsMasri ? "rtl" : "ltr"}
            lang={params.captionIsMasri ? "ar" : "en"}
            className={`border-t border-[var(--border-hairline)] px-4 py-2 ${
              params.captionIsMasri
                ? "text-right text-[12.5px] leading-[1.65] tracking-normal text-[var(--text-secondary)]"
                : "font-mono text-[11.5px] text-[var(--text-tertiary)]"
            }`}
          >
            {params.captionIsMasri ? (
              <RichText text={params.caption} />
            ) : (
              params.caption
            )}
          </div>
        )}
      </div>
    );
  };

  const renderModularBlock = (
    block: LearnBlock,
    idx: number,
    lessonId: string
  ) => {
    const keyId = `${lessonId}-blk-${idx}`;
    const isMasri = effectiveLessonMode === "masri";

    switch (block.type) {
      case "intuition": {
        const useMasri =
          isMasri &&
          Boolean(
            block.masriTitle || block.masriBody || block.masriKeyTakeaway
          );
        const titleText =
          isMasri && block.masriTitle ? block.masriTitle : block.title;
        const bodyText =
          isMasri && block.masriBody ? block.masriBody : block.body;
        const takeawayText =
          isMasri && block.masriKeyTakeaway
            ? block.masriKeyTakeaway
            : block.keyTakeaway;
        const paragraphs = bodyText
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        return (
          <div
            key={keyId}
            dir={useMasri ? "rtl" : contentDir}
            lang={useMasri ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/45 p-5 sm:p-6 learn-block-card ${
              useMasri ? "text-right tracking-normal" : ""
            }`}
          >
            <div
              className={`flex items-center gap-2 text-[12px] font-semibold text-[var(--text-secondary)] ${
                useMasri
                  ? "tracking-normal"
                  : "uppercase tracking-[0.06em] rtl:tracking-normal"
              }`}
            >
              <Lightbulb className="h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span>
                <RichText text={titleText} />
              </span>
            </div>

            <div
              className={`mt-3 space-y-3 border-s-2 border-[var(--border-strong)] ps-4 text-[var(--text-primary)] ${
                useMasri
                  ? "text-[15px] leading-[1.88]"
                  : "text-[14.5px] leading-[1.78]"
              }`}
            >
              {paragraphs.map((para, pIdx) => (
                <p key={pIdx}>
                  <RichText text={para} />
                </p>
              ))}
            </div>

            {takeawayText && (
              <div
                className={`mt-4 pt-3.5 border-t border-[var(--border-hairline)] text-[var(--text-secondary)] ${
                  useMasri
                    ? "text-[14px] leading-[1.8]"
                    : "text-[13.5px] leading-[1.65]"
                }`}
              >
                <span className="font-semibold text-[var(--text-primary)] me-1.5">
                  {copy.workspace.learn.keyTakeawayLabel}:
                </span>
                <RichText text={takeawayText} />
              </div>
            )}
          </div>
        );
      }

      case "decisionMatrix": {
        const useMasri =
          isMasri &&
          Boolean(
            block.masriTitle ||
              block.masriHeaders?.length ||
              block.masriRows?.length
          );
        const titleText =
          isMasri && block.masriTitle ? block.masriTitle : block.title;
        const headers =
          isMasri && block.masriHeaders?.length
            ? block.masriHeaders
            : block.headers;
        const rows =
          isMasri && block.masriRows?.length ? block.masriRows : block.rows;
        return (
          <div
            key={keyId}
            dir={useMasri ? "rtl" : contentDir}
            lang={useMasri ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] overflow-hidden learn-block-card ${
              useMasri ? "tracking-normal" : ""
            }`}
          >
            <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-4 py-3 text-[12.5px] font-semibold text-[var(--text-primary)]">
              <Compass
                className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                strokeWidth={1.6}
              />
              <span>
                <RichText text={titleText} />
              </span>
            </div>
            <div className="max-w-full overflow-x-auto">
              <table className="w-full border-collapse text-start text-[13.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/65">
                    {headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        scope="col"
                        className="px-4 py-2.5 text-start text-[12px] font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                      >
                        <RichText text={header} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-[var(--surface-subtle)]/30 transition-colors"
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-3 align-top ${
                            useMasri ? "leading-[1.78]" : "leading-[1.65]"
                          } ${
                            cIdx === 0
                              ? "font-medium text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          <RichText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case "workedExample": {
        const isExpanded = Boolean(expandedSolutions[keyId]);
        const useMasri =
          isMasri &&
          Boolean(
            block.masriTitle ||
              block.masriProblem ||
              block.masriSteps?.length ||
              block.masriFinalAnswer
          );
        const titleText =
          isMasri && block.masriTitle ? block.masriTitle : block.title;
        const problemText =
          isMasri && block.masriProblem ? block.masriProblem : block.problem;
        const stepsList =
          isMasri && block.masriSteps?.length ? block.masriSteps : block.steps;
        const finalAnswerText =
          isMasri && block.masriFinalAnswer
            ? block.masriFinalAnswer
            : block.finalAnswer;

        return (
          <div
            key={keyId}
            dir={useMasri ? "rtl" : contentDir}
            lang={useMasri ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] overflow-hidden learn-block-card ${
              useMasri ? "text-right tracking-normal" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-4 py-3">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)] min-w-0">
                <PenTool
                  className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                  strokeWidth={1.6}
                />
                <span className="truncate">
                  <RichText text={titleText} />
                </span>
              </div>
              <span className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-tertiary)]">
                {copy.workspace.learn.workedExampleTitle}
              </span>
            </div>

            <div className="p-4 sm:p-5">
              <p
                className={`text-[var(--text-primary)] ${
                  useMasri
                    ? "text-[15px] leading-[1.85]"
                    : "text-[14.5px] leading-[1.72]"
                }`}
              >
                <RichText text={problemText} />
              </p>

              {block.code &&
                renderCodeCard({
                  keyId: `${keyId}-code`,
                  language: "csharp",
                  filename: "Example.cs",
                  code: block.code,
                  compact: true,
                })}

              <div className="mt-4 no-print">
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  onClick={() => {
                    sound.tick();
                    setExpandedSolutions((prev) => ({
                      ...prev,
                      [keyId]: !prev[keyId],
                    }));
                  }}
                  className="inline-flex h-8.5 items-center gap-2 rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)]/70 hover:bg-[var(--surface-subtle)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform duration-200 ${
                      isExpanded ? "rotate-180" : ""
                    }`}
                    strokeWidth={1.6}
                  />
                  <span>
                    {isExpanded
                      ? copy.workspace.learn.hideSolution
                      : copy.workspace.learn.showSolution}
                  </span>
                </button>
              </div>

              <div
                data-expanded={isExpanded ? "true" : "false"}
                className="learn-collapsible-body mt-4 pt-4 border-t border-[var(--border-hairline)] space-y-4"
              >
                <ol className="space-y-2.5 text-[14px] text-[var(--text-secondary)]">
                  {stepsList.map((step, stIdx) => (
                    <li key={stIdx} className="flex items-start gap-3">
                      <span
                        dir="ltr"
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] font-mono text-[11px] font-medium tabular-nums text-[var(--text-primary)]"
                      >
                        {stIdx + 1}
                      </span>
                      <span
                        className={`text-[var(--text-primary)] ${
                          useMasri ? "leading-[1.82]" : "leading-[1.7]"
                        }`}
                      >
                        <RichText text={step} />
                      </span>
                    </li>
                  ))}
                </ol>

                {block.traceTable && (
                  <div className="rounded-xl border border-[var(--border-hairline)] overflow-hidden">
                    <div className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 px-3.5 py-2 text-[11.5px] font-semibold text-[var(--text-secondary)]">
                      {copy.workspace.learn.traceTableTitle}
                    </div>
                    <div className="max-w-full overflow-x-auto">
                      <table
                        dir="ltr"
                        className="w-full border-collapse text-left font-mono text-[12px] tabular-nums"
                      >
                        <thead>
                          <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40">
                            {block.traceTable.headers.map((h, hIdx) => (
                              <th
                                key={hIdx}
                                scope="col"
                                className="px-3.5 py-2 font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                              >
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--border-hairline)]">
                          {block.traceTable.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-3.5 py-2 text-[var(--text-primary)] whitespace-nowrap"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--surface-subtle)]/55 px-4 py-3 text-[14px]">
                  <span className="font-semibold text-[var(--text-secondary)] me-2">
                    {copy.workspace.learn.finalAnswerLabel}:
                  </span>
                  <span className="font-semibold text-[var(--text-primary)]">
                    <RichText text={finalAnswerText} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        );
      }

      case "selfCheck": {
        const useMasriHeader = isMasri && Boolean(block.masriTitle);
        const hasAnyMasriItem =
          isMasri &&
          block.items.some((item) =>
            Boolean(
              item.masriQuestion || item.masriAnswer || item.masriExplanation
            )
          );
        const titleText =
          isMasri && block.masriTitle
            ? block.masriTitle
            : (block.title ?? copy.workspace.learn.selfCheckTitle);
        return (
          <div
            key={keyId}
            dir={useMasriHeader || hasAnyMasriItem ? "rtl" : contentDir}
            lang={useMasriHeader || hasAnyMasriItem ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] overflow-hidden learn-block-card ${
              useMasriHeader || hasAnyMasriItem
                ? "text-right tracking-normal"
                : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-4 py-3">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)]">
                <HelpCircle
                  className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                  strokeWidth={1.6}
                />
                <span>
                  <RichText text={titleText} />
                </span>
              </div>
              <span
                dir="ltr"
                className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
              >
                {block.items.length}
              </span>
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              {block.items.map((item, iIdx) => {
                const itemKey = `${keyId}-chk-${iIdx}`;
                const isRevealed = Boolean(revealedChecks[itemKey]);
                const itemMasri =
                  isMasri &&
                  Boolean(
                    item.masriQuestion ||
                      item.masriAnswer ||
                      item.masriExplanation
                  );
                const questionText =
                  isMasri && item.masriQuestion
                    ? item.masriQuestion
                    : item.question;
                const answerText =
                  isMasri && item.masriAnswer ? item.masriAnswer : item.answer;
                const explanationText =
                  isMasri && item.masriExplanation
                    ? item.masriExplanation
                    : item.explanation;

                return (
                  <div
                    key={itemKey}
                    dir={itemMasri ? "rtl" : contentDir}
                    lang={itemMasri ? "ar" : subject.lang}
                    className={`p-4 sm:p-5 ${
                      itemMasri ? "text-right tracking-normal" : "text-start"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        dir="ltr"
                        className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] font-mono text-[11px] font-medium tabular-nums text-[var(--text-secondary)]"
                      >
                        {iIdx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p
                          className={`text-[14.5px] font-medium text-[var(--text-primary)] ${
                            itemMasri ? "leading-[1.82]" : "leading-[1.68]"
                          }`}
                        >
                          <RichText text={questionText} />
                        </p>

                        {item.code && (
                          <CodeSnippetCard
                            code={item.code}
                            subjectId={subject.id}
                            subjectCode={subject.code}
                            language={
                              subject.id === "cse014" ? "csharp" : undefined
                            }
                            filename="Check.cs"
                            compact
                            className="mt-3"
                          />
                        )}

                        <div className="mt-3 no-print">
                          <button
                            type="button"
                            aria-expanded={isRevealed}
                            onClick={() => {
                              sound.tick();
                              setRevealedChecks((prev) => ({
                                ...prev,
                                [itemKey]: !prev[itemKey],
                              }));
                            }}
                            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] hover:border-[var(--border-strong)] bg-[var(--surface-subtle)]/65 px-3 text-[12px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
                          >
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-[var(--text-secondary)] transition-transform duration-200 ${
                                isRevealed ? "rotate-180" : ""
                              }`}
                              strokeWidth={1.6}
                            />
                            <span>
                              {isRevealed
                                ? copy.workspace.learn.hideAnswer
                                : copy.workspace.learn.revealAnswer}
                            </span>
                          </button>
                        </div>

                        <div
                          data-expanded={isRevealed ? "true" : "false"}
                          className="learn-collapsible-body mt-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-3.5 py-3 text-[13.5px] leading-[1.72]"
                        >
                          <div className="font-semibold text-[var(--text-primary)]">
                            <RichText text={answerText} />
                          </div>
                          {explanationText && (
                            <p className="mt-1.5 text-[var(--text-secondary)]">
                              <RichText text={explanationText} />
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      }

      case "bullets": {
        const useMasri =
          isMasri && Boolean(block.masriTitle || block.masriItems?.length);
        const titleText =
          isMasri && block.masriTitle
            ? block.masriTitle
            : (block.title ?? copy.workspace.learn.keyTakeawaysTitle);
        const itemsList =
          isMasri && block.masriItems?.length ? block.masriItems : block.items;
        return (
          <div
            key={keyId}
            dir={useMasri ? "rtl" : contentDir}
            lang={useMasri ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/45 overflow-hidden learn-block-card ${
              useMasri ? "text-right tracking-normal" : ""
            }`}
          >
            <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] px-4 py-3 text-[12.5px] font-semibold text-[var(--text-primary)]">
              <ListChecks
                className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                strokeWidth={1.6}
              />
              <span>
                <RichText text={titleText} />
              </span>
            </div>
            <ul
              className={`divide-y divide-[var(--border-hairline)] px-4 text-[var(--text-primary)] ${
                useMasri
                  ? "text-[14.5px] leading-[1.85]"
                  : "text-[14px] leading-[1.72]"
              }`}
            >
              {itemsList.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 py-3">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-secondary)]"
                  />
                  <span className="min-w-0">
                    <RichText text={item} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      }

      case "compare": {
        const useMasri =
          isMasri &&
          Boolean(
            block.masriTitle ||
              block.masriHeaders?.length ||
              block.masriRows?.length
          );
        const titleText =
          isMasri && block.masriTitle ? block.masriTitle : block.title;
        const headers =
          isMasri && block.masriHeaders?.length
            ? block.masriHeaders
            : block.headers;
        const rows =
          isMasri && block.masriRows?.length ? block.masriRows : block.rows;
        return (
          <div
            key={keyId}
            dir={useMasri ? "rtl" : contentDir}
            lang={useMasri ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] overflow-hidden learn-block-card ${
              useMasri ? "tracking-normal" : ""
            }`}
          >
            {titleText && (
              <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/45 px-4 py-3 text-[12.5px] font-semibold text-[var(--text-primary)]">
                <Table2
                  className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                  strokeWidth={1.6}
                />
                <span>
                  <RichText text={titleText} />
                </span>
              </div>
            )}
            <div className="max-w-full overflow-x-auto">
              <table className="w-full border-collapse text-start text-[13.5px]">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/65">
                    {headers.map((header, hIdx) => (
                      <th
                        key={hIdx}
                        scope="col"
                        className="px-4 py-2.5 text-start text-[12px] font-semibold text-[var(--text-secondary)] whitespace-nowrap"
                      >
                        <RichText text={header} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {rows.map((row, rIdx) => (
                    <tr
                      key={rIdx}
                      className="hover:bg-[var(--surface-subtle)]/35 transition-colors"
                    >
                      {row.map((cell, cIdx) => (
                        <td
                          key={cIdx}
                          className={`px-4 py-3 align-top ${
                            useMasri ? "leading-[1.78]" : "leading-[1.6]"
                          } ${
                            cIdx === 0
                              ? "font-medium text-[var(--text-primary)]"
                              : "text-[var(--text-secondary)]"
                          }`}
                        >
                          <RichText text={cell} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }

      case "code": {
        const useMasriCaption = isMasri && Boolean(block.masriCaption);
        return renderCodeCard({
          keyId,
          language: block.language,
          filename: block.filename,
          code: block.code,
          caption: useMasriCaption ? block.masriCaption : block.caption,
          captionIsMasri: useMasriCaption,
        });
      }

      case "formula": {
        const useMasriTitle = isMasri && Boolean(block.masriTitle);
        const titleText =
          useMasriTitle && block.masriTitle
            ? block.masriTitle
            : (block.title ?? copy.workspace.learn.formulaSymbolsTitle);
        const we = block.workedExample;
        const useMasriWe = Boolean(
          isMasri &&
            we &&
            (we.masriGiven || we.masriSteps?.length || we.masriResult)
        );

        return (
          <div
            key={keyId}
            className="mt-6 rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] overflow-hidden learn-block-card"
          >
            <div
              dir={useMasriTitle ? "rtl" : contentDir}
              lang={useMasriTitle ? "ar" : subject.lang}
              className={`flex items-center gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/45 px-4 py-3 text-[12.5px] font-semibold text-[var(--text-primary)] ${
                useMasriTitle ? "text-right tracking-normal" : ""
              }`}
            >
              <FunctionSquare
                className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                strokeWidth={1.6}
              />
              <span>
                <RichText text={titleText} />
              </span>
            </div>

            {/* Architectural KaTeX Display Well (Strictly LTR so math never mirrors) */}
            <div className="p-4 sm:p-5">
              <div
                dir="ltr"
                lang="en"
                className="max-w-full overflow-x-auto rounded-[12px] recessed-well px-4 py-4 text-center text-[var(--text-primary)]"
                dangerouslySetInnerHTML={{
                  __html: renderKatexHtml(block.latex, true),
                }}
              />

              {/* Optional Masri intuition note right beneath the equation */}
              {isMasri && block.masriNote && (
                <p
                  dir="rtl"
                  lang="ar"
                  className="mt-3.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/45 px-3.5 py-2.5 text-right text-[13.5px] leading-[1.8] tracking-normal text-[var(--text-primary)]"
                >
                  <RichText text={block.masriNote} />
                </p>
              )}

              {/* 2-Column Symbol Legend (Symbols & SI units always LTR; meanings swap to Masri when provided) */}
              {block.symbols.length > 0 && (
                <div className="mt-4">
                  <div
                    dir={uiLang === "ar" ? "rtl" : "ltr"}
                    className="mb-2 text-[11.5px] font-semibold text-[var(--text-tertiary)]"
                  >
                    {copy.workspace.learn.formulaSymbolsTitle}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {block.symbols.map((sym, sIdx) => {
                      const useMasriSym = isMasri && Boolean(sym.masriMeaning);
                      const meaningText =
                        useMasriSym && sym.masriMeaning
                          ? sym.masriMeaning
                          : sym.meaning;
                      return (
                        <div
                          key={sIdx}
                          dir={useMasriSym ? "rtl" : "ltr"}
                          className="flex items-center justify-between gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 px-3 py-2 text-[13px]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              dir="ltr"
                              lang="en"
                              className="shrink-0 rounded-md bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 text-[12.5px] text-[var(--text-primary)]"
                              dangerouslySetInnerHTML={{
                                __html: renderKatexHtml(sym.symbol, false),
                              }}
                            />
                            <span
                              lang={useMasriSym ? "ar" : subject.lang}
                              className={`text-[var(--text-secondary)] ${
                                useMasriSym
                                  ? "leading-[1.55] tracking-normal"
                                  : "truncate"
                              }`}
                            >
                              <RichText text={meaningText} />
                            </span>
                          </div>
                          {sym.unit && (
                            <span
                              dir="ltr"
                              className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
                            >
                              {sym.unit}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Optional Compact Worked Example attached to Formula */}
              {we && (
                <div
                  dir={useMasriWe ? "rtl" : contentDir}
                  lang={useMasriWe ? "ar" : subject.lang}
                  className={`mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 p-3.5 sm:p-4 space-y-2.5 text-[13.5px] ${
                    useMasriWe ? "text-right tracking-normal" : ""
                  }`}
                >
                  <div className="text-[12px] font-semibold text-[var(--text-primary)]">
                    {copy.workspace.learn.workedExampleTitle}
                  </div>
                  <div className="text-[var(--text-secondary)]">
                    <span className="font-semibold text-[var(--text-primary)] me-1.5">
                      {copy.workspace.learn.givenLabel}:
                    </span>
                    <RichText
                      text={
                        isMasri && we.masriGiven ? we.masriGiven : we.given
                      }
                    />
                  </div>
                  <ol className="space-y-1.5 text-[var(--text-secondary)]">
                    {(isMasri && we.masriSteps?.length
                      ? we.masriSteps
                      : we.steps
                    ).map((step, stIdx) => (
                      <li key={stIdx} className="flex items-start gap-2">
                        <span
                          dir="ltr"
                          className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--surface-elevated)] border border-[var(--border-hairline)] font-mono text-[11px] tabular-nums text-[var(--text-secondary)]"
                        >
                          {stIdx + 1}
                        </span>
                        <span
                          className={
                            useMasriWe ? "leading-[1.78]" : "leading-[1.6]"
                          }
                        >
                          <RichText text={step} />
                        </span>
                      </li>
                    ))}
                  </ol>
                  <div className="pt-2 border-t border-[var(--border-hairline)] font-medium text-[var(--text-primary)]">
                    <span className="text-[var(--text-secondary)] me-1.5">
                      {copy.workspace.learn.resultLabel}:
                    </span>
                    <RichText
                      text={
                        isMasri && we.masriResult ? we.masriResult : we.result
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        );
      }

      case "traps": {
        const useMasri =
          isMasri && Boolean(block.masriTitle || block.masriItems?.length);
        const titleText =
          isMasri && block.masriTitle
            ? block.masriTitle
            : (block.title ?? copy.workspace.learn.trapsTitle);
        const itemsList =
          isMasri && block.masriItems?.length ? block.masriItems : block.items;
        return (
          <div
            key={keyId}
            dir={useMasri ? "rtl" : contentDir}
            lang={useMasri ? "ar" : subject.lang}
            className={`mt-6 rounded-[16px] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] p-4 sm:p-5 learn-block-card ${
              useMasri ? "text-right tracking-normal" : ""
            }`}
          >
            <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--status-warning)]">
              <AlertTriangle className="h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span>
                <RichText text={titleText} />
              </span>
            </div>
            <ul
              className={`mt-2.5 space-y-2 text-[var(--text-primary)] ${
                useMasri
                  ? "text-[14.5px] leading-[1.82]"
                  : "text-[14px] leading-[1.68]"
              }`}
            >
              {itemsList.map((trap, tIdx) => (
                <li key={tIdx} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--status-warning)]"
                  />
                  <span className="min-w-0">
                    <RichText text={trap} />
                  </span>
                </li>
              ))}
            </ul>
          </div>
        );
      }
    }
  };

  if (!activeLecture && !showOverview) {
    return (
      <div className="surface-card rounded-2xl p-8 sm:p-10 text-center">
        <div className="mx-auto inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-tertiary)]">
          <BookOpen className="h-5 w-5" strokeWidth={1.6} />
        </div>
        <h3 className="mt-4 text-[16px] font-semibold text-[var(--text-primary)]">
          {copy.workspace.learn.emptyTitle}
        </h3>
        <p className="mt-1.5 text-[14px] text-[var(--text-secondary)]">
          {copy.workspace.learn.emptyBody}
        </p>
      </div>
    );
  }

  const activeIsMastered = activeLecture
    ? isLectureMastered(subject.id, activeLecture.id)
    : false;

  const handleSelectOverviewItem = () => {
    sound.tick();
    onSelectOverview?.();
    setDrawerOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const chapterSidebarContent = (
    <div className="space-y-3">
      <div className="px-2 pt-1 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
            {copy.workspace.learn.chaptersHeading}
          </span>
          <span className="text-[11.5px] text-[var(--text-tertiary)] tabular-nums">
            {copy.workspace.learn.masteredProgress(
              masteredCount,
              lectures.length
            )}
          </span>
        </div>

        {/* Hairline Monochrome Mastery Bar */}
        <div className="h-1 w-full rounded-full recessed-well overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--text-primary)] transition-all duration-300"
            style={{ width: `${masteryPercent}%` }}
          />
        </div>
      </div>

      {/* Pinned Overview & All PDFs item above Lesson 01 */}
      {onSelectOverview && (
        <div className="pb-2.5 border-b border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={handleSelectOverviewItem}
            aria-current={showOverview ? "page" : undefined}
            className={`flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-[12.5px] transition-colors duration-200 cursor-pointer ${
              showOverview
                ? "bg-[var(--surface-subtle)] text-[var(--text-primary)] font-semibold"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/55 font-medium"
            }`}
          >
            <span className="flex items-center gap-2 min-w-0">
              <FolderOpen
                className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]"
                strokeWidth={1.6}
              />
              <span className="truncate">
                {copy.workspace.learn.overviewAndPdfs}
              </span>
            </span>
            {bundle.pdfs.length > 0 && (
              <span
                dir="ltr"
                className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-1.5 py-0.2 font-mono text-[10.5px] tabular-nums text-[var(--text-tertiary)]"
              >
                {bundle.pdfs.length}
              </span>
            )}
          </button>
        </div>
      )}

      <div className="space-y-1.5">
        {lectures.map((lecture) => {
          const isActiveLecture =
            !showOverview && activeLecture?.id === lecture.id;
          const mastered = isLectureMastered(subject.id, lecture.id);

          return (
            <div key={lecture.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => handleSelectLecture(lecture)}
                aria-current={isActiveLecture ? "page" : undefined}
                className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-[12.5px] transition-colors duration-200 cursor-pointer ${
                  isActiveLecture
                    ? "bg-[var(--surface-subtle)] text-[var(--text-primary)] font-semibold"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/55 font-medium"
                }`}
              >
                <span className="flex items-baseline gap-2 min-w-0">
                  <span
                    dir="ltr"
                    className="shrink-0 font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums"
                  >
                    {String(lecture.number).padStart(2, "0")}
                  </span>
                  <span className="line-clamp-2 leading-[1.38]">
                    <bdi dir={contentDir} lang={subject.lang}>
                      {lecture.title}
                    </bdi>
                  </span>
                </span>

                <span className="mt-0.5 flex items-center gap-1.5 shrink-0">
                  {mastered ? (
                    <CheckCircle2
                      className="h-3.5 w-3.5 text-[var(--status-correct)]"
                      strokeWidth={1.8}
                    />
                  ) : (
                    <Circle
                      className="h-3.5 w-3.5 text-[var(--border-strong)]"
                      strokeWidth={1.6}
                    />
                  )}
                </span>
              </button>

              {/* In-chapter section quick-jump links for the active lecture */}
              {isActiveLecture && lecture.sections.length > 1 && (
                <div className="space-y-0.5 ps-5 pt-0.5 pb-1">
                  {lecture.sections.map((section) => {
                    const isFocusedSection = section.id === activeLessonId;
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => handleSelectSection(lecture, section)}
                        className={`flex w-full items-baseline gap-2 rounded-lg px-2 py-1.5 text-start text-[12px] transition-colors cursor-pointer ${
                          isFocusedSection
                            ? "text-[var(--text-primary)] font-medium bg-[var(--surface-subtle)]/65"
                            : "text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/40"
                        }`}
                      >
                        <span
                          dir="ltr"
                          className="shrink-0 font-mono text-[10.5px] tabular-nums"
                        >
                          {section.number}
                        </span>
                        <span className="line-clamp-1">
                          <bdi
                            dir={
                              effectiveLessonMode === "masri" &&
                              section.masriTitle
                                ? "rtl"
                                : contentDir
                            }
                            lang={
                              effectiveLessonMode === "masri" &&
                              section.masriTitle
                                ? "ar"
                                : subject.lang
                            }
                          >
                            {(effectiveLessonMode === "masri" &&
                            section.masriTitle
                              ? section.masriTitle
                              : section.title
                            ).replace(/`/g, "")}
                          </bdi>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-4 min-w-0">
      {/* Mobile Sticky Horizontal Lecture Rail + Mastery Counter (Hidden in Focus Mode & Print) */}
      {!focusMode && (
        <div className="sticky top-[57px] z-20 lg:hidden -mx-4 px-4 py-2.5 bg-[var(--surface-nav)] backdrop-blur-xl border-y border-[var(--border-hairline)] space-y-2 no-print">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                sound.tick();
                setDrawerOpen(true);
              }}
              className="inline-flex h-7.5 items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-2.5 text-[12px] font-medium text-[var(--text-primary)] active:scale-[0.985] cursor-pointer"
            >
              <PanelLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.workspace.learn.mobileMenuButton}</span>
            </button>

            <span className="text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums">
              {copy.workspace.learn.masteredProgress(
                masteredCount,
                lectures.length
              )}
            </span>
          </div>

          <div
            ref={mobileRailRef}
            className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
          >
            {onSelectOverview && (
              <button
                type="button"
                data-lecture-pill="__overview__"
                onClick={handleSelectOverviewItem}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] transition-colors cursor-pointer ${
                  showOverview
                    ? "bg-[var(--btn-primary-bg)] border-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] font-medium"
                    : "bg-[var(--surface-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                <FolderOpen className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
                <span>{copy.workspace.learn.overviewShort}</span>
              </button>
            )}

            {lectures.map((lecture) => {
              const selected = !showOverview && activeLecture?.id === lecture.id;
              const mastered = isLectureMastered(subject.id, lecture.id);
              return (
                <button
                  key={lecture.id}
                  type="button"
                  data-lecture-pill={lecture.id}
                  onClick={() => handleSelectLecture(lecture)}
                  className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12px] transition-colors cursor-pointer ${
                    selected
                      ? "bg-[var(--btn-primary-bg)] border-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] font-medium"
                      : "bg-[var(--surface-elevated)] border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <span dir="ltr" className="font-mono text-[11px] tabular-nums">
                    {String(lecture.number).padStart(2, "0")}
                  </span>
                  <span className="max-w-[120px] truncate">
                    <bdi dir={contentDir} lang={subject.lang}>
                      {lecture.title
                        .replace(/^Lecture\s+\d+\s*[·:\-—]\s*/i, "")
                        .replace(/^Module\s+\d+\s*[·:\-—]\s*/i, "")}
                    </bdi>
                  </span>
                  {mastered && (
                    <Check
                      className={`h-3 w-3 shrink-0 ${
                        selected
                          ? "text-[var(--btn-primary-fg)]"
                          : "text-[var(--status-correct)]"
                      }`}
                      strokeWidth={2}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Slide-Over Outline Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.workspace.learn.chaptersHeading}
          className="fixed inset-0 z-50 flex lg:hidden bg-black/40 dark:bg-black/65 backdrop-blur-xs no-print"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="h-full w-80 max-w-[85vw] bg-[var(--surface-elevated)] border-e border-[var(--border-hairline)] p-4 overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
              <span className="text-[14px] font-semibold text-[var(--text-primary)]">
                {copy.workspace.learn.chaptersHeading}
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={copy.workspace.learn.closeDrawer}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
            {chapterSidebarContent}
          </div>
        </div>
      )}

      {/* Desktop 2-Column Editorial Reader Layout */}
      <div
        className={
          focusMode
            ? "mx-auto max-w-[780px] min-w-0"
            : "grid grid-cols-1 lg:grid-cols-[296px_minmax(0,1fr)] gap-6 items-start min-w-0"
        }
      >
        {!focusMode && (
          <aside className="hidden lg:block sticky top-20 surface-card rounded-[20px] p-3.5 max-h-[calc(100dvh-6.5rem)] overflow-y-auto no-print">
            {chapterSidebarContent}
          </aside>
        )}

        {/* Editorial Textbook Reading Pane OR Pinned Overview & All PDFs */}
        {showOverview || !activeLecture ? (
          <div className="min-w-0">
            <OverviewTab
              bundle={bundle}
              onStartSmartSession={onStartSmartSession}
            />
          </div>
        ) : (
        <SpecularCard
          as="article"
          className="rounded-[22px] p-5 sm:p-8 lg:p-10 min-w-0 learn-print-article"
        >
          {/* Dedicated Monochrome Print Header (Hidden on screen, shown in PDF/Print) */}
          <div
            dir={contentDir}
            lang={subject.lang}
            className="learn-print-only pb-4 mb-6 border-b border-[#D1D5DB]"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[#4B5563]">
              <span>
                Raim · {subject.code} · {subject.title}
              </span>
              <span>
                Lecture {activeLecture.number} · {activeLecture.updatedAt}
              </span>
            </div>
          </div>

          {/* Top Chrome Row: Lecture Metadata + Study Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border-hairline)] text-[12px] text-[var(--text-tertiary)] no-print">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span
                dir="ltr"
                className="font-mono font-medium text-[var(--text-primary)] tabular-nums"
              >
                {subject.code}
              </span>
              <span aria-hidden="true">/</span>
              <span dir="ltr" className="font-mono tabular-nums">
                {String(activeLecture.number).padStart(2, "0")} /{" "}
                {String(lectures.length).padStart(2, "0")}
              </span>
              {activeLecture.estimatedMinutes && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 tabular-nums text-[var(--text-secondary)]">
                    <Clock className="h-3.5 w-3.5" strokeWidth={1.6} />
                    <span>
                      {copy.workspace.learn.minutesRead(
                        activeLecture.estimatedMinutes
                      )}
                    </span>
                  </span>
                </>
              )}
              {activeIsMastered && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--status-correct-bg)] border border-[var(--status-correct-border)] px-2 py-0.5 text-[11px] font-medium text-[var(--status-correct)]">
                  <Check className="h-3 w-3" strokeWidth={2} />
                  <span>{copy.workspace.learn.masteredLabel}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {/* Progressive EN | مصري Lesson Toggle (ONLY shown when lesson has Masri content) */}
              {hasMasriContent && (
                <div
                  role="group"
                  aria-label={copy.workspace.learn.lessonModeAria}
                  dir="ltr"
                  className="inline-flex h-7.5 items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={effectiveLessonMode === "en"}
                    onClick={() => {
                      sound.tick();
                      setLessonMode("en");
                    }}
                    className={`inline-flex h-6 items-center rounded-[6px] px-2 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                      effectiveLessonMode === "en"
                        ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {copy.workspace.learn.lessonModeEn}
                  </button>
                  <button
                    type="button"
                    aria-pressed={effectiveLessonMode === "masri"}
                    onClick={() => {
                      sound.tick();
                      setLessonMode("masri");
                    }}
                    className={`inline-flex h-6 items-center rounded-[6px] px-2 text-[11.5px] font-medium tracking-normal transition-colors cursor-pointer ${
                      effectiveLessonMode === "masri"
                        ? "bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {copy.workspace.learn.lessonModeMasri}
                  </button>
                </div>
              )}

              {/* Collapsible Formula & SI-Unit Drawer Trigger (PHY211 & MAT114 only) */}
              {showFormulaTool && (
                <button
                  type="button"
                  onClick={() => {
                    sound.bloom(true);
                    setFormulaDrawerOpen(true);
                  }}
                  className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <FunctionSquare className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>{copy.workspace.learn.formulasBtn}</span>
                </button>
              )}

              {hasInteractiveSolutions && (
                <button
                  type="button"
                  onClick={handleToggleAllSolutions}
                  className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <ChevronsUpDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                  <span>
                    {allSolutionsExpanded
                      ? copy.workspace.learn.collapseAllSolutions
                      : copy.workspace.learn.expandAllSolutions}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyLessonLink}
                className={`inline-flex h-7.5 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors active:scale-[0.985] cursor-pointer ${
                  copiedLessonLink
                    ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {copiedLessonLink ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
                ) : (
                  <Link2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>
                  {copiedLessonLink
                    ? copy.workspace.learn.linkCopied
                    : copy.workspace.learn.copyLink}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSaveLecturePdf}
                disabled={exportingPdf}
                className="inline-flex h-7.5 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] disabled:opacity-60 disabled:cursor-wait px-2.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
              >
                {exportingPdf ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={1.6} />
                ) : (
                  <FileDown className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>
                  {exportingPdf
                    ? copy.workspace.learn.generatingLecturePdf
                    : copy.workspace.learn.saveLecturePdf}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  toggleFocusMode();
                }}
                aria-pressed={focusMode}
                title={`${focusMode ? copy.focus.exit : copy.focus.enter} (Z)`}
                className={`inline-flex h-7.5 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer ${
                  focusMode
                    ? "border-[var(--border-strong)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {focusMode ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span className="hidden sm:inline">
                  {focusMode ? copy.focus.exit : copy.focus.enter}
                </span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openReportModal(`${subject.code} · ${activeLecture.title}`)
                }
                aria-label={copy.workspace.learn.reportMistake}
                title={copy.workspace.learn.reportMistake}
                className="inline-flex h-7.5 items-center gap-1 rounded-lg px-2 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          {/* Unified Lecture Body (Keeps identical section #id anchors & collapsibleKeys in both EN and مصري) */}
          <div
            dir={contentDir}
            lang={subject.lang}
            className="mt-6 max-w-[70ch] text-start min-w-0"
          >
            {/* Chapter Title & Abstract */}
            {effectiveLessonMode === "masri" ? (
              <header
                dir="rtl"
                lang="ar"
                className="pb-6 border-b border-[var(--border-hairline)] text-right tracking-normal"
              >
                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-tertiary)]">
                  <span
                    dir="ltr"
                    className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono font-medium tabular-nums text-[var(--text-secondary)]"
                  >
                    {String(activeLecture.number).padStart(2, "0")}
                  </span>
                  <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                    مصري · مصطلحات الامتحان بالإنجليزية
                  </span>
                </div>

                <h2 className="mt-3 text-[23px] sm:text-[28px] font-semibold leading-[1.35] text-[var(--text-primary)]">
                  <RichText
                    text={activeLecture.masriTitle ?? activeLecture.title}
                  />
                </h2>

                {(activeLecture.masriSummary || activeLecture.summary) && (
                  <p className="mt-2.5 text-[15px] leading-[1.85] text-[var(--text-secondary)]">
                    <RichText
                      text={activeLecture.masriSummary ?? activeLecture.summary}
                    />
                  </p>
                )}
              </header>
            ) : (
              <header className="pb-6 border-b border-[var(--border-hairline)]">
                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--text-tertiary)]">
                  <span
                    dir="ltr"
                    className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2 py-0.5 font-mono font-medium tabular-nums text-[var(--text-secondary)]"
                  >
                    {String(activeLecture.number).padStart(2, "0")}
                  </span>
                  <span>
                    {copy.workspace.learn.updatedLabel}{" "}
                    <span dir="ltr" className="font-mono tabular-nums">
                      {activeLecture.updatedAt}
                    </span>
                  </span>
                </div>

                <h2
                  className={`mt-3 text-[24px] sm:text-[30px] font-semibold leading-[1.2] text-[var(--text-primary)] ${
                    isNativeAr ? "tracking-normal" : "tracking-[-0.025em]"
                  }`}
                >
                  <RichText text={activeLecture.title} />
                </h2>

                {activeLecture.summary && (
                  <p className="mt-2.5 text-[15px] leading-[1.72] text-[var(--text-secondary)]">
                    <RichText text={activeLecture.summary} />
                  </p>
                )}
              </header>
            )}

            {/* Lecture-Level Masri Exam Traps (always when present) + Legacy masriBody (ONLY if no per-section/per-block Masri yet) */}
            {effectiveLessonMode === "masri" &&
              ((activeLecture.examTraps &&
                activeLecture.examTraps.length > 0) ||
                (!hasPerSectionOrBlockMasri &&
                  activeLecture.masriBody &&
                  activeLecture.masriBody.length > 0)) && (
                <div className="pt-6 pb-6 border-b border-[var(--border-hairline)] space-y-5">
                  {activeLecture.examTraps &&
                    activeLecture.examTraps.length > 0 && (
                      <section
                        dir="rtl"
                        lang="ar"
                        className="rounded-[16px] border border-[var(--border-strong)] bg-[var(--surface-subtle)]/55 p-4 sm:p-5 text-right tracking-normal"
                      >
                        <div className="flex items-center gap-2 text-[12.5px] font-semibold text-[var(--text-primary)]">
                          <AlertTriangle
                            className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                            strokeWidth={1.6}
                          />
                          <span>{copy.workspace.learn.examTrapsHeading}</span>
                        </div>
                        <ul className="mt-3 space-y-2.5 text-[14px] leading-[1.82] text-[var(--text-secondary)]">
                          {activeLecture.examTraps.map((trap, idx) => (
                            <li key={idx} className="flex items-start gap-2.5">
                              <span
                                aria-hidden="true"
                                className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-primary)]"
                              />
                              <span className="min-w-0">
                                <RichText text={trap} />
                              </span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}

                  {!hasPerSectionOrBlockMasri &&
                    activeLecture.masriBody &&
                    activeLecture.masriBody.length > 0 && (
                      <div
                        dir="rtl"
                        lang="ar"
                        className="space-y-4 text-right text-[15.5px] leading-[1.92] tracking-normal text-[var(--text-primary)]/92"
                      >
                        {activeLecture.masriBody.map((para, pIdx) => (
                          <p key={`masri-p-${pIdx}`}>
                            <RichText text={para} />
                          </p>
                        ))}
                      </div>
                    )}
                </div>
              )}

            {/* All Sections of the Active Lecture (Preserves #sec-<id> anchors & shared disclosure keys) */}
            <div className="divide-y divide-[var(--border-hairline)]">
              {activeLecture.sections.map((section) => {
                const isMasriSec = effectiveLessonMode === "masri";
                const useMasriHeading = Boolean(
                  isMasriSec && section.masriTitle
                );
                const useMasriGuiding = Boolean(
                  isMasriSec && section.masriGuidingQuestion
                );
                const useMasriContent = Boolean(
                  isMasriSec && section.masriContent
                );
                const useLegacyMasriBody = Boolean(
                  isMasriSec &&
                    !section.masriContent &&
                    section.masriBody &&
                    section.masriBody.length > 0
                );
                const useMasriExamNote = Boolean(
                  isMasriSec && section.masriExamNote
                );
                const useMasriRemember = Boolean(
                  isMasriSec && section.masriRememberBox
                );
                const useMasriQuickSummary = Boolean(
                  isMasriSec &&
                    section.masriQuickSummary &&
                    section.masriQuickSummary.length > 0
                );
                const examNoteText = useMasriExamNote
                  ? section.masriExamNote
                  : section.examNote;
                const rememberText = useMasriRemember
                  ? section.masriRememberBox
                  : section.rememberBox;
                const quickSummaryItems = useMasriQuickSummary
                  ? section.masriQuickSummary
                  : section.quickSummary;

                return (
                <section
                  key={section.id}
                  id={`sec-${section.id}`}
                  className="py-7 first:pt-7 last:pb-2 scroll-mt-28 min-w-0"
                >
                  <div
                    dir={useMasriHeading ? "rtl" : contentDir}
                    lang={useMasriHeading ? "ar" : subject.lang}
                    className={`flex flex-wrap items-center gap-2 ${
                      useMasriHeading ? "text-right" : ""
                    }`}
                  >
                    <span
                      dir="ltr"
                      className="inline-flex items-center rounded-md bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-2 py-0.5 font-mono text-[11.5px] font-medium tabular-nums text-[var(--text-secondary)]"
                    >
                      {section.number}
                    </span>
                    {section.isExamFocused && (
                      <span
                        className={`inline-flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[10.5px] font-semibold text-[var(--text-primary)] ${
                          uiLang === "ar" ? "tracking-normal" : "font-mono"
                        }`}
                      >
                        {copy.workspace.learn.examPill}
                      </span>
                    )}
                  </div>

                  <h3
                    dir={useMasriHeading ? "rtl" : contentDir}
                    lang={useMasriHeading ? "ar" : subject.lang}
                    className={`mt-2.5 text-[20px] sm:text-[22px] font-semibold text-[var(--text-primary)] ${
                      useMasriHeading
                        ? "text-right tracking-normal leading-[1.4]"
                        : isNativeAr
                          ? "leading-[1.28] tracking-normal"
                          : "leading-[1.28] tracking-[-0.02em]"
                    }`}
                  >
                    <RichText
                      text={
                        useMasriHeading && section.masriTitle
                          ? section.masriTitle
                          : section.title
                      }
                    />
                  </h3>

                  {/* Editorial Guiding Question (1:1 Masri swap when present) */}
                  {(useMasriGuiding ||
                    (!useLegacyMasriBody && section.guidingQuestion)) && (
                    <p
                      dir={useMasriGuiding ? "rtl" : contentDir}
                      lang={useMasriGuiding ? "ar" : subject.lang}
                      className={`mt-3 border-s-2 border-[var(--border-strong)] ps-3.5 text-[14.5px] font-medium text-[var(--text-secondary)] ${
                        useMasriGuiding
                          ? "text-right leading-[1.8] tracking-normal"
                          : "leading-[1.65]"
                      }`}
                    >
                      <RichText
                        text={
                          useMasriGuiding && section.masriGuidingQuestion
                            ? section.masriGuidingQuestion
                            : section.guidingQuestion
                        }
                      />
                    </p>
                  )}

                  {/* Section Prose (1:1 masriContent -> legacy masriBody -> English content) */}
                  {useMasriContent && section.masriContent ? (
                    <p
                      dir="rtl"
                      lang="ar"
                      className="mt-4 text-right text-[15.5px] leading-[1.9] tracking-normal text-[var(--text-primary)]/92"
                    >
                      <RichText text={section.masriContent} />
                    </p>
                  ) : useLegacyMasriBody ? (
                    <div
                      dir="rtl"
                      lang="ar"
                      className="mt-4 space-y-3.5 text-right text-[15.5px] leading-[1.9] tracking-normal text-[var(--text-primary)]/92"
                    >
                      {section.masriBody?.map((para, pIdx) => (
                        <p key={pIdx}>
                          <RichText text={para} />
                        </p>
                      ))}
                    </div>
                  ) : (
                    section.content && (
                      <p className="mt-4 text-[15px] leading-[1.78] text-[var(--text-primary)]/90">
                        <RichText text={section.content} />
                      </p>
                    )
                  )}

                  {/* Legacy Single Code Block */}
                  {section.codeSnippet &&
                    renderCodeCard({
                      keyId: section.id,
                      language: section.codeSnippet.language,
                      filename: section.codeSnippet.filename,
                      code: section.codeSnippet.code,
                      caption:
                        isMasriSec && section.codeSnippet.masriCaption
                          ? section.codeSnippet.masriCaption
                          : section.codeSnippet.caption,
                      captionIsMasri: Boolean(
                        isMasriSec && section.codeSnippet.masriCaption
                      ),
                    })}

                  {/* Modular Learn Blocks (1:1 Masri swap + shared disclosure keys) */}
                  {section.blocks &&
                    section.blocks.length > 0 &&
                    section.blocks.map((block, bIdx) =>
                      renderModularBlock(block, bIdx, section.id)
                    )}

                  {/* Optional Callout Boxes (examNote, rememberBox, quickSummary) */}
                  {(examNoteText ||
                    rememberText ||
                    (quickSummaryItems && quickSummaryItems.length > 0)) && (
                    <div className="mt-6 space-y-3.5">
                      {examNoteText && (
                        <div
                          dir={useMasriExamNote ? "rtl" : contentDir}
                          lang={useMasriExamNote ? "ar" : subject.lang}
                          className={`rounded-[14px] bg-[var(--surface-subtle)]/60 border border-[var(--border-strong)] p-4 sm:p-5 learn-block-card ${
                            useMasriExamNote ? "text-right tracking-normal" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-primary)]">
                            <Info
                              className="h-4 w-4 shrink-0 text-[var(--text-secondary)]"
                              strokeWidth={1.6}
                            />
                            <span>{copy.workspace.learn.examNoteTitle}</span>
                          </div>
                          <p
                            className={`mt-1.5 text-[14px] text-[var(--text-secondary)] ${
                              useMasriExamNote
                                ? "leading-[1.82]"
                                : "leading-[1.7]"
                            }`}
                          >
                            <RichText text={examNoteText} />
                          </p>
                        </div>
                      )}

                      {rememberText && (
                        <div
                          dir={useMasriRemember ? "rtl" : contentDir}
                          lang={useMasriRemember ? "ar" : subject.lang}
                          className={`rounded-[14px] bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-4 sm:p-5 learn-block-card ${
                            useMasriRemember ? "text-right tracking-normal" : ""
                          }`}
                        >
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--status-warning)]">
                            <AlertTriangle
                              className="h-4 w-4 shrink-0"
                              strokeWidth={1.6}
                            />
                            <span>{copy.workspace.learn.rememberTitle}</span>
                          </div>
                          <p
                            className={`mt-1.5 text-[14px] text-[var(--text-primary)] ${
                              useMasriRemember
                                ? "leading-[1.82]"
                                : "leading-[1.7]"
                            }`}
                          >
                            <RichText text={rememberText} />
                          </p>
                        </div>
                      )}

                      {quickSummaryItems && quickSummaryItems.length > 0 && (
                        <div
                          dir={useMasriQuickSummary ? "rtl" : contentDir}
                          lang={useMasriQuickSummary ? "ar" : subject.lang}
                          className={`rounded-[14px] bg-[var(--surface-subtle)]/50 border border-[var(--border-hairline)] p-4 sm:p-5 learn-block-card ${
                            useMasriQuickSummary
                              ? "text-right tracking-normal"
                              : ""
                          }`}
                        >
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-secondary)]">
                            <ListChecks
                              className="h-4 w-4 shrink-0"
                              strokeWidth={1.6}
                            />
                            <span>
                              {copy.workspace.learn.quickSummaryTitle}
                            </span>
                          </div>
                          <ul
                            className={`mt-2.5 space-y-2 text-[14px] text-[var(--text-primary)] ${
                              useMasriQuickSummary
                                ? "leading-[1.82]"
                                : "leading-[1.68]"
                            }`}
                          >
                            {quickSummaryItems.map((point, idx) => (
                              <li
                                key={idx}
                                className="flex items-start gap-2.5"
                              >
                                <span
                                  aria-hidden="true"
                                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-tertiary)]"
                                />
                                <span className="min-w-0">
                                  <RichText text={point} />
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </section>
                );
              })}
            </div>
          </div>

          {/* Lecture Footer Flow: Practice This Unit Card + Mark as Mastered + Prev/Next */}
          <div className="mt-8 pt-6 border-t border-[var(--border-hairline)] space-y-4 no-print">
            {/* Closing-Loop Practice Card */}
            <div className="rounded-[16px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/55 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
              <div className="min-w-0 text-start">
                <p className="text-[14px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.015em] rtl:tracking-normal">
                  {copy.workspace.learn.practiceUnitHeading}
                </p>
                <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)] tabular-nums">
                  {lectureQuestionCount > 0
                    ? copy.workspace.learn.practiceUnitMatched(
                        lectureQuestionCount
                      )
                    : copy.workspace.learn.practiceUnitFallback}
                </p>
              </div>

              <button
                type="button"
                onClick={handlePracticeUnit}
                className={`inline-flex h-10 shrink-0 self-start sm:self-center items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer tabular-nums ${
                  uiLang === "ar" ? "tracking-normal" : ""
                }`}
              >
                <span>
                  {copy.workspace.learn.practiceThisUnit}
                  {lectureQuestionCount > 0 ? ` (${lectureQuestionCount})` : ""}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 shrink-0 rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleToggleMastered(activeLecture.id)}
                aria-pressed={activeIsMastered}
                className={`inline-flex h-10 items-center gap-2 rounded-full border px-4.5 text-[13px] font-medium transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer ${
                  activeIsMastered
                    ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--status-correct)]"
                    : "bg-[var(--surface-subtle)] border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--surface-hover)]"
                }`}
              >
                {activeIsMastered ? (
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.8} />
                ) : (
                  <Circle className="h-4 w-4" strokeWidth={1.6} />
                )}
                <span>
                  {activeIsMastered
                    ? copy.workspace.learn.masteredLabel
                    : copy.workspace.learn.markAsMastered}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!prevLecture}
                  onClick={() =>
                    prevLecture && handleSelectLecture(prevLecture)
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <ArrowLeft
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    strokeWidth={1.6}
                  />
                  <span>{copy.workspace.learn.previousLesson}</span>
                </button>

                <button
                  type="button"
                  disabled={!nextLecture}
                  onClick={() =>
                    nextLecture && handleSelectLecture(nextLecture)
                  }
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-3.5 text-[12.5px] font-medium text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.985] cursor-pointer"
                >
                  <span>{copy.workspace.learn.nextLesson}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 rtl:rotate-180"
                    strokeWidth={1.6}
                  />
                </button>
              </div>
            </div>
          </div>
        </SpecularCard>
        )}
      </div>

      {/* Collapsible Formula & SI-Unit Drawer (PHY211 & MAT114 only) */}
      {showFormulaTool && (
        <FormulaDrawer
          subjectId={subject.id}
          open={formulaDrawerOpen}
          onClose={() => setFormulaDrawerOpen(false)}
        />
      )}
    </div>
  );
}
