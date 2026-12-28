"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ShieldCheck, UserPlus, X } from "lucide-react";
import { SpecularCard } from "@/components/ui/SpecularCard";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useRaim } from "@/lib/providers";

interface LeaderboardEntry {
  id: string;
  name: string;
  handle?: string;
  score: number;
  solved: number;
  bestStreak: number;
  isCurrentUser?: boolean;
}

const SAMPLE_ENTRIES: LeaderboardEntry[] = [
  {
    id: "sample-1",
    name: "Ibrahim Awad",
    handle: "@raim",
    score: 1480,
    solved: 142,
    bestStreak: 14,
  },
  {
    id: "sample-2",
    name: "Youssef K.",
    score: 1310,
    solved: 126,
    bestStreak: 11,
  },
  {
    id: "sample-3",
    name: "Mariam S.",
    score: 1245,
    solved: 118,
    bestStreak: 9,
  },
  {
    id: "sample-4",
    name: "Omar H.",
    score: 1120,
    solved: 104,
    bestStreak: 8,
  },
];

export default function LeaderboardPage() {
  const {
    uiLang,
    copy,
    state,
    masteryStore,
    setDisplayName,
    showToast,
  } = useRaim();

  const [joinOpen, setJoinOpen] = useState(false);
  const [nameInput, setNameInput] = useState("");

  useEffect(() => {
    if (!joinOpen) return;
    setNameInput(state.displayName ?? "");
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setJoinOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [joinOpen, state.displayName]);

  // Compute user's own local stats live from raim:mastery:v1
  const localStats = useMemo(() => {
    let solved = 0;
    let mastered = 0;
    let practicalSolved = 0;
    let bestStreak = 0;

    for (const subj of Object.values(masteryStore.subjects)) {
      const records = Object.values(subj.questions);
      solved += records.length;
      mastered += records.filter((r) => r.mastery === "mastered").length;
      practicalSolved += subj.solvedPracticalIds.length;
      if (subj.bestStreak > bestStreak) bestStreak = subj.bestStreak;
    }

    const score = mastered * 15 + solved * 5 + practicalSolved * 40;
    return { solved: solved + practicalSolved, score, bestStreak };
  }, [masteryStore]);

  const rankedEntries = useMemo(() => {
    const localRow: LeaderboardEntry = {
      id: "local-you",
      name: state.displayName ?? copy.leaderboardPage.defaultLocalName,
      score: localStats.score,
      solved: localStats.solved,
      bestStreak: localStats.bestStreak,
      isCurrentUser: true,
    };

    return [...SAMPLE_ENTRIES, localRow].sort((a, b) => b.score - a.score);
  }, [state.displayName, copy.leaderboardPage.defaultLocalName, localStats]);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setDisplayName(nameInput);
    setJoinOpen(false);
    showToast(copy.leaderboardPage.nameSavedToast);
  };

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p
            className={`text-[11.5px] font-medium text-[var(--text-tertiary)] ${
              uiLang === "ar"
                ? "tracking-normal"
                : "font-mono uppercase tracking-[0.14em]"
            }`}
          >
            {copy.leaderboardPage.eyebrow}
          </p>
          <h1 className="mt-1.5 text-[26px] sm:text-[32px] font-semibold text-[var(--text-primary)] ltr:tracking-[-0.025em] rtl:tracking-normal">
            {copy.leaderboardPage.title}
          </h1>
          <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--text-secondary)]">
            {copy.leaderboardPage.subtitle}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setJoinOpen(true)}
          className="inline-flex h-10 shrink-0 self-start sm:self-end items-center gap-2 rounded-full bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-5 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
        >
          <UserPlus className="h-4 w-4" strokeWidth={1.6} />
          <span>
            {state.displayName
              ? copy.leaderboardPage.editNameBtn
              : copy.leaderboardPage.joinBtn}
          </span>
        </button>
      </div>

      {/* Zero-PII Privacy Notice Banner */}
      <div className="surface-card rounded-2xl p-4 sm:p-5 flex items-start gap-3 text-[13px] leading-[1.65] text-[var(--text-secondary)]">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]"
          strokeWidth={1.6}
        />
        <span>{copy.leaderboardPage.privacyBanner}</span>
      </div>

      {/* Ranked Standings Table */}
      <SpecularCard className="rounded-[22px] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px]">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] bg-[var(--surface-subtle)]/50 text-[12px] text-[var(--text-tertiary)]">
                <th className="py-3.5 px-5 text-start font-medium">
                  {copy.leaderboardPage.colRank}
                </th>
                <th className="py-3.5 px-5 text-start font-medium">
                  {copy.leaderboardPage.colStudent}
                </th>
                <th className="py-3.5 px-5 text-start font-medium">
                  {copy.leaderboardPage.colScore}
                </th>
                <th className="py-3.5 px-5 text-start font-medium">
                  {copy.leaderboardPage.colSolved}
                </th>
                <th className="py-3.5 px-5 text-start font-medium">
                  {copy.leaderboardPage.colStreak}
                </th>
                <th className="py-3.5 px-5 text-end font-medium">
                  {copy.leaderboardPage.colStatus}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-hairline)]">
              {rankedEntries.map((entry, idx) => (
                <tr
                  key={entry.id}
                  className={
                    entry.isCurrentUser ? "bg-[var(--accent-soft)]/50" : ""
                  }
                >
                  <td className="py-4 px-5 text-start">
                    <span
                      dir="ltr"
                      className="font-mono font-semibold tabular-nums text-[var(--text-secondary)]"
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-start">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--text-primary)]">
                        <bdi>{entry.name}</bdi>
                      </span>
                      {entry.handle && (
                        <span
                          dir="ltr"
                          className="font-mono text-[11.5px] text-[var(--text-tertiary)]"
                        >
                          {entry.handle}
                        </span>
                      )}
                      {entry.isCurrentUser && (
                        <span className="rounded-full bg-[var(--accent-soft)] border border-[var(--accent-border)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--accent)]">
                          {copy.leaderboardPage.youBadge}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-4 px-5 text-start">
                    <span
                      dir="ltr"
                      className={`font-mono font-semibold tabular-nums ${
                        idx === 0
                          ? "text-[var(--accent)]"
                          : "text-[var(--text-primary)]"
                      }`}
                    >
                      {entry.score.toLocaleString("en-US")}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-start">
                    <span
                      dir="ltr"
                      className="font-mono tabular-nums text-[var(--text-secondary)]"
                    >
                      {entry.solved}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-start">
                    <span
                      dir="ltr"
                      className="font-mono font-medium tabular-nums text-[var(--status-correct)]"
                    >
                      {entry.bestStreak}
                    </span>
                  </td>
                  <td className="py-4 px-5 text-end">
                    <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {entry.isCurrentUser
                        ? copy.leaderboardPage.localOnlyStatus
                        : copy.leaderboardPage.verifiedStatus}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SpecularCard>

      {/* Join / Edit Display Name Modal (Portaled to document.body) */}
      {joinOpen && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="join-leaderboard-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 dark:bg-black/70 backdrop-blur-md no-print"
            onClick={() => setJoinOpen(false)}
          >
            <form
              onSubmit={handleSaveName}
              className="relative overflow-hidden w-full max-w-md rounded-[24px] surface-card anodized-grain p-6 sm:p-7 shadow-2xl shadow-black/25 dark:shadow-black/70"
              onClick={(e) => e.stopPropagation()}
            >
            <div className="flex items-center justify-between gap-3">
              <h2
                id="join-leaderboard-title"
                className="text-[17px] font-semibold text-[var(--text-primary)]"
              >
                {copy.leaderboardPage.modalTitle}
              </h2>
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                aria-label={copy.leaderboardPage.modalCancel}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] cursor-pointer"
              >
                <X className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>

            <p className="mt-3 text-[13.5px] leading-[1.65] text-[var(--text-secondary)]">
              {copy.leaderboardPage.modalBody}
            </p>

            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={copy.leaderboardPage.modalPlaceholder}
              maxLength={40}
              className="mt-4 h-10 w-full rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-hairline)] px-3.5 text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--accent)]"
            />

            <p className="mt-2.5 text-[12px] text-[var(--text-tertiary)]">
              {copy.leaderboardPage.modalPhase2Note}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setJoinOpen(false)}
                className="rounded-xl px-4 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
              >
                {copy.leaderboardPage.modalCancel}
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[var(--btn-primary-bg)] hover:bg-[var(--btn-primary-hover)] px-4 py-2 text-[13px] font-medium text-[var(--btn-primary-fg)] transition-colors active:scale-[0.985] cursor-pointer"
              >
                {copy.leaderboardPage.modalSave}
              </button>
            </div>
          </form>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
