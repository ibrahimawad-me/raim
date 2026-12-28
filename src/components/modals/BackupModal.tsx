"use client";

import React, { useEffect, useRef, useState } from "react";
import { Download, HardDrive, Trash2, Upload, X } from "lucide-react";
import { useRaim } from "@/lib/providers";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { getSubjectById } from "@/content/registry";

export function BackupModal() {
  const {
    backupModalOpen,
    closeBackupModal,
    copy,
    state,
    masteryStore,
    exportBackupJson,
    importBackupJson,
    resetAllData,
    showToast,
  } = useRaim();

  const [confirmReset, setConfirmReset] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!backupModalOpen) return;
    setConfirmReset(false);
    setImportError(null);
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") closeBackupModal();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [backupModalOpen, closeBackupModal]);

  if (!backupModalOpen) return null;

  const lastSubject = getSubjectById(state.lastVisited.subjectId);
  const trackedSubjects = new Set([
    ...Object.keys(state.progress),
    ...Object.keys(masteryStore.subjects),
  ]).size;
  const totalReadLessons = Object.values(state.progress).reduce(
    (sum, entry) => sum + (entry.completedLessonIds?.length ?? 0),
    0
  );

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `raim-backup-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(copy.backup.exportToast);
  };

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportError(null);

    try {
      const text = await file.text();
      const result = importBackupJson(text);
      if (result.ok) {
        showToast(copy.backup.importSuccessToast);
        closeBackupModal();
      } else {
        setImportError(copy.backup.importErrorMsg);
      }
    } catch {
      setImportError(copy.backup.importErrorMsg);
    }
  };

  const handleConfirmReset = () => {
    resetAllData();
    setConfirmReset(false);
    showToast(copy.backup.resetDoneToast);
  };

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-modal-title"
        className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
        onClick={closeBackupModal}
      >
        <div
          className="relative overflow-hidden w-full max-w-md rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/70"
          onClick={(e) => e.stopPropagation()}
        >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--surface-subtle)] text-[var(--text-primary)]">
              <HardDrive className="h-4 w-4" strokeWidth={1.6} />
            </span>
            <h2
              id="backup-modal-title"
              className="text-[16px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.02em] rtl:tracking-normal"
            >
              {copy.backup.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={closeBackupModal}
            aria-label={copy.backup.close}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors duration-200 cursor-pointer"
          >
            <X className="h-4 w-4" strokeWidth={1.6} />
          </button>
        </div>

        <p className="mt-3 text-[13.5px] leading-[1.65] text-[var(--text-secondary)]">
          {copy.backup.subtitle}
        </p>

        {/* Local Storage Summary */}
        <div className="mt-4 rounded-xl bg-[var(--surface-subtle)] p-4 space-y-2 text-[13px]">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>{copy.backup.storedItems}</span>
            <span
              dir="ltr"
              className="font-mono text-xs text-[var(--text-primary)] tabular-nums"
            >
              v{state.version}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>{copy.backup.lastSubject}</span>
            <span
              dir="ltr"
              className="font-mono text-xs text-[var(--text-primary)] tabular-nums"
            >
              {lastSubject?.code ?? state.lastVisited.subjectId}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>{copy.backup.trackedSubjects}</span>
            <span
              dir="ltr"
              className="font-mono text-xs text-[var(--text-primary)] tabular-nums"
            >
              {trackedSubjects}
            </span>
          </div>
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>{copy.backup.savedLessons}</span>
            <span
              dir="ltr"
              className="font-mono text-xs text-[var(--text-primary)] tabular-nums"
            >
              {totalReadLessons}
            </span>
          </div>
        </div>

        {/* Export & Import Actions */}
        <div className="mt-5 space-y-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] text-[var(--btn-primary-fg)] text-[13px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
          >
            <Download className="h-4 w-4" strokeWidth={1.6} />
            <span>{copy.backup.exportBtn}</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-strong)] hover:bg-[var(--surface-elevated)] text-[var(--text-primary)] text-[13px] font-medium transition-colors active:scale-[0.985] cursor-pointer"
          >
            <Upload className="h-4 w-4" strokeWidth={1.6} />
            <span>{copy.backup.importBtn}</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          {importError && (
            <p className="rounded-xl bg-[var(--status-wrong-bg)] border border-[var(--status-wrong-border)] px-3.5 py-2.5 text-[12.5px] text-[var(--status-wrong)]">
              {importError}
            </p>
          )}
        </div>

        {/* In-App 2-Step Reset Confirmation */}
        <div className="mt-5 pt-4 border-t border-[var(--border-hairline)]">
          {!confirmReset ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-[12.5px] text-[var(--text-secondary)]">
                {copy.backup.resetLabel}
              </span>
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[var(--status-wrong-bg)] border border-[var(--status-wrong-border)] px-3 text-[12px] font-medium text-[var(--status-wrong)] transition-opacity hover:opacity-90 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>{copy.backup.resetBtn}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-3 rounded-xl bg-[var(--status-wrong-bg)] border border-[var(--status-wrong-border)] p-3.5">
              <p className="text-[12.5px] font-medium text-[var(--status-wrong)]">
                {copy.backup.resetConfirmPrompt}
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="h-8 rounded-lg bg-[var(--surface-elevated)] border border-[var(--border-hairline)] px-3 text-[12px] font-medium text-[var(--text-primary)] cursor-pointer"
                >
                  {copy.backup.resetCancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="h-8 rounded-lg bg-[var(--status-wrong)] px-3 text-[12px] font-medium text-white cursor-pointer"
                >
                  {copy.backup.resetConfirmBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </ModalPortal>
  );
}
