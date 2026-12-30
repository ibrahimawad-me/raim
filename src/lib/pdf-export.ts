import type {
  ExamNightSheet,
  LearnBlock,
  Lecture,
  Subject,
} from "@/types/curriculum";
import type { UiCopy } from "@/lib/i18n";

const A4_WIDTH_PX = 794; // 210mm @ 96 DPI
const A4_HEIGHT_PX = 1123; // 297mm @ 96 DPI
const PAD_X = 56; // ~14.8mm horizontal margin
const PAD_Y = 52; // ~13.8mm vertical margin
const CONTENT_WIDTH_PX = A4_WIDTH_PX - PAD_X * 2; // 682px
const RUNNING_HEADER_H = 34;
const RUNNING_FOOTER_H = 34;
const BODY_MAX_H =
  A4_HEIGHT_PX - PAD_Y * 2 - RUNNING_HEADER_H - RUNNING_FOOTER_H; // 951px
const CAPTURE_SCALE = 2;

const ARABIC_RE = /[\u0600-\u06FF]/;
const LATIN_RE = /[A-Za-z]/;

const LATIN_FONT =
  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const ARABIC_FONT =
  '"IBM Plex Sans Arabic", -apple-system, "SF Arabic", Tahoma, sans-serif';
const MONO_FONT =
  '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Formats inline backtick segments (`code`) and **bold** terms cleanly while
 * keeping Arabic text in proportional Arabic font and isolating English terms
 * with dir="ltr" so bidi punctuation never breaks in Masri RTL PDFs.
 */
function formatInlineRichHtml(text: string): string {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts
    .map((part) => {
      if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
        const inner = part.slice(1, -1);
        const isAr = ARABIC_RE.test(inner);
        if (isAr) {
          return `<strong dir="rtl" style="font-family:${ARABIC_FONT};color:#111111;">${escapeHtml(inner)}</strong>`;
        }
        return `<code dir="ltr" style="display:inline-block;padding:1px 5px;margin:0 1px;border-radius:4px;background:#f4f4f5;border:1px solid #d4d4d8;font-family:${MONO_FONT};font-size:0.88em;font-weight:500;color:#111111;">${escapeHtml(inner)}</code>`;
      }
      if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
        const inner = part.slice(2, -2);
        const isEnglishTerm = LATIN_RE.test(inner) && !ARABIC_RE.test(inner);
        if (isEnglishTerm) {
          return `<strong dir="ltr" style="display:inline-block;font-family:${LATIN_FONT};font-weight:700;color:#111111;">${escapeHtml(inner)}</strong>`;
        }
        return `<strong style="font-weight:700;color:#111111;">${escapeHtml(inner)}</strong>`;
      }
      return escapeHtml(part);
    })
    .join("");
}

function sanitizeFileSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

interface PdfRenderEntry {
  el: HTMLElement;
  keepWithNext?: boolean;
}

interface PageDescriptor {
  kind: "blocks" | "slice";
  blocks?: HTMLElement[];
  sliceCanvas?: HTMLCanvasElement;
}

function createOffscreenHost(): HTMLDivElement {
  const host = document.createElement("div");
  host.className = "raim-pdf-root";
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `
    position: fixed;
    top: 0;
    left: -14000px;
    width: ${A4_WIDTH_PX}px;
    background: #ffffff;
    color: #111111;
    opacity: 1;
    pointer-events: none;
    z-index: -1;
    -webkit-font-smoothing: antialiased;
  `;

  const styleEl = document.createElement("style");
  styleEl.textContent = `
    .raim-pdf-root, .raim-pdf-root * {
      box-sizing: border-box;
      box-shadow: none !important;
      text-shadow: none !important;
    }
    .raim-pdf-root .katex,
    .raim-pdf-root .katex * {
      color: #111111 !important;
      border-color: #111111 !important;
    }
    .raim-pdf-root .katex-display {
      margin: 0 !important;
    }
  `;
  host.appendChild(styleEl);
  document.body.appendChild(host);
  return host;
}

function buildRunningHeaderHtml(leftLabel: string, rightLabel: string): string {
  return `
    <div dir="ltr" style="height:${RUNNING_HEADER_H}px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;border-bottom:1px solid #d4d4d8;padding-bottom:8px;margin-bottom:10px;font-family:${LATIN_FONT};font-size:10px;color:#666666;">
      <span style="font-family:${MONO_FONT};font-weight:600;letter-spacing:0.06em;color:#333333;white-space:nowrap;">${escapeHtml(leftLabel)}</span>
      <span dir="auto" style="unicode-bidi:plaintext;color:#666666;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:440px;">${escapeHtml(rightLabel)}</span>
    </div>
  `;
}

function buildRunningFooterHtml(
  courseCode: string,
  docKind: string,
  pageNumber: number,
  totalPages: number
): string {
  return `
    <div dir="ltr" style="height:${RUNNING_FOOTER_H}px;display:flex;align-items:flex-end;justify-content:space-between;gap:12px;border-top:1px solid #d4d4d8;padding-top:8px;margin-top:10px;font-family:${LATIN_FONT};font-size:10px;color:#666666;">
      <span><strong style="color:#111111;">Raim</strong> · ${escapeHtml(courseCode)} · ${escapeHtml(docKind)}</span>
      <span style="font-family:${MONO_FONT};font-variant-numeric:tabular-nums;color:#444444;">Page ${pageNumber} of ${totalPages}</span>
    </div>
  `;
}

/**
 * Paginates atomic white-paper blocks onto crisp Retina A4 pages using
 * html2canvas-pro + jsPDF, slicing any single oversized block cleanly as a fallback.
 */
