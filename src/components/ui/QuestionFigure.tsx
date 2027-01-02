"use client";

import React, { useEffect, useState } from "react";
import { Maximize2, X } from "lucide-react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { useRaim } from "@/lib/providers";
import { sound } from "@/lib/sound";

interface QuestionFigureProps {
  imageUrl?: string;
  imageAlt?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Renders a figure/graph attached to a Question or WrittenProblem.
 * Uses a crisp white backing (`bg-white p-2`) so black-ink math graphs stay
 * razor-sharp in both Dark Mode and Warm Editorial Light Mode, with tap-to-zoom
 * lightbox support on mobile and desktop.
 */
export function QuestionFigure({
  imageUrl,
  imageAlt,
  compact = false,
  className = "",
}: QuestionFigureProps) {
  const { uiLang } = useRaim();
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setZoomed(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomed]);

  if (!imageUrl) return null;

  const altText = imageAlt || "Question figure";
  const zoomLabel =
    uiLang === "ar" ? "اضغط للتكبير" : "Tap to zoom";
  const closeLabel =
    uiLang === "ar" ? "إغلاق التكبير" : "Close zoom view";

  return (
    <>
      <div
        dir="ltr"
        className={`relative w-full max-w-full overflow-hidden ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            sound.bloom(true);
            setZoomed(true);
          }}
          aria-label={zoomLabel}
          className="group relative block w-full rounded-xl bg-white p-2 border border-[var(--border-hairline)] hover:border-[var(--border-strong)] transition-colors cursor-zoom-in overflow-hidden"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={altText}
            loading="lazy"
            decoding="async"
            className={`${
              compact ? "max-h-56" : "max-h-72"
            } w-auto max-w-full mx-auto rounded-lg object-contain select-none`}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute end-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-black/72 px-2 py-0.5 text-[10.5px] font-medium text-white opacity-85 group-hover:opacity-100 transition-opacity"
          >
            <Maximize2 className="h-3 w-3" strokeWidth={1.7} />
            <span className="hidden sm:inline">{zoomLabel}</span>
          </span>
        </button>
      </div>

      {zoomed && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={altText}
            className="fixed inset-0 z-[110] flex items-center justify-center p-3 sm:p-6 bg-black/75 backdrop-blur-sm no-print"
            onClick={() => {
              sound.bloom(false);
              setZoomed(false);
            }}
          >
            <div
              className="relative w-full max-w-4xl max-h-[90dvh] rounded-2xl bg-white p-3 sm:p-5 shadow-2xl overflow-auto flex flex-col items-center"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => {
                  sound.bloom(false);
                  setZoomed(false);
                }}
                aria-label={closeLabel}
                className="sticky top-0 self-end z-10 inline-flex h-9 w-9 items-center justify-center rounded-full bg-black/80 text-white hover:bg-black transition-colors cursor-pointer"
              >
                <X className="h-4.5 w-4.5" strokeWidth={1.8} />
              </button>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl}
                alt={altText}
                className="max-w-full max-h-[78dvh] w-auto h-auto object-contain rounded-lg -mt-4"
              />
            </div>
          </div>
        </ModalPortal>
      )}
    </>
  );
}
