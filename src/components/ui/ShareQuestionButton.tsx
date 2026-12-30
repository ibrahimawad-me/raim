"use client";

import React, { useState } from "react";
import { Check, Share2 } from "lucide-react";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

interface ShareQuestionButtonProps {
  subjectId: string;
  questionId: string;
  questionPreview?: string;
  size?: "sm" | "md";
  className?: string;
}

async function copyToClipboard(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }
}

export function ShareQuestionButton({
  subjectId,
  questionId,
  questionPreview,
  size = "sm",
  className = "",
}: ShareQuestionButtonProps) {
  const { copy, showToast } = useRaim();
  const [copied, setCopied] = useState(false);

  const handleShare = async (event: React.MouseEvent) => {
    event.stopPropagation();
    sound.tick();

    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const url = `${origin}/subjects/${subjectId}?tab=practice&q=${encodeURIComponent(
      questionId
    )}`;

    const isCoarsePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;

    if (
      isCoarsePointer &&
      typeof navigator !== "undefined" &&
      typeof navigator.share === "function"
    ) {
      try {
        await navigator.share({
          title: `Raim · ${questionId}`,
          text: questionPreview
            ? `${questionPreview.slice(0, 120)}${questionPreview.length > 120 ? "…" : ""}`
            : undefined,
          url,
        });
        return;
      } catch {
        // User cancelled or share failed -> fall through cleanly to clipboard copy
      }
    }

    await copyToClipboard(url);
    setCopied(true);
    showToast(copy.sharing.linkCopiedToast);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const sizeClass =
    size === "md"
      ? "h-8 w-8 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]"
      : "h-7 w-7 rounded-lg bg-[var(--surface-subtle)]";

  return (
    <button
      type="button"
      onClick={handleShare}
      aria-label={copy.sharing.shareQuestion}
      title={copy.sharing.shareQuestion}
      className={`inline-flex shrink-0 items-center justify-center transition-colors duration-200 active:scale-[0.985] cursor-pointer ${sizeClass} ${
        copied
          ? "text-[var(--status-correct)] border-[var(--status-correct-border)] bg-[var(--status-correct-bg)]"
          : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
      } ${className}`}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" strokeWidth={1.8} />
      ) : (
        <Share2 className="h-3.5 w-3.5" strokeWidth={1.6} />
      )}
    </button>
  );
}