async function renderEntriesToPdf(params: {
  host: HTMLDivElement;
  entries: PdfRenderEntry[];
  runningLeft: string;
  runningRight: string;
  courseCode: string;
  docKind: string;
  filename: string;
}): Promise<string> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
    import("html2canvas-pro"),
    import("jspdf"),
  ]);

  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    await document.fonts.ready;
  }

  const measureWrap = document.createElement("div");
  measureWrap.style.cssText = `
    width: ${CONTENT_WIDTH_PX}px;
    background: #ffffff;
    color: #111111;
    display: flex;
    flex-direction: column;
  `;
  params.host.appendChild(measureWrap);

  const measured: Array<{
    el: HTMLElement;
    height: number;
    keepWithNext: boolean;
  }> = [];

  for (const entry of params.entries) {
    measureWrap.appendChild(entry.el);
    const rect = entry.el.getBoundingClientRect();
    const cs = window.getComputedStyle(entry.el);
    const mt = parseFloat(cs.marginTop) || 0;
    const mb = parseFloat(cs.marginBottom) || 0;
    measured.push({
      el: entry.el,
      height: Math.ceil(rect.height + mt + mb),
      keepWithNext: Boolean(entry.keepWithNext),
    });
  }

  const pages: PageDescriptor[] = [];
  let currentBlocks: HTMLElement[] = [];
  let usedH = 0;

  const flushCurrentBlocks = () => {
    if (currentBlocks.length > 0) {
      pages.push({ kind: "blocks", blocks: currentBlocks });
      currentBlocks = [];
      usedH = 0;
    }
  };

  for (let i = 0; i < measured.length; i++) {
    const item = measured[i];
    const next = measured[i + 1];

    // Fallback for a single block taller than an entire A4 body area
    if (item.height > BODY_MAX_H - 12) {
      flushCurrentBlocks();

      const soloWrap = document.createElement("div");
      soloWrap.style.cssText = `
        width: ${CONTENT_WIDTH_PX}px;
        background: #ffffff;
        color: #111111;
        padding: 2px 0;
      `;
      soloWrap.appendChild(item.el);
      params.host.appendChild(soloWrap);

      const tallCanvas = await html2canvas(soloWrap, {
        scale: CAPTURE_SCALE,
        backgroundColor: "#ffffff",
        logging: false,
        useCORS: true,
      });
      params.host.removeChild(soloWrap);

      const sliceHeightPx = Math.floor((BODY_MAX_H - 16) * CAPTURE_SCALE);
      let offsetY = 0;
      while (offsetY < tallCanvas.height) {
        const chunkH = Math.min(sliceHeightPx, tallCanvas.height - offsetY);
        const chunkCanvas = document.createElement("canvas");
        chunkCanvas.width = tallCanvas.width;
        chunkCanvas.height = chunkH;
        const ctx = chunkCanvas.getContext("2d");
        if (ctx) {
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, chunkCanvas.width, chunkCanvas.height);
          ctx.drawImage(
            tallCanvas,
            0,
            offsetY,
            tallCanvas.width,
            chunkH,
            0,
            0,
            tallCanvas.width,
            chunkH
          );
        }
        pages.push({ kind: "slice", sliceCanvas: chunkCanvas });
        offsetY += chunkH;
      }
      continue;
    }

    const neededH =
      item.keepWithNext && next && item.height + next.height <= BODY_MAX_H - 8
        ? item.height + next.height
        : item.height;

    if (currentBlocks.length > 0 && usedH + neededH > BODY_MAX_H - 8) {
      flushCurrentBlocks();
    }

    currentBlocks.push(item.el);
    usedH += item.height;
  }
  flushCurrentBlocks();

  if (measureWrap.parentNode === params.host) {
    params.host.removeChild(measureWrap);
  }

  const totalPages = Math.max(1, pages.length);
  const pdf = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
    compress: true,
  });

  for (let pIdx = 0; pIdx < totalPages; pIdx++) {
    const desc = pages[pIdx];
    const pageEl = document.createElement("div");
    pageEl.style.cssText = `
      width: ${A4_WIDTH_PX}px;
      height: ${A4_HEIGHT_PX}px;
      background: #ffffff;
      color: #111111;
      padding: ${PAD_Y}px ${PAD_X}px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      overflow: hidden;
    `;

    const headerWrap = document.createElement("div");
    headerWrap.innerHTML = buildRunningHeaderHtml(
      params.runningLeft,
      params.runningRight
    );

    const bodyWrap = document.createElement("div");
    bodyWrap.style.cssText = `
      flex: 1;
      width: ${CONTENT_WIDTH_PX}px;
      overflow: hidden;
      background: #ffffff;
    `;

    if (desc?.kind === "blocks" && desc.blocks) {
      for (const blk of desc.blocks) {
        bodyWrap.appendChild(blk);
      }
    } else if (desc?.kind === "slice" && desc.sliceCanvas) {
      const img = document.createElement("img");
      img.src = desc.sliceCanvas.toDataURL("image/png");
      img.style.cssText = `width:${CONTENT_WIDTH_PX}px;height:auto;display:block;`;
      bodyWrap.appendChild(img);
      await new Promise<void>((resolve) => {
        if (img.complete) resolve();
        else {
          img.onload = () => resolve();
          img.onerror = () => resolve();
        }
      });
    }

    const footerWrap = document.createElement("div");
    footerWrap.innerHTML = buildRunningFooterHtml(
      params.courseCode,
      params.docKind,
      pIdx + 1,
      totalPages
    );

    pageEl.appendChild(headerWrap);
    pageEl.appendChild(bodyWrap);
    pageEl.appendChild(footerWrap);
    params.host.appendChild(pageEl);

    const pageCanvas = await html2canvas(pageEl, {
      scale: CAPTURE_SCALE,
      width: A4_WIDTH_PX,
      height: A4_HEIGHT_PX,
      windowWidth: A4_WIDTH_PX,
      windowHeight: A4_HEIGHT_PX,
      backgroundColor: "#ffffff",
      logging: false,
      useCORS: true,
    });

    const imgData = pageCanvas.toDataURL("image/png");
    if (pIdx > 0) {
      pdf.addPage("a4", "portrait");
    }
    pdf.addImage(imgData, "PNG", 0, 0, 210, 297, undefined, "FAST");
    params.host.removeChild(pageEl);
  }

  pdf.save(params.filename);
  return params.filename;
}

