"use client";

import React, { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { useRaim } from "@/lib/providers";

export function OfflinePill() {
  const { copy } = useRaim();
  // Always start true on SSR to guarantee zero hydration mismatch
  const [isOffline, setIsOffline] = useState(false);

  // Register Service Worker strictly in production (never in dev)
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      typeof window === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    const registerSw = () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration errors gracefully (e.g. private contexts)
      });
    };

    if (document.readyState === "complete") {
      registerSw();
    } else {
      window.addEventListener("load", registerSw, { once: true });
      return () => window.removeEventListener("load", registerSw);
    }
  }, []);

  // Track real browser online/offline state cleanly
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncStatus = () => setIsOffline(!navigator.onLine);
    syncStatus();
    window.addEventListener("online", syncStatus);
    window.addEventListener("offline", syncStatus);
    return () => {
      window.removeEventListener("online", syncStatus);
      window.removeEventListener("offline", syncStatus);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 pointer-events-none no-print"
    >
      <div className="apple-glass inline-flex items-center gap-2 rounded-full border border-[var(--status-warning-border)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--text-primary)] shadow-lg shadow-black/15 dark:shadow-black/50 whitespace-nowrap">
        <WifiOff
          className="h-3.5 w-3.5 text-[var(--status-warning)] shrink-0"
          strokeWidth={1.6}
        />
        <span>{copy.offline.pillText}</span>
      </div>
    </div>
  );
}
