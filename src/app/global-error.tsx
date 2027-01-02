"use client";

import React, { useEffect } from "react";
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

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Raim Global Error Boundary]", error);
  }, [error]);

  const handleReload = () => {
    try {
      reset();
    } catch {
      if (typeof window !== "undefined") {
        window.location.reload();
      }
    }
  };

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
    <html lang="ar" dir="rtl" className="dark">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          backgroundColor: "#000000",
          color: "#F5F5F7",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px 16px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "480px",
            borderRadius: "24px",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            backgroundColor: "#0B0B0D",
            padding: "28px",
            boxSizing: "border-box",
          }}
        >
          <p
            dir="ltr"
            style={{
              margin: 0,
              fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              fontSize: "11px",
              letterSpacing: "0.16em",
              textTransform: "uppercase",
              color: "#8E8E93",
            }}
          >
            Raim · System Recovery
          </p>

          <h1
            style={{
              margin: "8px 0 12px",
              fontSize: "20px",
              fontWeight: 600,
              lineHeight: 1.35,
              color: "#F5F5F7",
            }}
          >
            حصل خطأ مفاجئ في تحميل التطبيق
          </h1>

          <p
            dir="rtl"
            lang="ar"
            style={{
              margin: "0 0 10px",
              fontSize: "14px",
              lineHeight: 1.7,
              color: "#A1A1A6",
            }}
          >
            جرب تعيد تحميل الصفحة. لو المشكلة لسه موجودة، اعمل مسح للبيانات المحلية في المتصفح وهترجع المنصة تفتح طبيعي.
          </p>

          <p
            dir="ltr"
            lang="en"
            style={{
              margin: "0 0 20px",
              fontSize: "12.5px",
              lineHeight: 1.6,
              color: "#8E8E93",
              textAlign: "left",
            }}
          >
            A critical application error occurred. Reload the page, or reset
            local data to restore a clean session.
          </p>

          {error?.digest && (
            <div
              dir="ltr"
              translate="no"
              style={{
                marginBottom: "20px",
                padding: "8px 12px",
                borderRadius: "10px",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                backgroundColor: "rgba(255, 255, 255, 0.04)",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
                fontSize: "11px",
                color: "#8E8E93",
              }}
            >
              Ref: {error.digest}
            </div>
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "10px",
            }}
          >
            <button
              type="button"
              onClick={handleReload}
              style={{
                flex: "1 1 150px",
                height: "40px",
                borderRadius: "9999px",
                border: "none",
                backgroundColor: "#F5F5F7",
                color: "#000000",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
                padding: "0 18px",
              }}
            >
              إعادة التحميل · Reload
            </button>

            <button
              type="button"
              onClick={handleResetLocalData}
              style={{
                flex: "1 1 170px",
                height: "40px",
                borderRadius: "9999px",
                border: "1px solid rgba(255, 255, 255, 0.22)",
                backgroundColor: "transparent",
                color: "#F5F5F7",
                fontSize: "12.5px",
                fontWeight: 500,
                cursor: "pointer",
                padding: "0 16px",
              }}
            >
              مسح البيانات · Reset Local Data
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
