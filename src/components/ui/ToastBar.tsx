"use client";

import React from "react";
import { useRaim } from "@/lib/providers";

export function ToastBar() {
  const { toastMessage } = useRaim();

  return (
    <div
      role="status"
      aria-live="polite"
      className={`pointer-events-none fixed bottom-6 left-1/2 z-[110] -translate-x-1/2 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] no-print ${
        toastMessage
          ? "opacity-100 translate-y-0"
          : "opacity-0 translate-y-3"
      }`}
    >
      {toastMessage && (
        <div className="rounded-full surface-card px-4 py-2 text-[12.5px] font-medium text-[var(--text-primary)] shadow-lg shadow-black/10 dark:shadow-black/50 whitespace-nowrap">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
