"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { INTRO_SESSION_KEY } from "@/lib/storage";
import { safeStorage } from "@/lib/safe-storage";
import { useRaim } from "@/lib/providers";

const INTRO_CAPTION_EN = "4-Year Computer Science Curriculum";
const INTRO_FOUNDER_EN = "Designed & Built by Ibrahim Awad";
const INTRO_SKIP_EN = "Skip";

export function IntroOverlay() {
  const { introReplayNonce } = useRaim();
  const [visible, setVisible] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [cycleId, setCycleId] = useState(0);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const dismiss = useCallback(() => {
    clearTimers();
    setExiting(true);
    safeStorage.setItem(INTRO_SESSION_KEY, "1");
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
    } catch {
      // Ignore restricted storage environments.
    }
    const hideId = window.setTimeout(() => {
      setVisible(false);
      setExiting(false);
    }, 520);
    timersRef.current.push(hideId);
  }, [clearTimers]);

  const startSequence = useCallback(() => {
    clearTimers();
    setExiting(false);
    setCycleId((c) => c + 1);
    setVisible(true);

    // Begin fade-out at 2.7s so total optical reveal + 500ms exit completes at 3.2s
    const fadeId = window.setTimeout(() => {
      dismiss();
    }, 2700);
    timersRef.current.push(fadeId);
  }, [clearTimers, dismiss]);

  useEffect(() => {
    return clearTimers;
  }, [clearTimers]);

  // Auto-play once on first visit, bypassing shared deep-links and /compiler
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const seen =
        safeStorage.getItem(INTRO_SESSION_KEY) === "1" ||
        window.sessionStorage.getItem(INTRO_SESSION_KEY) === "1";
      if (seen) return;

      const pathname = window.location.pathname || "/";
      if (pathname === "/compiler" || pathname.startsWith("/compiler/")) {
        return;
      }

      const params = new URLSearchParams(window.location.search);
      if (
        params.has("q") ||
        params.has("question") ||
        params.has("unit") ||
        params.has("lesson")
      ) {
        return;
      }

      startSequence();
    } catch {
      // Ignore restricted storage environments.
    }
  }, [startSequence]);

  // Also replay anytime on explicit Preferences -> Replay Intro trigger
  useEffect(() => {
    if (introReplayNonce === 0) return;
    startSequence();
  }, [introReplayNonce, startSequence]);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        dismiss();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div
      key={cycleId}
      role="presentation"
      dir="ltr"
      lang="en"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-black text-[#F5F5F7] transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] no-print ${
        exiting
          ? "opacity-0 scale-[1.025] pointer-events-none"
          : "opacity-100 scale-100"
      }`}
    >
      <div className="intro-aperture pointer-events-none absolute" />

      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <div dir="ltr" lang="en" className="intro-wordmark select-none">
          Raim
        </div>
        <p className="intro-caption mt-5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#98989D]">
          {INTRO_CAPTION_EN}
        </p>
        <div className="intro-rule my-4" />
        <p className="intro-founder font-mono text-[10.5px] sm:text-[11px] uppercase tracking-[0.2em] text-[#86868B]">
          {INTRO_FOUNDER_EN}
        </p>
      </div>

      <button
        type="button"
        onClick={dismiss}
        className="fixed bottom-6 right-6 z-20 h-8 rounded-full border border-white/15 bg-white/5 px-3.5 font-mono text-[11.5px] uppercase tracking-[0.1em] text-[#98989D] hover:border-white/30 hover:text-[#F5F5F7] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A84FF]"
      >
        {INTRO_SKIP_EN}
      </button>
    </div>
  );
}
