"use client";

import React, { useEffect } from "react";
import { AlertTriangle, RotateCcw, Trash2 } from "lucide-react";
import { safeStorage } from "@/lib/safe-storage";

const RAIM_STORAGE_KEYS = [
  "raim:state:v1",
  "raim:mastery:v1",
  "raim:compiler:draft:v1",
  "raim:intro:seen:v1",
  "raim:quiz-draft:psc101",
  "raim:quiz-draft:phy211",
  "raim:quiz-draft:cse014",
  "raim:quiz-draft:lan011",
  "raim:quiz-draft:mgt101",
  "raim:quiz-draft:mat111",
  "raim:quiz-draft:mat114",
  "raim:quiz-draft:phy212",
  "raim:quiz-draft:mat123",
] as const;

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Raim Error Boundary]", error);
  }, [error]);

  const handleResetLocalData = () => {
    safeStorage.clearKeys(RAIM_STORAGE_KEYS);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.clear();
      } catch {
        // Ignore restricted sessionStorage environments.
      }
      window.location.href = "/";
    }
  };

  return (
    <div className="min-h-[70dvh] w-full flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-[480px] rounded-[24px] surface-card anodized-grain p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] text-[var(--text-primary)]">
            <AlertTriangle className="h-5 w-5" strokeWidth={1.6} />
          </span>
          <div className="min-w-0">
            <p
              dir="ltr"
              className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-[var(--text-tertiary)]"
            >
              Raim · Recovery
            </p>
            <h1 className="text-[18px] font-semibold text-[var(--text-primary)] leading-snug">
              حصلت مشكلة غير متوقعة
            </h1>
          </div>
        </div>

        <div className="space-y-2.5 text-[13.5px] leading-[1.7] text-[var(--text-secondary)]">
          <p dir="rtl" lang="ar" className="text-right">
            ما تقلقش — تقدر تعيد تحميل الصفحة دلوقتي. ولو المشكلة استمرت بسبب بيانات محفوظة تالفة، اعمل مسح للبيانات المحلية وهترجع تشتغل طبيعي.
          </p>
          <p
            dir="ltr"
            lang="en"
            className="text-left text-[12.5px] text-[var(--text-tertiary)]"
          >
            Something went wrong while rendering this view. Reload the page, or
            reset local browser data if the issue persists.
          </p>
        </div>

        {error?.digest && (
          <div
            dir="ltr"
            translate="no"
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-3 py-2 font-mono text-[11px] text-[var(--text-tertiary)] tabular-nums"
          >
            Ref: {error.digest}
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-10 flex-1 min-w-[140px] items-center justify-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>إعادة التحميل · Reload</span>
          </button>

          <button
            type="button"
            onClick={handleResetLocalData}
            className="inline-flex h-10 flex-1 min-w-[160px] items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--surface-elevated)] hover:bg-[var(--surface-subtle)] px-4 text-[12.5px] font-medium text-[var(--text-primary)] transition-colors active:scale-[0.985] cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>مسح البيانات · Reset Local Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}