function buildCodeSnippetHtml(params: {
  code: string;
  filename?: string;
  caption?: string;
}): string {
  const headerHtml = params.filename
    ? `<div style="padding:6px 12px;border-bottom:1px solid #d4d4d8;background:#e4e4e7;font-family:${MONO_FONT};font-size:10.5px;font-weight:600;color:#333333;">${escapeHtml(params.filename)}</div>`
    : "";
  const captionHtml = params.caption
    ? `<div style="padding:6px 12px;border-top:1px solid #d4d4d8;background:#f4f4f5;font-family:${MONO_FONT};font-size:10.5px;color:#555555;">${escapeHtml(params.caption)}</div>`
    : "";
  return `
    <div dir="ltr" style="margin-top:10px;border:1px solid #d4d4d8;border-radius:8px;overflow:hidden;background:#f4f4f5;text-align:left;">
      ${headerHtml}
      <pre style="margin:0;padding:10px 12px;font-family:${MONO_FONT};font-size:11.5px;line-height:1.58;color:#111111;white-space:pre-wrap;word-break:break-word;overflow-wrap:anywhere;">${escapeHtml(params.code)}</pre>
      ${captionHtml}
    </div>
  `;
}

function buildTableHtml(params: {
  title?: string;
  headers: string[];
  rows: string[][];
  dir: "ltr" | "rtl";
  fontFamily: string;
  isMono?: boolean;
}): string {
  const align = params.dir === "rtl" ? "right" : "left";
  const font = params.isMono ? MONO_FONT : params.fontFamily;
  const titleBar = params.title
    ? `<div style="padding:8px 12px;border-bottom:1px solid #d4d4d8;background:#f4f4f5;font-size:11.5px;font-weight:700;color:#111111;">${escapeHtml(params.title)}</div>`
    : "";

  const ths = params.headers
    .map(
      (h) =>
        `<th style="padding:7px 10px;text-align:${align};font-size:11px;font-weight:700;color:#333333;border-bottom:1px solid #d4d4d8;background:#f4f4f5;">${formatInlineRichHtml(h)}</th>`
    )
    .join("");

  const trs = params.rows
    .map((row, rIdx) => {
      const borderTop = rIdx > 0 ? "border-top:1px solid #e4e4e7;" : "";
      const tds = row
        .map(
          (cell, cIdx) =>
            `<td dir="auto" style="unicode-bidi:plaintext;padding:7px 10px;vertical-align:top;font-size:11.5px;line-height:1.55;color:${cIdx === 0 ? "#111111" : "#333333"};font-weight:${cIdx === 0 ? "600" : "400"};${borderTop}">${params.isMono ? escapeHtml(cell) : formatInlineRichHtml(cell)}</td>`
        )
        .join("");
      return `<tr>${tds}</tr>`;
    })
    .join("");

  return `
    <div dir="${params.dir}" style="margin-top:10px;border:1px solid #d4d4d8;border-radius:8px;overflow:hidden;background:#ffffff;font-family:${font};text-align:${align};">
      ${titleBar}
      <table style="width:100%;border-collapse:collapse;table-layout:auto;">
        <thead><tr>${ths}</tr></thead>
        <tbody>${trs}</tbody>
      </table>
    </div>
  `;
}

/**
 * Exports a complete Learn lecture as a monochrome white-paper academic A4 PDF,
 * automatically expanding ALL workedExample solutions and selfCheck answers,
 * and triggers an immediate `.pdf` file download (zero print dialog).
 */
