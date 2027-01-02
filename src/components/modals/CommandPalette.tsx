"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Code2,
  FileQuestion,
  GraduationCap,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import {
  TOTAL_VERIFIED_QUESTIONS,
} from "@/content/registry";
import {
  querySearchIndex,
  type SearchCategory,
  type SearchItem,
} from "@/lib/search";
import { sound } from "@/lib/sound";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";

const CATEGORY_ORDER: readonly SearchCategory[] = [
  "courses",
  "lessons",
  "questions",
  "labs",
  "actions",
];

const SAMPLE_QUERIES = ["pointer", "Fayol", "همزة", "المبتدا"] as const;

export function CommandPalette() {
  const router = useRouter();
  const {
    commandPaletteOpen,
    closeCommandPalette,
    uiLang,
    copy,
    toggleTheme,
    setUiLang,
    toggleSound,
    openBackupModal,
    openShortcutsModal,
    openAboutModal,
    replayIntro,
    setFocusMode,
  } = useRaim();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const grouped = useMemo(() => querySearchIndex(query), [query]);

  const flatItems = useMemo(() => {
    const list: SearchItem[] = [];
    for (const cat of CATEGORY_ORDER) {
      for (const item of grouped[cat]) {
        list.push(item);
      }
    }
    return list;
  }, [grouped]);

  const clampedIndex =
    flatItems.length > 0 ? Math.min(activeIndex, flatItems.length - 1) : 0;

  useEffect(() => {
    if (!commandPaletteOpen) return;
    setQuery("");
    setActiveIndex(0);
    const id = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(id);
  }, [commandPaletteOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const executeItem = useCallback(
    (item: SearchItem) => {
      sound.thock();
      closeCommandPalette();
      setFocusMode(false);

      if (item.actionId) {
        switch (item.actionId) {
          case "toggle-theme":
            toggleTheme();
            return;
          case "switch-lang":
            setUiLang(uiLang === "ar" ? "en" : "ar");
            return;
          case "toggle-sound":
            toggleSound();
            return;
          case "open-backup":
            openBackupModal();
            return;
          case "open-shortcuts":
            openShortcutsModal();
            return;
          case "open-about":
            openAboutModal();
            return;
          case "replay-intro":
            replayIntro();
            return;
          case "open-compiler":
            router.push("/compiler");
            return;
          case "open-leaderboard":
            router.push("/leaderboard");
            return;
        }
      }

      if (item.href) {
        router.push(item.href);
      }
    },
    [
      closeCommandPalette,
      setFocusMode,
      toggleTheme,
      setUiLang,
      uiLang,
      toggleSound,
      openBackupModal,
      openShortcutsModal,
      openAboutModal,
      replayIntro,
      router,
    ]
  );

  // Keyboard navigation inside Spotlight Palette
  useEffect(() => {
    if (!commandPaletteOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeCommandPalette();
        return;
      }
      if (event.key === "ArrowDown") {
        event.preventDefault();
        if (flatItems.length > 0) {
          sound.detent();
          setActiveIndex((i) => (i + 1) % flatItems.length);
        }
        return;
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        if (flatItems.length > 0) {
          sound.detent();
          setActiveIndex((i) => (i - 1 + flatItems.length) % flatItems.length);
        }
        return;
      }
      if (event.key === "Enter") {
        if (flatItems[clampedIndex]) {
          event.preventDefault();
          executeItem(flatItems[clampedIndex]);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    commandPaletteOpen,
    flatItems,
    clampedIndex,
    closeCommandPalette,
    executeItem,
  ]);

  // Keep active row scrolled into view
  useEffect(() => {
    if (!commandPaletteOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-palette-idx="${clampedIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [clampedIndex, commandPaletteOpen]);

  if (!commandPaletteOpen) return null;

  const renderCategoryIcon = (cat: SearchCategory) => {
    const cls = "h-4 w-4 shrink-0 text-[var(--text-tertiary)]";
    switch (cat) {
      case "courses":
        return <GraduationCap className={cls} strokeWidth={1.6} />;
      case "lessons":
        return <BookOpen className={cls} strokeWidth={1.6} />;
      case "questions":
        return <FileQuestion className={cls} strokeWidth={1.6} />;
      case "labs":
        return <Code2 className={cls} strokeWidth={1.6} />;
      case "actions":
        return <Sparkles className={cls} strokeWidth={1.6} />;
    }
  };

  let runningIndex = 0;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={copy.nav.search}
        className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[12vh] sm:pt-[14vh] bg-black/15 dark:bg-black/72 backdrop-blur-md no-print"
        onClick={closeCommandPalette}
      >
        <div
          className="relative z-10 w-full max-w-[640px] overflow-hidden rounded-[22px] surface-card anodized-grain shadow-[0_24px_60px_rgba(0,0,0,0.14)] dark:shadow-2xl dark:shadow-black/75 palette-enter"
          onClick={(e) => e.stopPropagation()}
        >
        {/* Top Search Input Bar */}
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3.5">
          <Search
            className="h-4.5 w-4.5 shrink-0 text-[var(--text-tertiary)]"
            strokeWidth={1.6}
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={copy.palette.placeholder(TOTAL_VERIFIED_QUESTIONS)}
            aria-label={copy.nav.search}
            className="w-full bg-transparent text-[16px] sm:text-[15px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[var(--text-tertiary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.6} />
            </button>
          )}
          <kbd
            dir="ltr"
            className="hidden sm:inline-flex shrink-0 items-center rounded-[7px] recessed-well px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-tertiary)]"
          >
            ESC
          </kbd>
        </div>

        {/* Grouped Results List */}
        <div
          ref={listRef}
          className="max-h-[min(58vh,460px)] overflow-y-auto p-2 space-y-3"
        >
          {flatItems.length > 0 ? (
            CATEGORY_ORDER.map((category) => {
              const items = grouped[category];
              if (!items.length) return null;

              return (
                <div key={category} className="space-y-1">
                  <div
                    className={`px-3 pt-1.5 pb-0.5 text-[10.5px] font-medium text-[var(--text-tertiary)] ${
                      uiLang === "ar"
                        ? "tracking-normal"
                        : "font-mono uppercase tracking-[0.14em]"
                    }`}
                  >
                    {copy.palette.categories[category]}
                  </div>

                  {items.map((item) => {
                    const idx = runningIndex++;
                    const isSelected = idx === clampedIndex;
                    const displayTitle =
                      (item.category === "actions" || item.category === "courses") &&
                      uiLang === "ar" &&
                      item.titleAr
                        ? item.titleAr
                        : item.title;
                    const displaySubtitle =
                      uiLang === "ar" && item.subtitleAr
                        ? item.subtitleAr
                        : item.subtitle;
                    const displayBadge =
                      uiLang === "ar" && item.badgeAr ? item.badgeAr : item.badge;
                    const isNativeArTitle =
                      item.category === "actions" || item.category === "courses"
                        ? uiLang === "ar"
                        : item.nativeLang === "ar";

                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-palette-idx={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => executeItem(item)}
                        className={`w-full flex items-center justify-between gap-3 rounded-[12px] px-3 py-2.5 text-start transition-colors duration-150 cursor-pointer ${
                          isSelected
                            ? "bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]/60"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          {renderCategoryIcon(category)}
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-[13.5px] font-medium truncate text-[var(--text-primary)] ${
                                isNativeArTitle
                                  ? "tracking-normal"
                                  : "ltr:tracking-[-0.01em] rtl:tracking-normal"
                              }`}
                            >
                              <bdi
                                dir={isNativeArTitle ? "rtl" : "ltr"}
                                lang={isNativeArTitle ? "ar" : "en"}
                              >
                                {displayTitle}
                              </bdi>
                            </p>
                            <p className="text-[11.5px] text-[var(--text-tertiary)] truncate mt-0.5">
                              <bdi>{displaySubtitle}</bdi>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {displayBadge && (
                            <span
                              dir={
                                /[\u0600-\u06FF]/.test(displayBadge)
                                  ? "rtl"
                                  : "ltr"
                              }
                              className={`rounded-md bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-2 py-0.5 text-[10.5px] text-[var(--text-secondary)] tabular-nums ${
                                /[\u0600-\u06FF]/.test(displayBadge)
                                  ? "tracking-normal"
                                  : "font-mono"
                              }`}
                            >
                              {displayBadge}
                            </span>
                          )}
                          {isSelected && (
                            <ArrowRight
                              className="h-3.5 w-3.5 text-[var(--text-tertiary)] rtl:rotate-180"
                              strokeWidth={1.6}
                            />
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              );
            })
          ) : (
            <div className="py-10 px-4 text-center space-y-3">
              <p className="text-[14px] font-medium text-[var(--text-primary)]">
                {copy.palette.emptyTitle}
              </p>
              <p className="text-[12.5px] text-[var(--text-secondary)]">
                {copy.palette.emptyHint}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                <span className="text-[11.5px] text-[var(--text-tertiary)] me-1">
                  {copy.palette.tryLabel}:
                </span>
                {SAMPLE_QUERIES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => setQuery(sample)}
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 py-0.5 text-[12px] text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <bdi
                      dir={/[\u0600-\u06FF]/.test(sample) ? "rtl" : "ltr"}
                      lang={/[\u0600-\u06FF]/.test(sample) ? "ar" : "en"}
                    >
                      {sample}
                    </bdi>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Subtle Hints Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 px-4 py-2 text-[11px] text-[var(--text-tertiary)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <kbd dir="ltr" className="font-mono">
                ↑↓
              </kbd>
              <span>{copy.palette.navigateHint}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd dir="ltr" className="font-mono">
                ↵
              </kbd>
              <span>{copy.palette.openHint}</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <kbd dir="ltr" className="font-mono">
                Esc
              </kbd>
              <span>{copy.palette.closeHint}</span>
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5">
            <span>{copy.palette.tryLabel}:</span>
            {SAMPLE_QUERIES.map((sample) => (
              <button
                key={sample}
                type="button"
                onClick={() => setQuery(sample)}
                className="rounded-md px-1.5 py-0.5 hover:bg-[var(--surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <bdi
                  dir={/[\u0600-\u06FF]/.test(sample) ? "rtl" : "ltr"}
                  lang={/[\u0600-\u06FF]/.test(sample) ? "ar" : "en"}
                >
                  {sample}
                </bdi>
              </button>
            ))}
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
