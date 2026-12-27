"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronDown,
  HardDrive,
  Moon,
  RotateCcw,
  Sun,
} from "lucide-react";
import { DEFAULT_SUBJECT_ID, SUBJECTS } from "@/content/registry";
import { useRaim } from "@/lib/providers";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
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
    copy,
    lastVisited,
    toggleTheme,
    setUiLang,
    recordVisit,
    openBackupModal,
    replayIntro,
  } = useRaim();

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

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
    recordVisit(subjectId, "overview");
    setMenuOpen(false);
    router.push(`/subjects/${subjectId}`);
  };

  const navItemClass = (isActive: boolean) =>
    `inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer whitespace-nowrap ${
      isActive
        ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs border border-[var(--border-hairline)]"
        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent"
    }`;

  const defaultSubjectHref = `/subjects/${
    lastVisited.subjectId || DEFAULT_SUBJECT_ID
  }`;

  return (
    <>
      <header className="sticky top-0 z-40 h-14 bg-white/75 dark:bg-[#09090B]/75 backdrop-blur-xl backdrop-saturate-150 border-b border-[var(--border-hairline)] no-print">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6">
          {/* Start: Minimal Wordmark */}
          <Link
            href="/"
            dir="ltr"
            lang="en"
            className="inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.03em] text-[var(--text-primary)] transition-opacity duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] rounded-md px-1 -mx-1 shrink-0"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[var(--text-primary)]"
            />
            <span>Raim</span>
          </Link>

          {/* Center: 4-Tab Apple-Keynote Navigation (Desktop) */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-0.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] p-1"
          >
            <Link href="/" className={navItemClass(activeRoute === "home")}>
              {copy.nav.home}
            </Link>

            {/* Subjects Dropdown Trigger */}
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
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
                  className="absolute start-0 mt-2.5 w-76 rounded-2xl surface-card shadow-lg shadow-black/[0.06] dark:shadow-black/45 p-1.5 z-50"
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
                      const isLive = subject.status === "live";
                      const nativeTitle =
                        subject.lang === "ar" ? subject.titleAr : subject.title;
                      return (
                        <button
                          key={subject.id}
                          type="button"
                          role="menuitem"
                          disabled={!isLive}
                          onClick={() =>
                            isLive && handleSelectSubject(subject.id)
                          }
                          className={`w-full rounded-xl px-3 py-2.5 text-start flex items-center justify-between gap-3 transition-colors duration-200 ${
                            isLive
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
                              dir={subject.lang === "ar" ? "rtl" : "ltr"}
                              lang={subject.lang}
                              className={`text-[13px] font-medium truncate mt-0.5 text-start ${
                                subject.lang === "ar"
                                  ? "tracking-normal"
                                  : "tracking-[-0.01em]"
                              }`}
                            >
                              {nativeTitle}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              isLive
                                ? "bg-[var(--status-correct-bg)] text-[var(--status-correct)]"
                                : "bg-[var(--surface-subtle)] text-[var(--text-tertiary)]"
                            }`}
                          >
                            {isLive ? copy.nav.live : copy.nav.soon}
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
              className={navItemClass(activeRoute === "compiler")}
            >
              {copy.nav.compiler}
            </Link>

            <Link
              href="/leaderboard"
              className={navItemClass(activeRoute === "leaderboard")}
            >
              {copy.nav.leaderboard}
            </Link>
          </nav>

          {/* End: EN/AR Toggle, Theme, Data & Backup, Intro Replay */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div dir="ltr">
              <SegmentedControl<UiLanguage>
                options={LANG_OPTIONS}
                value={uiLang}
                onChange={setUiLang}
                ariaLabel={copy.nav.langLabel}
                size="sm"
              />
            </div>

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
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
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
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <HardDrive className="h-4 w-4" strokeWidth={1.6} />
            </button>

            <button
              type="button"
              onClick={replayIntro}
              aria-label={copy.nav.replayIntro}
              title={copy.nav.replayIntro}
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[12px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
              <span>{copy.nav.intro}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Secondary Navigation Strip */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden sticky top-14 z-30 bg-white/75 dark:bg-[#09090B]/75 backdrop-blur-xl backdrop-saturate-150 border-b border-[var(--border-hairline)] px-4 py-2 no-print"
      >
        <div className="mx-auto grid max-w-md grid-cols-4 gap-1 rounded-xl bg-[var(--surface-subtle)] p-1 text-center">
          <Link
            href="/"
            className={`rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
              activeRoute === "home"
                ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {copy.nav.home}
          </Link>
          <Link
            href={defaultSubjectHref}
            className={`rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
              activeRoute === "subjects"
                ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {copy.nav.subjects}
          </Link>
          <Link
            href="/compiler"
            className={`rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
              activeRoute === "compiler"
                ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {copy.nav.compiler}
          </Link>
          <Link
            href="/leaderboard"
            className={`rounded-lg py-1.5 text-[12px] font-medium transition-colors ${
              activeRoute === "leaderboard"
                ? "bg-[var(--surface-segment-active)] text-[var(--text-primary)] shadow-xs"
                : "text-[var(--text-secondary)]"
            }`}
          >
            {copy.nav.leaderboard}
          </Link>
        </div>
      </nav>
    </>
  );
}
