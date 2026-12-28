"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Circle,
  Copy,
  Flag,
  Info,
  ListChecks,
  Maximize2,
  Minimize2,
  PanelLeft,
  Terminal,
  X,
} from "lucide-react";
import type {
  Lecture,
  LessonSection,
  SubjectContentBundle,
} from "@/types/curriculum";
import { setCompilerPrefill } from "@/lib/compiler";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { HighlightedCode } from "@/components/ui/CodeEditor";
import { RichText } from "@/components/workspace/RichText";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";

interface LearnTabProps {
  bundle: SubjectContentBundle;
  activeLessonId: string | null;
  onSelectLesson: (lessonId: string) => void;
}

interface FlatLesson {
  chapter: Lecture;
  lesson: LessonSection;
}

export function LearnTab({
  bundle,
  activeLessonId,
  onSelectLesson,
}: LearnTabProps) {
  const router = useRouter();
  const { subject, lectures } = bundle;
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
    isLessonRead,
    toggleLessonRead,
    getReadLessonCount,
    openReportModal,
    showToast,
  } = useRaim();

  const [collapsedChapters, setCollapsedChapters] = useState<
    Record<string, boolean>
  >({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const flatLessons = useMemo<FlatLesson[]>(
    () =>
      lectures.flatMap((chapter) =>
        chapter.sections.map((lesson) => ({ chapter, lesson }))
      ),
    [lectures]
  );

  const currentIndex = useMemo(() => {
    if (!flatLessons.length) return -1;
    if (!activeLessonId) return 0;
    const found = flatLessons.findIndex(
      (item) => item.lesson.id === activeLessonId
    );
    return found >= 0 ? found : 0;
  }, [flatLessons, activeLessonId]);

  const currentEntry = currentIndex >= 0 ? flatLessons[currentIndex] : null;
  const prevEntry = currentIndex > 0 ? flatLessons[currentIndex - 1] : null;
  const nextEntry =
    currentIndex >= 0 && currentIndex < flatLessons.length - 1
      ? flatLessons[currentIndex + 1]
      : null;

  const allLessonIds = useMemo(
    () => flatLessons.map((item) => item.lesson.id),
    [flatLessons]
  );
  const readCount = getReadLessonCount(subject.id, allLessonIds);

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
        drawerOpen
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
    focusMode,
    setFocusMode,
    toggleFocusMode,
  ]);

  const isNativeAr = subject.lang === "ar";
  const contentDir = isNativeAr ? "rtl" : "ltr";

  const toggleChapter = (chapterId: string) => {
    setCollapsedChapters((prev) => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const handleCopyCode = async (code: string, lessonId: string) => {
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
    setCopiedId(lessonId);
    showToast(copy.workspace.learn.copiedCode);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === lessonId ? null : prev));
    }, 1800);
  };

  const handleToggleRead = (lessonId: string) => {
    const nowRead = toggleLessonRead(subject.id, lessonId);
    showToast(
      nowRead
        ? copy.workspace.learn.markedToast
        : copy.workspace.learn.unmarkedToast
    );
  };

  if (!currentEntry) {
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

  const { chapter: activeChapter, lesson: activeLesson } = currentEntry;
  const activeIsRead = isLessonRead(subject.id, activeLesson.id);

  const chapterSidebarContent = (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-2 pt-1">
        <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
          {copy.workspace.learn.chaptersHeading}
        </span>
        <span className="text-[11.5px] text-[var(--text-tertiary)] tabular-nums">
          {copy.workspace.learn.readProgress(readCount, flatLessons.length)}
        </span>
      </div>

      <div className="space-y-2">
        {lectures.map((chapter) => {
          const isCollapsed = !!collapsedChapters[chapter.id];
          return (
            <div key={chapter.id} className="space-y-1">
              <button
                type="button"
                onClick={() => toggleChapter(chapter.id)}
                aria-expanded={!isCollapsed}
                className="flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-[12.5px] font-semibold text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 cursor-pointer"
              >
                <span className="flex items-baseline gap-2 min-w-0">
                  <span
                    dir="ltr"
                    className="shrink-0 font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums"
                  >
                    {String(chapter.number).padStart(2, "0")}
                  </span>
                  <span className="line-clamp-2 leading-[1.35]">
                    <bdi dir={contentDir} lang={subject.lang}>
                      {chapter.title}
                    </bdi>
                  </span>
                </span>
                <ChevronDown
                  className={`mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)] transition-transform duration-200 ${
                    isCollapsed ? "-rotate-90 rtl:rotate-90" : ""
                  }`}
                  strokeWidth={1.6}
                />
              </button>

              {!isCollapsed && (
                <div className="space-y-0.5 ps-2">
                  {chapter.sections.map((section) => {
                    const selected = section.id === activeLesson.id;
                    const read = isLessonRead(subject.id, section.id);
                    return (
                      <button
                        key={section.id}
                        type="button"
                        onClick={() => {
                          onSelectLesson(section.id);
                          setDrawerOpen(false);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-xl px-2.5 py-2 text-start text-[13px] transition-colors duration-200 active:scale-[0.99] cursor-pointer ${
                          selected
                            ? "bg-[var(--surface-subtle)] text-[var(--text-primary)] font-medium"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]/55"
                        }`}
                      >
                        <span className="flex items-baseline gap-2 min-w-0">
                          <span
                            dir="ltr"
                            className="shrink-0 font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]"
                          >
                            {section.number}
                          </span>
                          <span className="line-clamp-2 leading-[1.4]">
                            <bdi dir={contentDir} lang={subject.lang}>
                              {section.title.replace(/`/g, "")}
                            </bdi>
                          </span>
                        </span>

                        <span className="mt-0.5 flex items-center gap-1.5 shrink-0">
                          {section.isExamFocused && (
                            <span
                              className={`rounded-full bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)] ${
                                uiLang === "ar"
                                  ? "tracking-normal"
                                  : "font-mono"
                              }`}
                            >
                              {copy.workspace.learn.examPill}
                            </span>
                          )}
                          {read ? (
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
    <div className="space-y-4">
      {/* Mobile Chapters Trigger Bar (Hidden in Studio Focus Mode) */}
      {!focusMode && (
        <div className="flex items-center justify-between gap-3 rounded-2xl surface-card px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface-subtle)] px-3 py-1.5 text-[13px] font-medium text-[var(--text-primary)] active:scale-[0.985] cursor-pointer"
          >
            <PanelLeft className="h-4 w-4" strokeWidth={1.6} />
            <span>{copy.workspace.learn.mobileMenuButton}</span>
          </button>

          <span className="text-[12px] text-[var(--text-secondary)] tabular-nums truncate">
            {copy.workspace.learn.readProgress(readCount, flatLessons.length)}
          </span>
        </div>
      )}

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={copy.workspace.learn.chaptersHeading}
          className="fixed inset-0 z-50 flex lg:hidden bg-black/40 dark:bg-black/65 backdrop-blur-xs"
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

      {/* Desktop 2-Column Reader Layout (Centered Single Stage in Focus Mode) */}
      <div
        className={
          focusMode
            ? "mx-auto max-w-[780px]"
            : "grid grid-cols-1 lg:grid-cols-[304px_1fr] gap-6 items-start"
        }
      >
        {!focusMode && (
          <aside className="hidden lg:block sticky top-20 surface-card rounded-[20px] p-3.5 max-h-[calc(100dvh-6.5rem)] overflow-y-auto">
            {chapterSidebarContent}
          </aside>
        )}

        {/* Documentation-Grade Reading Pane */}
        <SpecularCard as="article" className="rounded-[22px] p-6 sm:p-8">
          {/* Top Chrome Row: Breadcrumb, Updated Date, Report Link */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[var(--border-hairline)] text-[12px] text-[var(--text-tertiary)]">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0">
              <span dir="ltr" className="font-mono font-medium tabular-nums">
                {subject.code}
              </span>
              <span aria-hidden="true">/</span>
              <span
                dir={contentDir}
                lang={subject.lang}
                className="truncate max-w-[220px] sm:max-w-[280px] text-[var(--text-secondary)]"
              >
                {activeChapter.title}
              </span>
              <span aria-hidden="true">/</span>
              <span
                dir="ltr"
                className="font-mono font-medium text-[var(--text-primary)] tabular-nums"
              >
                {activeLesson.number}
              </span>
            </div>

            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <span>
                {copy.workspace.learn.updatedLabel}{" "}
                <span dir="ltr" className="font-mono tabular-nums">
                  {activeLesson.updatedAt ?? activeChapter.updatedAt}
                </span>
              </span>

              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  toggleFocusMode();
                }}
                aria-pressed={focusMode}
                title={`${focusMode ? copy.focus.exit : copy.focus.enter} (Z)`}
                className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[11.5px] font-medium transition-colors duration-200 active:scale-[0.985] cursor-pointer no-print ${
                  focusMode
                    ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {focusMode ? (
                  <Minimize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                ) : (
                  <Maximize2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                )}
                <span>{focusMode ? copy.focus.exit : copy.focus.enter}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  openReportModal(`${subject.code} · ${activeLesson.number}`)
                }
                className="inline-flex items-center gap-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Flag className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.workspace.learn.reportMistake}</span>
              </button>
            </div>
          </div>

          {/* Native-Direction Lesson Body (max-w-[68ch]) */}
          <div
            dir={contentDir}
            lang={subject.lang}
            className="mt-6 max-w-[68ch] text-start"
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                dir="ltr"
                className="inline-flex items-center rounded-lg bg-[var(--surface-subtle)] px-2 py-0.5 font-mono text-[12px] font-medium tabular-nums text-[var(--text-secondary)]"
              >
                {activeLesson.number}
              </span>
              {activeLesson.isExamFocused && (
                <span
                  className={`inline-flex items-center rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--accent)] ${
                    uiLang === "ar" ? "tracking-normal" : "font-mono"
                  }`}
                >
                  {copy.workspace.learn.examPill}
                </span>
              )}
            </div>

            <h2
              className={`mt-3 text-[24px] sm:text-[28px] font-semibold leading-[1.2] text-[var(--text-primary)] ${
                isNativeAr ? "tracking-normal" : "tracking-[-0.025em]"
              }`}
            >
              <RichText text={activeLesson.title} />
            </h2>

            {/* Apple-blue Guiding Question */}
            <p className="mt-3 text-[15.5px] font-medium leading-[1.6] text-[var(--accent)]">
              <RichText text={activeLesson.guidingQuestion} />
            </p>

            {/* Main Prose */}
            <p className="mt-5 text-[15px] leading-[1.75] text-[var(--text-secondary)]">
              <RichText text={activeLesson.content} />
            </p>

            {/* Optional Styled Code Block (Always LTR) */}
            {activeLesson.codeSnippet && (
              <div
                dir="ltr"
                lang="en"
                className="mt-6 overflow-hidden rounded-[14px] recessed-well text-left"
              >
                <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 px-4 py-2.5">
                  <span className="font-mono text-[11.5px] font-medium text-[var(--text-secondary)]">
                    {activeLesson.codeSnippet.filename ??
                      activeLesson.codeSnippet.language}
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyCode(
                          activeLesson.codeSnippet!.code,
                          activeLesson.id
                        )
                      }
                      className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-2.5 text-[11.5px] font-medium text-[var(--text-primary)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
                    >
                      {copiedId === activeLesson.id ? (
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

                    <button
                      type="button"
                      onClick={() => {
                        setCompilerPrefill(activeLesson.codeSnippet!.code, "cpp");
                        router.push("/compiler");
                      }}
                      className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-2.5 text-[11.5px] font-medium text-[var(--btn-primary-fg)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
                    >
                      <Terminal className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>{copy.workspace.learn.tryInCompiler}</span>
                    </button>
                  </div>
                </div>

                <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-[1.65] text-[var(--text-primary)]">
                  <HighlightedCode code={activeLesson.codeSnippet.code} />
                </pre>

                {activeLesson.codeSnippet.caption && (
                  <div className="border-t border-[var(--border-hairline)] px-4 py-2 font-mono text-[11.5px] text-[var(--text-tertiary)]">
                    {activeLesson.codeSnippet.caption}
                  </div>
                )}
              </div>
            )}

            {/* Subtle Tinted Callout Boxes */}
            <div className="mt-6 space-y-3.5">
              {activeLesson.examNote && (
                <div className="rounded-xl bg-[var(--accent-soft)] border border-[var(--accent-border)] p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--accent)]">
                    <Info className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                    <span>{copy.workspace.learn.examNoteTitle}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-[1.7] text-[var(--text-primary)]">
                    <RichText text={activeLesson.examNote} />
                  </p>
                </div>
              )}

              {activeLesson.rememberBox && (
                <div className="rounded-xl bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] p-4 sm:p-5">
                  <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--status-warning)]">
                    <AlertTriangle
                      className="h-4 w-4 shrink-0"
                      strokeWidth={1.6}
                    />
                    <span>{copy.workspace.learn.rememberTitle}</span>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-[1.7] text-[var(--text-primary)]">
                    <RichText text={activeLesson.rememberBox} />
                  </p>
                </div>
              )}

              {activeLesson.quickSummary &&
                activeLesson.quickSummary.length > 0 && (
                  <div className="rounded-xl bg-[var(--surface-subtle)] p-4 sm:p-5">
                    <div className="flex items-center gap-2 text-[12px] font-semibold text-[var(--text-secondary)]">
                      <ListChecks
                        className="h-4 w-4 shrink-0"
                        strokeWidth={1.6}
                      />
                      <span>{copy.workspace.learn.quickSummaryTitle}</span>
                    </div>
                    <ul className="mt-2.5 space-y-2 text-[14px] leading-[1.65] text-[var(--text-primary)]">
                      {activeLesson.quickSummary.map((point, idx) => (
                        <li key={idx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--text-tertiary)]"
                          />
                          <span>
                            <RichText text={point} />
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
            </div>
          </div>

          {/* Bottom Controls: Mark as Read + Previous / Next Pill Buttons */}
          <div className="mt-8 pt-5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => handleToggleRead(activeLesson.id)}
              className={`inline-flex h-9 items-center gap-2 rounded-full border px-4 text-[12.5px] font-medium transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer ${
                activeIsRead
                  ? "bg-[var(--status-correct-bg)] border-[var(--status-correct-border)] text-[var(--status-correct)]"
                  : "bg-[var(--surface-subtle)] border-[var(--border-strong)] text-[var(--text-primary)]"
              }`}
            >
              {activeIsRead ? (
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Circle className="h-4 w-4" strokeWidth={1.6} />
              )}
              <span>
                {activeIsRead
                  ? copy.workspace.learn.markedAsRead
                  : copy.workspace.learn.markAsRead}
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!prevEntry}
                onClick={() =>
                  prevEntry && onSelectLesson(prevEntry.lesson.id)
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--surface-elevated)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)] px-4 text-[12.5px] font-medium text-[var(--text-primary)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.985] cursor-pointer"
              >
                <ArrowLeft
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={1.6}
                />
                <span>{copy.workspace.learn.previousLesson}</span>
              </button>

              <button
                type="button"
                disabled={!nextEntry}
                onClick={() =>
                  nextEntry && onSelectLesson(nextEntry.lesson.id)
                }
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 text-[12.5px] font-medium text-[var(--btn-primary-fg)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors active:scale-[0.985] cursor-pointer"
              >
                <span>{copy.workspace.learn.nextLesson}</span>
                <ArrowRight
                  className="h-3.5 w-3.5 rtl:rotate-180"
                  strokeWidth={1.6}
                />
              </button>
            </div>
          </div>
        </SpecularCard>
      </div>
    </div>
  );
}