export async function exportLearnLecturePdf(
  subject: Subject,
  lecture: Lecture,
  copy: UiCopy,
  mode: "en" | "masri" = "en"
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("PDF export is only available in the browser.");
  }

  const katexMod = await import("katex");
  const katex = katexMod.default ?? katexMod;

  const renderKatex = (latex: string, displayMode: boolean): string => {
    try {
      return katex.renderToString(latex, {
        displayMode,
        throwOnError: false,
        strict: "ignore",
      });
    } catch {
      return escapeHtml(latex);
    }
  };

  const isNativeAr = subject.lang === "ar";
  const hasMasriContent = Boolean(
    lecture.masriSummary ||
      (lecture.masriBody && lecture.masriBody.length > 0) ||
      lecture.sections.some((s) => s.masriBody && s.masriBody.length > 0)
  );
  const isMasriMode = mode === "masri" && hasMasriContent;

  const dir: "ltr" | "rtl" = isNativeAr ? "rtl" : "ltr";
  const align: "left" | "right" = isNativeAr ? "right" : "left";
  const fontFamily = isNativeAr ? ARABIC_FONT : LATIN_FONT;
  const headingTracking = isNativeAr ? "0" : "-0.02em";

  const host = createOffscreenHost();

  try {
    const entries: PdfRenderEntry[] = [];

    const makeCard = (
      html: string,
      keepWithNext = false,
      overrideDir?: "ltr" | "rtl"
    ): PdfRenderEntry => {
      const cardDir = overrideDir ?? dir;
      const cardAlign = cardDir === "rtl" ? "right" : "left";
      const cardFont = cardDir === "rtl" ? ARABIC_FONT : LATIN_FONT;
      const el = document.createElement("div");
      el.setAttribute("dir", cardDir);
      el.style.cssText = `
        font-family: ${cardFont};
        text-align: ${cardAlign};
        color: #111111;
        margin-bottom: 12px;
      `;
      el.innerHTML = html;
      return { el, keepWithNext };
    };

    // 1. Academic Title Masthead (Respects active EN | مصري reading mode)
    const subjectTitle =
      isMasriMode || isNativeAr ? subject.titleAr : subject.title;
    const displayLectureTitle = isMasriMode
      ? lecture.masriTitle ?? lecture.title
      : lecture.title;
    const displayLectureSummary = isMasriMode
      ? lecture.masriSummary ?? lecture.summary
      : lecture.summary;
    const minBadge = lecture.estimatedMinutes
      ? ` · ${lecture.estimatedMinutes} min`
      : "";
    const modeTag = isMasriMode ? " · MASRI EDITION" : "";

    entries.push(
      makeCard(
        `
        <div style="padding-bottom:14px;border-bottom:1.5px solid #111111;margin-bottom:4px;">
          <div dir="ltr" style="font-family:${MONO_FONT};font-size:10.5px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#555555;text-align:${isMasriMode ? "right" : align};">
            ${escapeHtml(subject.code)} · LECTURE ${String(lecture.number).padStart(2, "0")}${escapeHtml(minBadge)}${modeTag} · UPDATED ${escapeHtml(lecture.updatedAt)}
          </div>
          <div style="margin-top:4px;font-size:12.5px;font-weight:600;color:#444444;">
            ${escapeHtml(subjectTitle)}
          </div>
          <h1 style="margin:6px 0 0 0;font-size:21px;font-weight:700;line-height:${isMasriMode ? "1.38" : "1.25"};letter-spacing:${isMasriMode ? "0" : headingTracking};color:#111111;">
            ${formatInlineRichHtml(displayLectureTitle)}
          </h1>
          ${
            displayLectureSummary
              ? `<p style="margin:8px 0 0 0;font-size:12.5px;line-height:${isMasriMode ? "1.8" : "1.62"};color:#444444;">${formatInlineRichHtml(displayLectureSummary)}</p>`
              : ""
          }
        </div>
      `,
        true,
        isMasriMode ? "rtl" : dir
      )
    );

    // 1b. Lecture-Level Masri Exam Traps & Narrative Overview when exported in مصري mode
    if (isMasriMode) {
      if (lecture.examTraps && lecture.examTraps.length > 0) {
        const trapsHtml = lecture.examTraps
          .map(
            (trap) =>
              `<li style="margin-bottom:6px;font-size:12.5px;line-height:1.78;color:#111111;">${formatInlineRichHtml(trap)}</li>`
          )
          .join("");
        entries.push(
          makeCard(
            `
            <div style="border:1.5px solid #3f3f46;border-radius:10px;background:#f4f4f5;padding:12px 15px;">
              <div style="font-size:12px;font-weight:700;color:#111111;margin-bottom:6px;">
                أشهر خدع الامتحان · Exam Traps
              </div>
              <ul style="margin:0;padding-right:18px;padding-left:0;">
                ${trapsHtml}
              </ul>
            </div>
          `,
            false,
            "rtl"
          )
        );
      }

      if (lecture.masriBody && lecture.masriBody.length > 0) {
        for (const para of lecture.masriBody) {
          entries.push(
            makeCard(
              `<p style="margin:0;font-size:13px;line-height:1.86;color:#111111;">${formatInlineRichHtml(para)}</p>`,
              false,
              "rtl"
            )
          );
        }
      }
    }

    // 2. Lecture Sections & All Modular Blocks (100% Auto-Expanded!)
    for (const section of lecture.sections) {
      const hasSectionMasri = Boolean(
        isMasriMode && section.masriBody && section.masriBody.length > 0
      );
      const useMasriSectionHeading = Boolean(isMasriMode && section.masriTitle);
      const secDir: "ltr" | "rtl" =
        hasSectionMasri || useMasriSectionHeading ? "rtl" : dir;

      entries.push(
        makeCard(
          `
          <div style="margin-top:6px;padding-top:8px;border-top:1px solid #e4e4e7;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span dir="ltr" style="display:inline-block;padding:1px 7px;border-radius:5px;background:#f4f4f5;border:1px solid #d4d4d8;font-family:${MONO_FONT};font-size:10.5px;font-weight:600;color:#333333;">
                ${escapeHtml(section.number)}
              </span>
              <span style="font-size:15.5px;font-weight:700;line-height:${secDir === "rtl" ? "1.42" : "1.3"};letter-spacing:${secDir === "rtl" ? "0" : headingTracking};color:#111111;">
                ${formatInlineRichHtml(useMasriSectionHeading && section.masriTitle ? section.masriTitle : section.title)}
              </span>
            </div>
            ${
              hasSectionMasri
                ? (section.masriBody ?? [])
                    .map(
                      (para) =>
                        `<p style="margin:8px 0 0 0;font-size:13px;line-height:1.85;color:#111111;">${formatInlineRichHtml(para)}</p>`
                    )
                    .join("")
                : `${
                    section.guidingQuestion
                      ? `<div dir="auto" style="unicode-bidi:plaintext;margin-top:7px;padding-${isNativeAr ? "right" : "left"}:10px;border-${isNativeAr ? "right" : "left"}:2px solid #71717a;font-size:12.5px;font-weight:500;line-height:1.58;color:#444444;">${formatInlineRichHtml(section.guidingQuestion)}</div>`
                      : ""
                  }
                  ${
                    section.content
                      ? `<p dir="auto" style="unicode-bidi:plaintext;margin:8px 0 0 0;font-size:12.5px;line-height:1.68;color:#222222;">${formatInlineRichHtml(section.content)}</p>`
                      : ""
                  }`
            }
          </div>
        `,
          true,
          secDir
        )
      );

      if (section.codeSnippet) {
        entries.push(
          makeCard(
            buildCodeSnippetHtml({
              code: section.codeSnippet.code,
              filename: section.codeSnippet.filename ?? "Program.cs",
              caption: section.codeSnippet.caption,
            })
          )
        );
      }

      if (section.blocks && section.blocks.length > 0) {
        for (const block of section.blocks) {
          entries.push(
            ...buildLearnBlockPdfEntries({
              block,
              dir,
              align,
              isNativeAr,
              fontFamily,
              copy,
              renderKatex,
              makeCard,
            })
          );
        }
      }

      if (section.examNote) {
        entries.push(
          makeCard(`
            <div style="border:1px solid #d4d4d8;border-radius:8px;background:#f4f4f5;padding:10px 14px;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#111111;">${escapeHtml(copy.workspace.learn.examNoteTitle)}</div>
              <div dir="auto" style="unicode-bidi:plaintext;margin-top:4px;font-size:12px;line-height:1.6;color:#333333;">${formatInlineRichHtml(section.examNote)}</div>
            </div>
          `)
        );
      }

      if (section.rememberBox) {
        entries.push(
          makeCard(`
            <div style="border:1px solid #fcd34d;border-radius:8px;background:#fffbeb;padding:10px 14px;">
              <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#92400e;">${escapeHtml(copy.workspace.learn.rememberTitle)}</div>
              <div dir="auto" style="unicode-bidi:plaintext;margin-top:4px;font-size:12px;line-height:1.6;color:#111111;">${formatInlineRichHtml(section.rememberBox)}</div>
            </div>
          `)
        );
      }

      if (section.quickSummary && section.quickSummary.length > 0) {
        const itemsHtml = section.quickSummary
          .map(
            (pt) =>
              `<li dir="auto" style="unicode-bidi:plaintext;margin-bottom:4px;font-size:12px;line-height:1.58;color:#222222;">${formatInlineRichHtml(pt)}</li>`
          )
          .join("");
        entries.push(
          makeCard(`
            <div style="border:1px solid #d4d4d8;border-radius:8px;background:#f4f4f5;padding:10px 14px;">
              <div style="font-size:11.5px;font-weight:700;color:#111111;margin-bottom:6px;">${escapeHtml(copy.workspace.learn.quickSummaryTitle)}</div>
              <ul style="margin:0;padding-${isNativeAr ? "right" : "left"}:18px;">${itemsHtml}</ul>
            </div>
          `)
        );
      }
    }

    const safeCode = sanitizeFileSegment(subject.code.toUpperCase()) || "COURSE";
    const lecNo = String(lecture.number).padStart(2, "0");
    const filename = isMasriMode
      ? `Raim-${safeCode}-L${lecNo}-Masri.pdf`
      : `Raim-${safeCode}-L${lecNo}.pdf`;

    return await renderEntriesToPdf({
      host,
      entries,
      runningLeft: `Raim · ${subject.code} · Lecture ${lecNo}${isMasriMode ? " (Masri)" : ""}`,
      runningRight: displayLectureTitle,
      courseCode: subject.code,
      docKind: isMasriMode
        ? `Lecture ${lecNo} Study Sheet (Masri)`
        : `Lecture ${lecNo} Study Sheet`,
      filename,
    });
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}

