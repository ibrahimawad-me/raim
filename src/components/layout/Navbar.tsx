"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  Compass,
  HardDrive,
  Home,
  Keyboard,
  Moon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sun,
  Terminal,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DEFAULT_SUBJECT_ID,
  getSubjectsForTrack,
  isExamFinished,
  isSubjectOpen,
  resolveSubjectId,
} from "@/content/registry";
import { useRaim } from "@/lib/providers";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { RaimLogo } from "@/components/ui/RaimLogo";
import { sound } from "@/lib/sound";
import type { UiLanguage } from "@/lib/storage";

const LANG_OPTIONS = [
  { value: "en" as const, label: "EN" },
  { value: "ar" as const, label: "AR" },
];

type NavRouteKey = "home" | "subjects" | "compiler" | "leaderboard";

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    theme,
    uiLang,
    now,
    selectedTrack,
    manualCompletedSubjectIds,
    soundEnabled,
    focusMode,
    copy,
    lastVisited,
    toggleTheme,
    setUiLang,
    toggleSound,
    openCommandPalette,
    recordVisit,
    openBackupModal,
    openShortcutsModal,
    openHowRaimWorksModal,
    replayIntro,
  } = useRaim();

  const [menuOpen, setMenuOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const prefsRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  // 1.5px Reading-Depth Hairline via rAF (zero React re-renders)
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const bar = progressBarRef.current;
      if (!bar) return;
      const doc = document.documentElement;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const ratio =
        maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };
    updateProgress();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  const activeRoute: NavRouteKey = pathname.startsWith("/subjects")
    ? "subjects"
    : pathname.startsWith("/compiler")
      ? "compiler"
      : pathname.startsWith("/leaderboard")
        ? "leaderboard"
        : "home";

  // Dismiss Subjects dropdown or Preferences menu on outside click or Escape
  useEffect(() => {
    if (!menuOpen && !prefsOpen) return;

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node;
      if (
        menuOpen &&
        dropdownRef.current &&
        !dropdownRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
      if (
        prefsOpen &&
        prefsRef.current &&
        !prefsRef.current.contains(target)
      ) {
        setPrefsOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setPrefsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen, prefsOpen]);

  const handleSelectSubject = (subjectId: string) => {
    sound.thock();
    recordVisit(subjectId, "overview");
    setMenuOpen(false);
    router.push(`/subjects/${subjectId}`);
  };

  const navItemClass = (isActive: boolean) =>
    `inline-flex items-center gap-1 rounded-[9px] px-3.5 py-1.5 text-[12.5px] font-medium transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer whitespace-nowrap ${
      isActive
        ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-[0_1px_3px_rgba(0,0,0,0.14)] border border-[var(--border-hairline)]"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
    }`;

  const defaultSubjectHref = `/subjects/${resolveSubjectId(
    lastVisited.subjectId || DEFAULT_SUBJECT_ID
  )}`;

  if (focusMode) return null;

  return (
    <>
      <header className="apple-glass sticky top-0 z-40 h-[56px] w-full no-print relative">
        <div className="mx-auto flex h-full max-w-[1200px] items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6">
          {/* Left/Start: Official Folded-Ribbon Mark + Wordmark + v1.1 pill */}
          <Link
            href="/"
            onClick={() => sound.detent()}
            dir="ltr"
            lang="en"
            className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] transition-opacity duration-200 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] rounded-md shrink-0"
          >
            <RaimLogo size={22} />
            <span>Raim</span>
            <span className="font-mono text-[10px] font-medium px-1.5 py-0.5 rounded border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/60 text-[var(--text-secondary)] tracking-normal tabular-nums">
              v1.1
            </span>
          </Link>

          {/* Center: 4-Tab Primary Navigation (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 rounded-[12px] recessed-well p-[3px]"
          >
            <Link
              href="/"
              onClick={() => sound.detent()}
              className={navItemClass(activeRoute === "home")}
            >
              {copy.nav.home}
            </Link>

            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  sound.bloom(!menuOpen);
                  setPrefsOpen(false);
                  setMenuOpen((prev) => !prev);
                }}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className={navItemClass(activeRoute === "subjects")}
              >
                <span>{copy.nav.subjects}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    menuOpen ? "rotate-180" : ""
                  }`}
                  strokeWidth={1.6}
                />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  aria-label={copy.nav.selectSubject}
                  className="absolute start-0 mt-2.5 w-76 rounded-[20px] surface-card anodized-grain shadow-xl shadow-black/15 dark:shadow-black/65 p-1.5 z-50"
                >
                  <div className="px-3 py-2 text-[11px] font-medium text-[var(--text-tertiary)] flex items-center justify-between">
                    <span>{copy.nav.allSubjects}</span>
                    <span
                      dir="ltr"
                      className={`tabular-nums ${
                        uiLang === "ar" ? "" : "font-mono"
                      }`}
                    >
                      {copy.nav.termTag} · {selectedTrack}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {getSubjectsForTrack(selectedTrack).map((subject) => {
                      const isComingSoon =
                        Boolean(subject.comingSoon) ||
                        subject.status === "coming_soon";
                      const isOpen =
                        !isComingSoon && isSubjectOpen(subject.status);
                      const isArchived =
                        (now
                          ? isExamFinished(subject, selectedTrack, now)
                          : subject.status === "completed") ||
                        manualCompletedSubjectIds.includes(subject.id);
                      const isLiveActive = isOpen && !isArchived;
                      const isArUi = uiLang === "ar";
                      const displayTitle = isArUi
                        ? subject.titleAr
                        : subject.title;
                      const badgeText = isComingSoon
                        ? copy.nav.soon
                        : isArchived
                          ? copy.nav.archived
                          : copy.nav.live;
                      return (
                        <button
                          key={subject.id}
                          type="button"
                          role="menuitem"
                          disabled={!isOpen}
                          onClick={() =>
                            isOpen && handleSelectSubject(subject.id)
                          }
                          className={`w-full rounded-xl px-3 py-2 text-start flex items-center justify-between gap-3 transition-colors duration-200 ${
                            isOpen
                              ? "hover:bg-[var(--surface-subtle)] active:scale-[0.99] cursor-pointer text-[var(--text-primary)]"
                              : "opacity-55 cursor-not-allowed text-[var(--text-secondary)]"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span
                              dir="ltr"
                              className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--text-tertiary)] tabular-nums"
                            >
                              {isLiveActive && (
                                <span
                                  aria-hidden="true"
                                  className="telemetry-dot"
                                />
                              )}
                              <span>{subject.code}</span>
                            </span>
                            <p
                              className={`text-[13px] font-medium truncate mt-0.5 text-start ${
                                isArUi
                                  ? "tracking-normal"
                                  : "ltr:tracking-[-0.01em] rtl:tracking-normal"
                              }`}
                            >
                              <bdi
                                dir={isArUi ? "rtl" : "ltr"}
                                lang={isArUi ? "ar" : "en"}
                              >
                                {displayTitle}
                              </bdi>
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-medium ${
                              isLiveActive
                                ? "border-[var(--status-correct-border)] bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                                : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-secondary)]"
                            }`}
                          >
                            {badgeText}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/compiler"
              onClick={() => sound.detent()}
              className={navItemClass(activeRoute === "compiler")}
            >
              {copy.nav.compiler}
            </Link>

            <Link
              href="/leaderboard"
              onClick={() => sound.detent()}
              className={navItemClass(activeRoute === "leaderboard")}
            >
              {copy.nav.leaderboard}
            </Link>
          </nav>

          {/* Right/End: ONLY 3 Calm Controls (Search · EN|AR · Preferences) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 1. Quiet Monochrome Search Trigger */}
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label={copy.nav.search}
              title={`${copy.nav.search} (⌘K)`}
              className="inline-flex h-8 items-center gap-2 rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/75 hover:bg-[var(--surface-subtle)] hover:border-[var(--border-strong)] px-2.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden lg:inline">{copy.nav.search}</span>
              <kbd
                dir="ltr"
                className="hidden sm:inline-flex items-center rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/80 px-1 py-0.2 font-mono text-[10px] text-[var(--text-tertiary)]"
              >
                ⌘K
              </kbd>
            </button>

            {/* 2. Crisp EN | AR Segmented Toggle */}
            <div dir="ltr">
              <SegmentedControl<UiLanguage>
                options={LANG_OPTIONS}
                value={uiLang}
                onChange={setUiLang}
                ariaLabel={copy.nav.langLabel}
                size="sm"
                silent
              />
            </div>

            {/* 3. Single Monochrome Preferences / Studio Menu */}
            <div ref={prefsRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  sound.bloom(!prefsOpen);
                  setMenuOpen(false);
                  setPrefsOpen((prev) => !prev);
                }}
                aria-label={copy.nav.preferences}
                aria-expanded={prefsOpen}
                aria-haspopup="menu"
                title={copy.nav.preferences}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-[10px] border transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--border-strong)] cursor-pointer ${
                  prefsOpen
                    ? "border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--text-primary)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-elevated)]/75 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={1.6} />
              </button>

              {prefsOpen && (
                <div
                  role="menu"
                  aria-label={copy.nav.preferences}
                  className="absolute end-0 mt-2.5 w-64 max-w-[calc(100vw-1.5rem)] rounded-[18px] surface-card anodized-grain shadow-2xl shadow-black/20 dark:shadow-black/75 p-1.5 z-50"
                >
                  <div className="px-3 py-1.5 text-[10.5px] font-medium text-[var(--text-tertiary)]">
                    <span
                      className={
                        uiLang === "ar"
                          ? "tracking-normal"
                          : "font-mono uppercase tracking-[0.14em]"
                      }
                    >
                      {copy.nav.preferences}
                    </span>
                  </div>

                  {/* Appearance Toggle */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={toggleTheme}
                    className="w-full rounded-[11px] px-3 py-2 text-start flex items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {theme === "dark" ? (
                        <Moon
                          className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                          strokeWidth={1.6}
                        />
                      ) : (
                        <Sun
                          className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                          strokeWidth={1.6}
                        />
                      )}
                      <span>{copy.nav.appearanceLabel}</span>
                    </span>
                    <span className="rounded-full border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {theme === "dark"
                        ? copy.nav.themeDarkShort
                        : copy.nav.themeLightShort}
                    </span>
                  </button>

                  {/* Tactile Sound Toggle (Pure Monochrome Active State) */}
                  <button
                    type="button"
                    role="menuitemcheckbox"
                    aria-checked={soundEnabled}
                    onClick={toggleSound}
                    className="w-full rounded-[11px] px-3 py-2 text-start flex items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {soundEnabled ? (
                        <Volume2
                          className="h-3.5 w-3.5 text-[var(--text-primary)]"
                          strokeWidth={1.6}
                        />
                      ) : (
                        <VolumeX
                          className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
                          strokeWidth={1.6}
                        />
                      )}
                      <span>{copy.nav.tactileSound}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        soundEnabled
                          ? "border-[var(--border-strong)] bg-[var(--surface-segment-active)] text-[var(--text-primary)]"
                          : "border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-1.5 w-1.5 rounded-full ${
                          soundEnabled
                            ? "bg-[var(--text-primary)]"
                            : "bg-[var(--text-tertiary)]/50"
                        }`}
                      />
                      <span>
                        {soundEnabled
                          ? copy.nav.soundOnShort
                          : copy.nav.soundOffShort}
                      </span>
                    </span>
                  </button>

                  <div
                    role="separator"
                    className="my-1 border-t border-[var(--border-hairline)]"
                  />

                  {/* How Raim Works */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPrefsOpen(false);
                      openHowRaimWorksModal();
                    }}
                    className="w-full rounded-[11px] px-3 py-2 text-start flex items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Compass
                        className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                        strokeWidth={1.6}
                      />
                      <span>{copy.nav.howRaimWorks}</span>
                    </span>
                  </button>

                  {/* Keyboard Shortcuts */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPrefsOpen(false);
                      openShortcutsModal();
                    }}
                    className="w-full rounded-[11px] px-3 py-2 text-start flex items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Keyboard
                        className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                        strokeWidth={1.6}
                      />
                      <span>{copy.nav.keyboardShortcuts}</span>
                    </span>
                    <kbd
                      dir="ltr"
                      className="rounded border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] text-[var(--text-tertiary)]"
                    >
                      ?
                    </kbd>
                  </button>

                  {/* Data & Backup */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPrefsOpen(false);
                      openBackupModal();
                    }}
                    className="w-full rounded-[11px] px-3 py-2 text-start flex items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <HardDrive
                        className="h-3.5 w-3.5 text-[var(--text-secondary)]"
                        strokeWidth={1.6}
                      />
                      <span>{copy.nav.dataAndBackup}</span>
                    </span>
                  </button>

                  {/* Replay Intro */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setPrefsOpen(false);
                      replayIntro();
                    }}
                    className="w-full rounded-[11px] px-3 py-2 text-start flex items-center justify-between gap-3 text-[12.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors active:scale-[0.99] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <RotateCcw
                        className="h-3.5 w-3.5 text-[var(--text-tertiary)]"
                        strokeWidth={1.6}
                      />
                      <span>{copy.nav.replayIntro}</span>
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Reading-Depth 1.5px Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-[var(--text-primary)]/45 origin-left rtl:origin-right"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </header>

      {/* Floating iOS Frosted Glass Bottom Dock (Mobile Thumb Zone) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 z-40 mx-auto max-w-[420px] no-print"
      >
        <div className="ios-dock-glass rounded-[22px] p-1.5 flex items-center gap-1">
          <div className="relative grid flex-1 grid-cols-4 gap-0.5 text-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 start-0 w-1/4 rounded-[15px] bg-[var(--surface-segment-active)] border border-[var(--border-hairline)] shadow-[0_1px_3px_rgba(0,0,0,0.16)] transition-transform duration-[320ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{
                transform: `translateX(${
                  (uiLang === "ar" ? -1 : 1) *
                  (activeRoute === "home"
                    ? 0
                    : activeRoute === "subjects"
                      ? 100
                      : activeRoute === "compiler"
                        ? 200
                        : 300)
                }%)`,
              }}
            />

            <Link
              href="/"
              onClick={() => sound.tick()}
              className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-1.5 transition-colors active:scale-[0.97] ${
                activeRoute === "home"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Home className="h-4 w-4" strokeWidth={1.6} />
              <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                {copy.nav.home}
              </span>
            </Link>

            <Link
              href={defaultSubjectHref}
              onClick={() => sound.tick()}
              className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-1.5 transition-colors active:scale-[0.97] ${
                activeRoute === "subjects"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <BookOpen className="h-4 w-4" strokeWidth={1.6} />
              <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                {copy.nav.subjects}
              </span>
            </Link>

            <Link
              href="/compiler"
              onClick={() => sound.tick()}
              className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-1.5 transition-colors active:scale-[0.97] ${
                activeRoute === "compiler"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Terminal className="h-4 w-4" strokeWidth={1.6} />
              <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                {copy.nav.compiler}
              </span>
            </Link>

            <Link
              href="/leaderboard"
              onClick={() => sound.tick()}
              className={`relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-[15px] py-1.5 transition-colors active:scale-[0.97] ${
                activeRoute === "leaderboard"
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-secondary)]"
              }`}
            >
              <Trophy className="h-4 w-4" strokeWidth={1.6} />
              <span className="text-[10px] font-medium leading-none truncate max-w-full px-1">
                {copy.nav.leaderboard}
              </span>
            </Link>
          </div>

          <span
            aria-hidden="true"
            className="h-7 w-px shrink-0 bg-[var(--border-hairline)]"
          />

          <button
            type="button"
            onClick={openCommandPalette}
            aria-label={copy.nav.search}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[15px] recessed-well text-[var(--text-secondary)] hover:text-[var(--text-primary)] active:scale-[0.96] transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>
      </nav>
    </>
  );
}
