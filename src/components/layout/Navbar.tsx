"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  ChevronDown,
  HardDrive,
  Home,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Terminal,
  Trophy,
  Volume2,
  VolumeX,
} from "lucide-react";
import {
  DEFAULT_SUBJECT_ID,
  SUBJECTS,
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
    replayIntro,
  } = useRaim();

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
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

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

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

  const defaultSubjectHref = `/subjects/${
    resolveSubjectId(lastVisited.subjectId || DEFAULT_SUBJECT_ID)
  }`;

  if (focusMode) return null;

  return (
    <>
      <header className="apple-glass sticky top-0 z-40 h-[56px] w-full no-print relative">
        <div className="mx-auto flex h-full max-w-[1160px] items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6">
          {/* Start: Official Folded-Ribbon Mark + Wordmark + v1.0 pill */}
          <Link
            href="/"
            onClick={() => sound.detent()}
            dir="ltr"
            lang="en"
            className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] transition-opacity duration-200 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md shrink-0"
          >
            <RaimLogo size={22} />
            <span>Raim</span>
            <span className="font-mono text-[10px] font-medium px-1.5 py-0.5 rounded border border-[var(--border-hairline)] text-[var(--text-secondary)] tracking-normal tabular-nums">
              v1.0
            </span>
          </Link>

          {/* Center: 4-Tab Apple-Keynote Navigation (Desktop) */}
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
                  className="absolute start-0 mt-2.5 w-76 rounded-[20px] surface-card shadow-xl shadow-black/15 dark:shadow-black/60 p-1.5 z-50"
                >
                  <div className="px-3 py-2 text-[11px] font-medium text-[var(--text-tertiary)] flex items-center justify-between">
                    <span>{copy.nav.allSubjects}</span>
                    <span
                      className={`tabular-nums ${
                        uiLang === "ar" ? "" : "font-mono"
                      }`}
                    >
                      {copy.nav.termTag}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5">
                    {SUBJECTS.map((subject) => {
                      const isOpen = isSubjectOpen(subject.status);
                      const isArUi = uiLang === "ar";
                      const displayTitle = isArUi
                        ? subject.titleAr
                        : subject.title;
                      const badgeText =
                        subject.status === "active"
                          ? copy.nav.live
                          : subject.status === "completed"
                            ? copy.nav.archived
                            : copy.nav.soon;
                      const badgeClass =
                        subject.status === "active"
                          ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                          : "bg-[var(--surface-subtle)] text-[var(--text-tertiary)]";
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
                              className="inline-block font-mono text-[11px] font-medium text-[var(--text-tertiary)] tabular-nums"
                            >
                              {subject.code}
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
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${badgeClass}`}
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

          {/* End: Spotlight Search + EN/AR Toggle + Hardware Utility Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={openCommandPalette}
              aria-label={copy.nav.search}
              title={`${copy.nav.search} (⌘K)`}
              className="inline-flex h-8 items-center gap-2 rounded-[10px] recessed-well px-2.5 text-[12px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span className="hidden lg:inline">{copy.nav.search}</span>
              <kbd
                dir="ltr"
                className="hidden sm:inline-flex items-center rounded bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-1 py-0.2 font-mono text-[10px] text-[var(--text-tertiary)]"
              >
                ⌘K
              </kbd>
            </button>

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

            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={soundEnabled}
              aria-label={copy.nav.tactileSound}
              title={copy.nav.tactileSound}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer ${
                soundEnabled
                  ? "border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
              }`}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <VolumeX className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                theme === "dark"
                  ? copy.nav.switchThemeToLight
                  : copy.nav.switchThemeToDark
              }
              title={
                theme === "dark"
                  ? copy.nav.switchThemeToLight
                  : copy.nav.switchThemeToDark
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.6} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.6} />
              )}
            </button>

            <button
              type="button"
              onClick={openBackupModal}
              aria-label={copy.nav.dataAndBackup}
              title={copy.nav.dataAndBackup}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <HardDrive className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={replayIntro}
              aria-label={copy.nav.replayIntro}
              title={copy.nav.replayIntro}
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 text-[11.5px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.nav.intro}</span>
            </button>
          </div>
        </div>

        {/* Reading-Depth 1.5px Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1.5px] overflow-hidden"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full bg-[var(--accent)]/85 origin-left rtl:origin-right"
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
            {/* Gliding active indicator pill */}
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