function buildLearnBlockPdfEntries(params: {
  block: LearnBlock;
  dir: "ltr" | "rtl";
  align: "left" | "right";
  isNativeAr: boolean;
  fontFamily: string;
  copy: UiCopy;
  renderKatex: (latex: string, displayMode: boolean) => string;
  makeCard: (html: string, keepWithNext?: boolean) => PdfRenderEntry;
}): PdfRenderEntry[] {
  const { block, dir, isNativeAr, fontFamily, copy, renderKatex, makeCard } =
    params;

  switch (block.type) {
    case "intuition": {
      const paras = block.body
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map(
          (p) =>
            `<p dir="auto" style="unicode-bidi:plaintext;margin:0 0 8px 0;font-size:12.5px;line-height:1.68;color:#111111;">${formatInlineRichHtml(p)}</p>`
        )
        .join("");

      const takeaway = block.keyTakeaway
        ? `<div dir="auto" style="unicode-bidi:plaintext;margin-top:8px;padding-top:8px;border-top:1px solid #d4d4d8;font-size:12px;line-height:1.58;color:#333333;"><strong style="color:#111111;">${escapeHtml(copy.workspace.learn.keyTakeawayLabel)}:</strong> ${formatInlineRichHtml(block.keyTakeaway)}</div>`
        : "";

      return [
        makeCard(`
          <div style="border:1px solid #d4d4d8;border-radius:10px;background:#f4f4f5;padding:12px 14px;">
            <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:${isNativeAr ? "0" : "0.05em"};color:#444444;margin-bottom:8px;">
              ${escapeHtml(block.title)}
            </div>
            <div style="padding-${isNativeAr ? "right" : "left"}:10px;border-${isNativeAr ? "right" : "left"}:2px solid #3f3f46;">
              ${paras}
            </div>
            ${takeaway}
          </div>
        `),
      ];
    }

    case "decisionMatrix":
    case "compare":
      return [
        makeCard(
          buildTableHtml({
            title: block.title,
            headers: block.headers,
            rows: block.rows,
            dir,
            fontFamily,
          })
        ),
      ];

    case "code":
      return [
        makeCard(
          buildCodeSnippetHtml({
            code: block.code,
            filename:
              block.filename ??
              (block.language === "cpp" ? "main.cpp" : "Program.cs"),
            caption: block.caption,
          })
        ),
      ];

    case "formula": {
      const symbolsHtml =
        block.symbols.length > 0
          ? `<div style="margin-top:10px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;">
              ${block.symbols
                .map(
                  (sym) => `
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 8px;border:1px solid #e4e4e7;border-radius:6px;background:#fafafa;font-size:11px;">
                  <span style="display:flex;align-items:center;gap:6px;min-width:0;">
                    <span dir="ltr" style="display:inline-block;padding:1px 5px;border-radius:4px;background:#ffffff;border:1px solid #d4d4d8;color:#111111;">${renderKatex(sym.symbol, false)}</span>
                    <span dir="auto" style="unicode-bidi:plaintext;color:#333333;">${escapeHtml(sym.meaning)}</span>
                  </span>
                  ${sym.unit ? `<span dir="ltr" style="font-family:${MONO_FONT};font-size:10px;color:#555555;white-space:nowrap;">${escapeHtml(sym.unit)}</span>` : ""}
                </div>
              `
                )
                .join("")}
            </div>`
          : "";

      const inlineWeHtml = block.workedExample
        ? `<div style="margin-top:10px;padding:10px 12px;border:1px solid #d4d4d8;border-radius:8px;background:#f4f4f5;font-size:11.5px;line-height:1.58;">
            <div style="font-weight:700;color:#111111;margin-bottom:4px;">${escapeHtml(copy.workspace.learn.workedExampleTitle)}</div>
            <div dir="auto" style="unicode-bidi:plaintext;color:#333333;"><strong>${escapeHtml(copy.workspace.learn.givenLabel)}:</strong> ${formatInlineRichHtml(block.workedExample.given)}</div>
            <ol style="margin:6px 0;padding-${isNativeAr ? "right" : "left"}:18px;color:#222222;">
              ${block.workedExample.steps.map((s) => `<li dir="auto" style="unicode-bidi:plaintext;margin-bottom:3px;">${formatInlineRichHtml(s)}</li>`).join("")}
            </ol>
            <div dir="auto" style="unicode-bidi:plaintext;padding-top:5px;border-top:1px solid #d4d4d8;font-weight:600;color:#111111;"><strong>${escapeHtml(copy.workspace.learn.resultLabel)}:</strong> ${formatInlineRichHtml(block.workedExample.result)}</div>
          </div>`
        : "";

      return [
        makeCard(`
          <div style="border:1px solid #d4d4d8;border-radius:10px;background:#ffffff;overflow:hidden;">
            <div style="padding:8px 12px;border-bottom:1px solid #d4d4d8;background:#f4f4f5;font-size:11.5px;font-weight:700;color:#111111;">
              ${escapeHtml(block.title ?? copy.workspace.learn.formulaSymbolsTitle)}
            </div>
            <div style="padding:12px 14px;">
              <div dir="ltr" style="padding:12px;border:1px solid #e4e4e7;border-radius:8px;background:#fafafa;text-align:center;color:#111111;font-size:13px;">
                ${renderKatex(block.latex, true)}
              </div>
              ${symbolsHtml}
              ${inlineWeHtml}
            </div>
          </div>
        `),
      ];
    }

    case "workedExample": {
      // Auto-expanded zero-skip solution + optional C# snippet + optional traceTable
      const codeHtml = block.code
        ? buildCodeSnippetHtml({ code: block.code, filename: "Example.cs" })
        : "";

      const stepsHtml = block.steps
        .map(
          (step, idx) => `
          <div style="display:flex;align-items:flex-start;gap:8px;margin-bottom:6px;">
            <span dir="ltr" style="display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:4px;background:#f4f4f5;border:1px solid #d4d4d8;font-family:${MONO_FONT};font-size:10px;font-weight:600;color:#111111;flex-shrink:0;margin-top:1px;">${idx + 1}</span>
            <span dir="auto" style="unicode-bidi:plaintext;font-size:12px;line-height:1.62;color:#111111;">${formatInlineRichHtml(step)}</span>
          </div>
        `
        )
        .join("");

      const traceHtml = block.traceTable
        ? buildTableHtml({
            title: copy.workspace.learn.traceTableTitle,
            headers: block.traceTable.headers,
            rows: block.traceTable.rows,
            dir: "ltr",
            fontFamily: MONO_FONT,
            isMono: true,
          })
        : "";

      return [
        makeCard(`
          <div style="border:1px solid #d4d4d8;border-radius:10px;background:#ffffff;overflow:hidden;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-bottom:1px solid #d4d4d8;background:#f4f4f5;">
              <span style="font-size:12px;font-weight:700;color:#111111;">${escapeHtml(block.title)}</span>
              <span style="font-size:10px;font-weight:600;color:#555555;">${escapeHtml(copy.workspace.learn.workedExampleTitle)}</span>
            </div>
            <div style="padding:12px 14px;">
              <div dir="auto" style="unicode-bidi:plaintext;font-size:12.5px;line-height:1.65;color:#111111;font-weight:500;">
                ${formatInlineRichHtml(block.problem)}
              </div>
              ${codeHtml}
              <div style="margin-top:10px;padding-top:10px;border-top:1px solid #e4e4e7;">
                ${stepsHtml}
                ${traceHtml}
                <div dir="auto" style="unicode-bidi:plaintext;margin-top:10px;padding:8px 12px;border-radius:6px;background:#f4f4f5;border:1px solid #a1a1aa;font-size:12px;color:#111111;">
                  <strong style="color:#444444;">${escapeHtml(copy.workspace.learn.finalAnswerLabel)}:</strong>
                  <strong style="color:#111111;"> ${formatInlineRichHtml(block.finalAnswer)}</strong>
                </div>
              </div>
            </div>
          </div>
        `),
      ];
    }

    case "bullets": {
      const lis = block.items
        .map(
          (item) =>
            `<li dir="auto" style="unicode-bidi:plaintext;margin-bottom:5px;font-size:12px;line-height:1.62;color:#111111;">${formatInlineRichHtml(item)}</li>`
        )
        .join("");
      return [
        makeCard(`
          <div style="border:1px solid #d4d4d8;border-radius:10px;background:#fafafa;overflow:hidden;">
            <div style="padding:8px 12px;border-bottom:1px solid #d4d4d8;background:#f4f4f5;font-size:11.5px;font-weight:700;color:#111111;">
              ${escapeHtml(block.title ?? copy.workspace.learn.keyTakeawaysTitle)}
            </div>
            <ul style="margin:0;padding:10px 14px 10px ${isNativeAr ? "14px" : "28px"};${isNativeAr ? "padding-right:28px;" : ""}">
              ${lis}
            </ul>
          </div>
        `),
      ];
    }

    case "traps": {
      const lis = block.items
        .map(
          (trap) =>
            `<li dir="auto" style="unicode-bidi:plaintext;margin-bottom:5px;font-size:12px;line-height:1.62;color:#111111;">${formatInlineRichHtml(trap)}</li>`
        )
        .join("");
      return [
        makeCard(`
          <div style="border:1px solid #fcd34d;border-radius:10px;background:#fffbeb;padding:11px 14px;">
            <div style="font-size:11.5px;font-weight:700;color:#92400e;margin-bottom:6px;">
              ${escapeHtml(block.title ?? copy.workspace.learn.trapsTitle)}
            </div>
            <ul style="margin:0;padding-${isNativeAr ? "right" : "left"}:18px;">
              ${lis}
            </ul>
          </div>
        `),
      ];
    }

    case "selfCheck": {
      // Emit header + each selfCheck question as an atomic entry so long lists paginate cleanly
      const out: PdfRenderEntry[] = [];
      out.push(
        makeCard(
          `
          <div style="padding:7px 12px;border:1px solid #d4d4d8;border-radius:8px;background:#f4f4f5;font-size:11.5px;font-weight:700;color:#111111;">
            ${escapeHtml(block.title ?? copy.workspace.learn.selfCheckTitle)} (${block.items.length})
          </div>
        `,
          true
        )
      );

      block.items.forEach((item, idx) => {
        const snippet = item.code
          ? buildCodeSnippetHtml({ code: item.code })
          : "";
        const expl = item.explanation
          ? `<div dir="auto" style="unicode-bidi:plaintext;margin-top:4px;font-size:11.5px;line-height:1.58;color:#444444;">${formatInlineRichHtml(item.explanation)}</div>`
          : "";
        out.push(
          makeCard(`
            <div style="border:1px solid #d4d4d8;border-radius:8px;background:#ffffff;padding:10px 12px;">
              <div dir="auto" style="unicode-bidi:plaintext;font-size:12px;font-weight:600;line-height:1.6;color:#111111;">
                <span dir="ltr" style="font-family:${MONO_FONT};color:#555555;">Q${idx + 1}.</span> ${formatInlineRichHtml(item.question)}
              </div>
              ${snippet}
              <div style="margin-top:8px;padding:7px 10px;border-radius:6px;background:#f4f4f5;border:1px solid #e4e4e7;">
                <div dir="auto" style="unicode-bidi:plaintext;font-size:12px;font-weight:700;color:#111111;">${formatInlineRichHtml(item.answer)}</div>
                ${expl}
              </div>
            </div>
          `)
        );
      });

      return out;
    }
  }
}

