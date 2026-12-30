"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, FunctionSquare, Search, X } from "lucide-react";
import { getFormulaSheet } from "@/data/formulas";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

interface FormulaDrawerProps {
  subjectId: string;
  open: boolean;
  onClose: () => void;
}

export function FormulaDrawer({
  subjectId,
  open,
  onClose,
}: FormulaDrawerProps) {
  const { uiLang, copy } = useRaim();
  const sheet = useMemo(() => getFormulaSheet(subjectId), [subjectId]);
  const [query, setQuery] = useState("");
  const [activeGroup, setActiveGroup] = useState<string>("all");

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActiveGroup("all");
  }, [open, subjectId]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        sound.bloom(false);
        onClose();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const groups = useMemo(() => {
    if (!sheet) return [];
    const seen = new Map<string, string>();
    for (const item of sheet.formulas) {
      if (!seen.has(item.group)) {
        seen.set(item.group, item.groupAr);
      }
    }
    return Array.from(seen.entries()).map(([en, ar]) => ({ en, ar }));
  }, [sheet]);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredConstants = useMemo(() => {
    if (!sheet?.constants?.length) return [];
    if (!normalizedQuery) return sheet.constants;
    return sheet.constants.filter((c) =>
      `${c.symbol} ${c.name} ${c.value} ${c.unit}`
        .toLowerCase()
        .includes(normalizedQuery)
    );
  }, [sheet, normalizedQuery]);

  const filteredFormulas = useMemo(() => {
    if (!sheet) return [];
    return sheet.formulas.filter((item) => {
      if (activeGroup !== "all" && item.group !== activeGroup) return false;
      if (!normalizedQuery) return true;
      const haystack = [
        item.name,
        item.group,
        item.groupAr,
        item.equation,
        item.siUnit ?? "",
        item.trap ?? "",
        ...item.symbols.map((s) => `${s.symbol} ${s.meaning} ${s.unit ?? ""}`),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [sheet, activeGroup, normalizedQuery]);

  if (!open || !sheet) return null;

  const isArUi = uiLang === "ar";
  const drawerTitle = isArUi ? sheet.titleAr : sheet.title;

  return (
    <ModalPortal>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="formula-drawer-title"
        className="fixed inset-0 z-[105] flex justify-end bg-black/15 dark:bg-black/72 backdrop-blur-xs no-print"
        onClick={() => {
          sound.bloom(false);
          onClose();
        }}
      >
        <div
          className="relative z-10 flex h-dvh w-full max-w-[460px] flex-col border-s border-[var(--border-hairline)] bg-[var(--surface-elevated)] shadow-2xl shadow-black/20 dark:shadow-black/75"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4 shrink-0">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  dir="ltr"
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[var(--text-secondary)] tabular-nums"
                >
                  <FunctionSquare className="h-3 w-3" strokeWidth={1.6} />
                  {sheet.code}
                </span>
                <span
                  className={`text-[10.5px] font-medium text-[var(--text-tertiary)] ${
                    isArUi
                      ? "tracking-normal"
                      : "font-mono uppercase tracking-[0.14em]"
                  }`}
                >
                  {copy.formulaDrawer.eyebrow}
                </span>
              </div>
              <h2
                id="formula-drawer-title"
                className="mt-1 text-[16px] font-semibold text-[var(--text-primary)] truncate ltr:tracking-[-0.02em] rtl:tracking-normal"
              >
                {drawerTitle}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => {
                sound.bloom(false);
                onClose();
              }}
              aria-label={copy.formulaDrawer.close}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" strokeWidth={1.6} />
            </button>
          </div>

          {/* Search & Group Filter Bar */}
          <div className="border-b border-[var(--border-hairline)] px-5 py-3.5 space-y-2.5 shrink-0 bg-[var(--surface-subtle)]/25">
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-tertiary)]"
                strokeWidth={1.6}
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={copy.formulaDrawer.searchPlaceholder}
                className="h-9 w-full rounded-[10px] border border-[var(--border-hairline)] bg-[var(--surface-elevated)] ps-9 pe-8 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:outline-none focus:border-[var(--border-strong)]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear"
                  className="absolute end-2 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="h-3 w-3" strokeWidth={1.6} />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => {
                  sound.tick();
                  setActiveGroup("all");
                }}
                className={`h-7 shrink-0 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                  activeGroup === "all"
                    ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                    : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                }`}
              >
                {copy.formulaDrawer.allGroups}
              </button>
              {groups.map((grp) => {
                const selected = activeGroup === grp.en;
                return (
                  <button
                    key={grp.en}
                    type="button"
                    onClick={() => {
                      sound.tick();
                      setActiveGroup(grp.en);
                    }}
                    className={`h-7 shrink-0 rounded-full border px-2.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                      selected
                        ? "border-[var(--btn-primary-bg)] bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)]"
                        : "border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    {isArUi ? grp.ar : grp.en}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scrollable Reference Body */}
          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {/* Key Physical Constants Grid */}
            {filteredConstants.length > 0 && activeGroup === "all" && (
              <section className="rounded-[14px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/40 p-3.5 space-y-2.5">
                <h3 className="text-[11px] font-semibold text-[var(--text-tertiary)] ltr:font-mono ltr:uppercase ltr:tracking-[0.12em]">
                  {copy.formulaDrawer.constantsTitle}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredConstants.map((c) => (
                    <div
                      key={c.symbol}
                      dir="ltr"
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2.5 py-1.5 text-[11.5px]"
                    >
                      <span className="font-mono font-semibold text-[var(--text-primary)] shrink-0">
                        {c.symbol}
                      </span>
                      <span className="font-mono text-[var(--text-secondary)] tabular-nums truncate">
                        {c.value}{" "}
                        <span className="text-[var(--text-tertiary)]">
                          {c.unit}
                        </span>
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Formula Cards */}
            {filteredFormulas.length > 0 ? (
              <div className="space-y-3">
                {filteredFormulas.map((item) => (
                  <article
                    key={item.id}
                    className="rounded-[15px] border border-[var(--border-hairline)] bg-[var(--surface-subtle)]/35 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10.5px] font-medium text-[var(--text-tertiary)]">
                          {isArUi ? item.groupAr : item.group}
                        </span>
                        <h4
                          dir="ltr"
                          className="mt-0.5 text-[13.5px] font-semibold text-[var(--text-primary)] text-left"
                        >
                          {item.name}
                        </h4>
                      </div>

                      {item.siUnit && (
                        <span
                          dir="ltr"
                          className="shrink-0 rounded-full border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[var(--text-secondary)] tabular-nums"
                        >
                          {item.siUnit}
                        </span>
                      )}
                    </div>

                    {/* Recessed Equation Strip */}
                    <div
                      dir="ltr"
                      className="overflow-x-auto rounded-[10px] recessed-well px-3.5 py-2.5 font-mono text-[12.5px] font-medium leading-[1.6] text-[var(--text-primary)] text-left"
                    >
                      {item.equation}
                    </div>

                    {/* Symbol Breakdown */}
                    {item.symbols.length > 0 && (
                      <ul dir="ltr" className="space-y-1 text-left">
                        {item.symbols.map((s) => (
                          <li
                            key={`${item.id}-${s.symbol}`}
                            className="flex items-baseline justify-between gap-2 text-[12px]"
                          >
                            <span className="min-w-0 text-[var(--text-secondary)]">
                              <span className="font-mono font-semibold text-[var(--text-primary)] me-1.5">
                                {s.symbol}
                              </span>
                              <span>{s.meaning}</span>
                            </span>
                            {s.unit && (
                              <span className="shrink-0 font-mono text-[10.5px] text-[var(--text-tertiary)]">
                                {s.unit}
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}

                    {/* Sign / Unit Trap Footnote */}
                    {item.trap && (
                      <div
                        dir="ltr"
                        className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-elevated)]/85 px-3 py-2 text-[11.5px] leading-[1.55] text-[var(--text-secondary)] text-left"
                      >
                        <AlertTriangle
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--text-tertiary)]"
                          strokeWidth={1.6}
                        />
                        <span>
                          <strong className="font-semibold text-[var(--text-primary)] me-1">
                            {copy.formulaDrawer.trapLabel}:
                          </strong>
                          {item.trap}
                        </span>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center text-[13px] text-[var(--text-secondary)]">
                {copy.formulaDrawer.noResults}
              </div>
            )}
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}
