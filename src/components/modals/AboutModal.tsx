"use client";

import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Check,
  Copy,
  Linkedin,
  Mail,
  MessageCircle,
  X,
} from "lucide-react";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";

const FOUNDER_LINKEDIN_URL = "https://www.linkedin.com/in/ibrahim-awad-cs";
const FOUNDER_LINKEDIN_DISPLAY = "linkedin.com/in/ibrahim-awad-cs";
const FOUNDER_EMAIL = "ibrahimawad.me@gmail.com";
const FOUNDER_WHATSAPP_URL = "https://wa.me/201092756590";
const FOUNDER_WHATSAPP_DISPLAY = "+20 109 275 6590";

export function AboutModal() {
  const { aboutModalOpen, closeAboutModal, copy, uiLang, showToast } = useRaim();
  const [emailCopied, setEmailCopied] = useState(false);

  useEffect(() => {
    if (!aboutModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAboutModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [aboutModalOpen, closeAboutModal]);

  if (!aboutModalOpen) return null;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(FOUNDER_EMAIL);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = FOUNDER_EMAIL;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setEmailCopied(true);
    showToast(copy.about.emailCopiedToast);
    window.setTimeout(() => setEmailCopied(false), 1800);
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
        onClick={closeAboutModal}
      >
        <div
          className="relative z-10 w-full max-w-lg overflow-hidden rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/70"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-center justify-between gap-4">
          <span
            className={`text-[11.5px] font-medium text-[var(--text-tertiary)] ${
              uiLang === "ar"
                ? "tracking-normal"
                : "font-mono uppercase tracking-[0.14em]"
            }`}
          >
            {copy.about.eyebrow}
          </span>
          <button
            type="button"
            onClick={closeAboutModal}
            aria-label={copy.about.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/60 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <div className="mt-5">
          <h2
            id="about-modal-title"
            className="text-[20px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal"
          >
            {copy.about.name}
          </h2>
          <p className="text-[13px] text-[var(--text-secondary)] mt-1">
            {copy.about.role}
          </p>
        </div>

        <p className="mt-5 text-[14px] leading-[1.7] text-[var(--text-secondary)]">
          {copy.about.body}
        </p>

        {/* Direct Channels Recessed Well Tray (Concentric 14px -> 10px) */}
        <div className="mt-6">
          <p
            className={`mb-2 text-[11px] font-medium text-[var(--text-tertiary)] ${
              uiLang === "ar"
                ? "tracking-normal"
                : "font-mono text-[10.5px] uppercase tracking-[0.16em]"
            }`}
          >
            {copy.about.directChannelsTitle}
          </p>

          <div className="rounded-[14px] recessed-well p-1.5 divide-y divide-[var(--border-hairline)]">
            {/* 1. LinkedIn */}
            <a
              href={FOUNDER_LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-[13px] hover:bg-[var(--surface-elevated)]/70 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99]"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Linkedin
                  className="h-4 w-4 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
                  strokeWidth={1.6}
                />
                <span className="text-[12px] font-medium text-[var(--text-secondary)] shrink-0">
                  {copy.about.linkedinLabel}
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-[12px] text-[var(--text-primary)] truncate"
                >
                  {FOUNDER_LINKEDIN_DISPLAY}
                </span>
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors rtl:-scale-x-100"
                strokeWidth={1.6}
              />
            </a>

            {/* 2. Email + 1-Click Copy */}
            <div className="flex items-center justify-between gap-2 rounded-[10px] px-3 py-2 text-[13px] hover:bg-[var(--surface-elevated)]/70 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]">
              <a
                href={`mailto:${FOUNDER_EMAIL}`}
                className="group flex items-center gap-2.5 min-w-0 flex-1 py-0.5"
              >
                <Mail
                  className="h-4 w-4 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
                  strokeWidth={1.6}
                />
                <span className="text-[12px] font-medium text-[var(--text-secondary)] shrink-0">
                  {copy.about.emailLabel}
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-[12px] text-[var(--text-primary)] truncate"
                >
                  {FOUNDER_EMAIL}
                </span>
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label={
                  emailCopied ? copy.about.copiedEmail : copy.about.copyEmail
                }
                className="inline-flex h-7 shrink-0 items-center gap-1 rounded-[8px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] px-2 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors duration-200 active:scale-[0.985] cursor-pointer"
              >
                {emailCopied ? (
                  <>
                    <Check
                      className="h-3 w-3 text-[var(--status-correct)]"
                      strokeWidth={1.8}
                    />
                    <span className="text-[var(--status-correct)]">
                      {copy.about.copiedEmail}
                    </span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" strokeWidth={1.6} />
                    <span>{copy.about.copyEmail}</span>
                  </>
                )}
              </button>
            </div>

            {/* 3. WhatsApp */}
            <a
              href={FOUNDER_WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between gap-3 rounded-[10px] px-3 py-2.5 text-[13px] hover:bg-[var(--surface-elevated)]/70 transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.99]"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <MessageCircle
                  className="h-4 w-4 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors"
                  strokeWidth={1.6}
                />
                <span className="text-[12px] font-medium text-[var(--text-secondary)] shrink-0">
                  {copy.about.whatsappLabel}
                </span>
                <span
                  dir="ltr"
                  className="font-mono text-[12px] tabular-nums text-[var(--text-primary)] truncate"
                >
                  {FOUNDER_WHATSAPP_DISPLAY}
                </span>
              </span>
              <ArrowUpRight
                className="h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)] group-hover:text-[var(--text-primary)] transition-colors rtl:-scale-x-100"
                strokeWidth={1.6}
              />
            </a>
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            type="button"
            onClick={closeAboutModal}
            className="rounded-full bg-[var(--btn-primary-bg)] px-5 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.985] cursor-pointer"
          >
            {copy.about.close}
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