/**
 * Exports the Exam Night sheet using the shared html2canvas-pro + jsPDF A4 engine
 * so both Learn and Exam Night deliver identical Safari-safe direct `.pdf` downloads.
 */
export async function exportExamNightPdf(
  subject: Subject,
  sheet: ExamNightSheet,
  copy: UiCopy
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("PDF export is only available in the browser.");
  }

  const isNativeAr = subject.lang === "ar";
  const dir: "ltr" | "rtl" = isNativeAr ? "rtl" : "ltr";
  const align = isNativeAr ? "right" : "left";
  const fontFamily = isNativeAr ? ARABIC_FONT : LATIN_FONT;
  const tracking = isNativeAr ? "0" : "-0.015em";

  const host = createOffscreenHost();

  try {
    const entries: PdfRenderEntry[] = [];
    const makeEntry = (html: string, keepWithNext = false): PdfRenderEntry => {
      const el = document.createElement("div");
      el.setAttribute("dir", dir);
      el.style.cssText = `font-family:${fontFamily};text-align:${align};color:#111111;margin-bottom:12px;`;
      el.innerHTML = html;
      return { el, keepWithNext };
    };

    const nativeTitle = isNativeAr ? subject.titleAr : subject.title;
    entries.push(
      makeEntry(
        `
        <div style="padding-bottom:12px;border-bottom:1.5px solid #111111;margin-bottom:4px;">
          <div dir="ltr" style="font-family:${MONO_FONT};font-size:10.5px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:#555555;">
            RAIM · ${escapeHtml(subject.code)} · EXAM NIGHT SHEET · ${escapeHtml(subject.updatedAt)}
          </div>
          <h1 style="margin:6px 0 0 0;font-size:20px;font-weight:700;color:#111111;letter-spacing:${tracking};">
            ${escapeHtml(nativeTitle)}
          </h1>
        </div>
      `,
        true
      )
    );

    const pushSectionTitle = (title: string) => {
      entries.push(
        makeEntry(
          `<div style="font-size:13px;font-weight:700;color:#111111;padding-bottom:5px;border-bottom:1px solid #d4d4d8;margin-top:6px;">${escapeHtml(title)}</div>`,
          true
        )
      );
    };

    if (sheet.keyNumbers.length > 0) {
      pushSectionTitle(copy.workspace.examNight.keyNumbersTitle);
      for (let i = 0; i < sheet.keyNumbers.length; i += 2) {
        const pair = sheet.keyNumbers.slice(i, i + 2);
        const cards = pair
          .map(
            (item) => `
            <div style="border:1px solid #d4d4d8;border-radius:10px;background:#ffffff;padding:12px 14px;">
              <div dir="${item.isNumeric ? "ltr" : dir}" style="display:inline-block;font-size:16.5px;font-weight:700;color:#111111;font-variant-numeric:tabular-nums;">
                ${escapeHtml(item.value)}
              </div>
              <div style="margin-top:5px;font-size:12px;font-weight:600;color:#111111;">${escapeHtml(item.label)}</div>
              ${item.note ? `<div dir="auto" style="unicode-bidi:plaintext;margin-top:4px;font-size:11px;line-height:1.55;color:#444444;">${escapeHtml(item.note)}</div>` : ""}
            </div>
          `
          )
          .join("");
        entries.push(
          makeEntry(
            `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">${cards}</div>`
          )
        );
      }
    }

    if (sheet.distinctions.length > 0) {
      pushSectionTitle(copy.workspace.examNight.distinctionsTitle);
      for (const item of sheet.distinctions) {
        entries.push(
          makeEntry(`
            <div style="border:1px solid #d4d4d8;border-radius:10px;background:#ffffff;overflow:hidden;">
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));">
                <div style="padding:12px 14px;border-${isNativeAr ? "left" : "right"}:1px solid #d4d4d8;">
                  <div style="font-size:12.5px;font-weight:700;color:#111111;">${escapeHtml(item.leftLabel)}</div>
                  <div dir="auto" style="unicode-bidi:plaintext;margin-top:5px;font-size:11.5px;line-height:1.62;color:#333333;">${escapeHtml(item.leftDetail)}</div>
                </div>
                <div style="padding:12px 14px;">
                  <div style="font-size:12.5px;font-weight:700;color:#111111;">${escapeHtml(item.rightLabel)}</div>
                  <div dir="auto" style="unicode-bidi:plaintext;margin-top:5px;font-size:11.5px;line-height:1.62;color:#333333;">${escapeHtml(item.rightDetail)}</div>
                </div>
              </div>
              ${
                item.examTrap
                  ? `<div dir="auto" style="unicode-bidi:plaintext;border-top:1px solid #fcd34d;background:#fffbeb;padding:8px 14px;font-size:11px;line-height:1.58;color:#111111;"><strong style="color:#92400e;">${escapeHtml(copy.workspace.examNight.examTrapLabel)}:</strong> ${escapeHtml(item.examTrap)}</div>`
                  : ""
              }
            </div>
          `)
        );
      }
    }

    if (sheet.keyFormulasOrProofs.length > 0) {
      pushSectionTitle(copy.workspace.examNight.formulasTitle);
      for (let i = 0; i < sheet.keyFormulasOrProofs.length; i += 2) {
        const pair = sheet.keyFormulasOrProofs.slice(i, i + 2);
        const cards = pair
          .map((item) => {
            const expr = item.isCode
              ? `<pre dir="ltr" style="margin:7px 0 0 0;padding:8px 10px;border-radius:6px;background:#f4f4f5;border:1px solid #d4d4d8;font-family:${MONO_FONT};font-size:10.5px;line-height:1.55;color:#111111;white-space:pre-wrap;word-break:break-word;text-align:left;">${escapeHtml(item.expression)}</pre>`
              : `<div dir="auto" style="unicode-bidi:plaintext;margin-top:7px;padding:8px 10px;border-radius:6px;background:#f4f4f5;border:1px solid #d4d4d8;font-size:11.5px;font-weight:600;line-height:1.6;color:#111111;">${escapeHtml(item.expression)}</div>`;
            return `
              <div style="border:1px solid #d4d4d8;border-radius:10px;background:#ffffff;padding:12px 14px;">
                <div style="font-size:12px;font-weight:700;color:#111111;">${escapeHtml(item.title)}</div>
                ${expr}
                ${item.note ? `<div dir="auto" style="unicode-bidi:plaintext;margin-top:6px;font-size:11px;line-height:1.55;color:#444444;">${escapeHtml(item.note)}</div>` : ""}
              </div>
            `;
          })
          .join("");
        entries.push(
          makeEntry(
            `<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;">${cards}</div>`
          )
        );
      }
    }

    const safeCode = sanitizeFileSegment(subject.code.toUpperCase()) || "COURSE";
    const filename = `Raim-${safeCode}-Exam-Night.pdf`;

    return await renderEntriesToPdf({
      host,
      entries,
      runningLeft: `Raim · ${subject.code} · Exam Night`,
      runningRight: nativeTitle,
      courseCode: subject.code,
      docKind: "Exam Night Sheet",
      filename,
    });
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
