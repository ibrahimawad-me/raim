"use client";

import React from "react";
import { ClipboardCheck, Code2, Layers } from "lucide-react";

interface PlaceholderTabProps {
  kind: "banks" | "mistakes" | "practical";
  title: string;
  body: string;
  stepLabel: string;
}

export function PlaceholderTab({
  kind,
  title,
  body,
  stepLabel,
}: PlaceholderTabProps) {
  const Icon =
    kind === "banks"
      ? ClipboardCheck
      : kind === "mistakes"
        ? Layers
        : Code2;

  return (
    <div className="surface-card rounded-2xl p-8 sm:p-12 text-center">
      <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-secondary)]">
        <Icon className="h-5 w-5" strokeWidth={1.6} />
      </div>

      <p className="mt-4 inline-flex items-center rounded-full bg-[var(--surface-subtle)] px-3 py-1 text-[11.5px] font-medium text-[var(--text-tertiary)]">
        {stepLabel}
      </p>

      <h2 className="mt-3 text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal">
        {title}
      </h2>

      <p className="mx-auto mt-2.5 max-w-[56ch] text-[14.5px] leading-[1.7] text-[var(--text-secondary)]">
        {body}
      </p>
    </div>
  );
}
