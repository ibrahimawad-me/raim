import type { ExamNightSheet, Subject } from "@/types/curriculum";
import type { UiCopy } from "@/lib/i18n";

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;
const PAGE_PAD_X = 48;
const PAGE_PAD_Y = 44;
const HEADER_H = 66;
const FOOTER_H = 42;
const USABLE_CONTENT_H = A4_HEIGHT_PX - PAGE_PAD_Y * 2 - FOOTER_H - 16;

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildPageHeaderHtml(
  subject: Subject,
  sheetTitle: string,
  isNativeAr: boolean
): string {
  const nativeTitle = isNativeAr ? subject.titleAr : subject.title;
  return `
    <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding-bottom:14px;border-bottom:1.5px solid #111827;margin-bottom:20px;direction:ltr;">
      <div style="display:flex;flex-direction:column;gap:6px;min-width:0;flex:1;">
        <div style="font-size:10px;font-weight:600;letter-spacing:0.12em;text-transform:uppercase;color:#6B7280;font-family:var(--font-mono),ui-monospace,monospace;white-space:nowrap;line-height:1.3;">
          RAIM · ${escapeHtml(subject.code)} · EXAM NIGHT SHEET
        </div>
        <div dir="${isNativeAr ? "rtl" : "ltr"}" style="font-size:20px;font-weight:700;color:#000000;line-height:1.35;letter-spacing:${isNativeAr ? "0" : "-0.02em"};font-family:${isNativeAr ? "var(--font-arabic-stack)" : "var(--font-latin-stack)"};text-align:left;">
          ${escapeHtml(nativeTitle)}
        </div>
      </div>
      <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;flex-shrink:0;text-align:right;font-family:${isNativeAr ? "var(--font-arabic-stack)" : "var(--font-latin-stack)"};">
        <div style="font-size:11.5px;font-weight:600;color:#111827;white-space:nowrap;line-height:1.35;">${escapeHtml(sheetTitle)}</div>
        <div style="font-size:10px;color:#6B7280;white-space:nowrap;line-height:1.3;font-family:var(--font-mono),ui-monospace,monospace;">${escapeHtml(subject.updatedAt)}</div>
      </div>
    </div>
  `;
}

function buildPageFooterHtml(
  courseCode: string,
  pageIndex: number,
  totalPages: number
): string {
  return `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding-top:12px;border-top:1px solid #E5E7EB;font-size:10px;color:#6B7280;direction:ltr;font-family:var(--font-latin-stack);line-height:1.3;">
      <span style="white-space:nowrap;"><strong style="color:#111827;">Raim</strong> · ${escapeHtml(courseCode)} · Exam Night Sheet</span>
      <span style="white-space:nowrap;font-family:var(--font-mono),ui-monospace,monospace;">Page ${pageIndex} of ${totalPages}</span>
    </div>
  `;
}

function createEditorialBlocks(
  subject: Subject,
  sheet: ExamNightSheet,
  copy: UiCopy
): HTMLElement[] {
  const isNativeAr = subject.lang === "ar";
  const dir = isNativeAr ? "rtl" : "ltr";
  const fontFamily = isNativeAr
    ? "var(--font-arabic-stack)"
    : "var(--font-latin-stack)";
  const tracking = isNativeAr ? "0" : "-0.015em";
  const blocks: HTMLElement[] = [];

  const makeSectionHeading = (title: string): HTMLElement => {
    const el = document.createElement("div");
    el.setAttribute("dir", dir);
    el.dataset.pdfHeading = "true";
    el.style.cssText = `
      font-family: ${fontFamily};
      font-size: 13px;
      font-weight: 700;
      color: #111827;
      letter-spacing: ${isNativeAr ? "0" : "0.02em"};
      padding-bottom: 6px;
      border-bottom: 1px solid #E5E7EB;
      margin-top: 10px;
      margin-bottom: 12px;
      text-align: ${isNativeAr ? "right" : "left"};
    `;
    el.textContent = title;
    return el;
  };

  // 1. Key Numbers & Rules (paired 2-column rows so nothing slices cleanly)
  if (sheet.keyNumbers.length > 0) {
    blocks.push(makeSectionHeading(copy.workspace.examNight.keyNumbersTitle));
    for (let i = 0; i < sheet.keyNumbers.length; i += 2) {
      const row = document.createElement("div");
      row.setAttribute("dir", dir);
      row.style.cssText = `
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 12px;
        font-family: ${fontFamily};
      `;
      const slice = sheet.keyNumbers.slice(i, i + 2);
      for (const item of slice) {
        const card = document.createElement("div");
        card.style.cssText = `
          background: #FFFFFF;
          border: 1px solid #E5E7EB;
          border-radius: 12px;
          padding: 14px 16px;
          text-align: ${isNativeAr ? "right" : "left"};
        `;
        card.innerHTML = `
          <div dir="${item.isNumeric ? "ltr" : dir}" style="display:inline-block;font-size:18px;font-weight:700;color:#000000;line-height:1.25;letter-spacing:${item.isNumeric ? "-0.02em" : "0"};font-variant-numeric:tabular-nums;">
            ${escapeHtml(item.value)}
          </div>
          <div style="margin-top:6px;font-size:12.5px;font-weight:600;color:#111827;line-height:1.45;">
            ${escapeHtml(item.label)}
          </div>
          ${
            item.note
              ? `<div style="margin-top:4px;font-size:11.5px;color:#4B5563;line-height:1.55;">${escapeHtml(item.note)}</div>`
              : ""
          }
        `;
        row.appendChild(card);
      }
      blocks.push(row);
    }
  }

  // 2. Subtle Distinctions & Traps
  if (sheet.distinctions.length > 0) {
    blocks.push(makeSectionHeading(copy.workspace.examNight.distinctionsTitle));
    for (const item of sheet.distinctions) {
      const card = document.createElement("div");
      card.setAttribute("dir", dir);
      card.style.cssText = `
        background: #FFFFFF;
        border: 1px solid #E5E7EB;
        border-radius: 12px;
        overflow: hidden;
        margin-bottom: 12px;
        font-family: ${fontFamily};
        text-align: ${isNativeAr ? "right" : "left"};
      `;
      card.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));">
          <div style="padding:14px 16px;border-${isNativeAr ? "left" : "right"}:1px solid #E5E7EB;">
            <div style="font-size:13.5px;font-weight:700;color:#000000;letter-spacing:${tracking};line-height:1.35;">
              ${escapeHtml(item.leftLabel)}
            </div>
            <div style="margin-top:6px;font-size:12px;color:#1F2937;line-height:1.65;">
              ${escapeHtml(item.leftDetail)}
            </div>
          </div>
          <div style="padding:14px 16px;">
            <div style="font-size:13.5px;font-weight:700;color:#000000;letter-spacing:${tracking};line-height:1.35;">
              ${escapeHtml(item.rightLabel)}
            </div>
            <div style="margin-top:6px;font-size:12px;color:#1F2937;line-height:1.65;">
              ${escapeHtml(item.rightDetail)}
            </div>
          </div>
        </div>
        ${
          item.examTrap
            ? `
          <div style="border-top:1px solid #FDE68A;background:#FFFBEB;padding:10px 16px;font-size:11.5px;color:#1F2937;line-height:1.6;">
            <strong style="color:#92400E;">${escapeHtml(copy.workspace.examNight.examTrapLabel)}:</strong>
            ${escapeHtml(item.examTrap)}
          </div>
        `
            : ""
        }
      `;
      blocks.push(card);
    }
  }

  // 3. Key Formulas & Patterns (strictly proportional Arabic for Arabic text, mono only for code)
  if (sheet.keyFormulasOrProofs.length > 0) {
    blocks.push(makeSectionHeading(copy.workspace.examNight.formulasTitle));
    for (let i = 0; i < sheet.keyFormulasOrProofs.length; i += 2) {
      const row = document.createElement("div");
      row.setAttribute("dir", dir);
      row.style.cssText = `
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 12px;
        font-family: ${fontFamily};
      `;
      const slice = sheet.keyFormulasOrProofs.slice(i, i + 2);
      for (const item of slice) {
        const card = document.createElement("div");
        card.style.cssText = `
          background: #FFFFFF;
          border: 1px solid #E5E7EB;
          border-radius: 12px;
          padding: 14px 16px;
          text-align: ${isNativeAr ? "right" : "left"};
        `;
        const exprBlock = item.isCode
          ? `<pre dir="ltr" style="margin:8px 0 0 0;padding:10px 12px;border-radius:8px;background:#F9FAFB;border:1px solid #E5E7EB;font-family:var(--font-mono),ui-monospace,monospace;font-size:11px;line-height:1.55;color:#111827;white-space:pre-wrap;text-align:left;">${escapeHtml(item.expression)}</pre>`
          : `<div style="margin-top:8px;padding:10px 12px;border-radius:8px;background:#F9FAFB;border:1px solid #E5E7EB;font-size:12.5px;font-weight:600;line-height:1.65;color:#111827;">${escapeHtml(item.expression)}</div>`;

        card.innerHTML = `
          <div style="font-size:12.5px;font-weight:700;color:#0071E3;line-height:1.35;">
            ${escapeHtml(item.title)}
          </div>
          ${exprBlock}
          ${
            item.note
              ? `<div style="margin-top:8px;font-size:11.5px;color:#4B5563;line-height:1.6;">${escapeHtml(item.note)}</div>`
              : ""
          }
        `;
        row.appendChild(card);
      }
      blocks.push(row);
    }
  }

  return blocks;
}

/**
 * Generates a crisp, paginated A4 white-paper PDF directly from the Exam Night
 * sheet (preserving RTL & IBM Plex Sans Arabic) and triggers an immediate download
 * with zero OS print dialog.
 */
export async function exportExamNightPdf(
  subject: Subject,
  sheet: ExamNightSheet,
  copy: UiCopy
): Promise<string> {
  if (typeof document === "undefined") {
    throw new Error("PDF export is only supported in the browser.");
  }

  const [{ toPng }, { jsPDF }] = await Promise.all([
    import("html-to-image"),
    import("jspdf"),
  ]);

  if (document.fonts && typeof document.fonts.ready?.then === "function") {
    await document.fonts.ready;
  }

  const isNativeAr = subject.lang === "ar";
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.style.cssText = `
    position: fixed;
    top: 0;
    left: 0;
    width: ${A4_WIDTH_PX}px;
    opacity: 0;
    pointer-events: none;
    z-index: -9999;
    background: #FFFFFF;
    color: #000000;
  `;
  document.body.appendChild(host);

  try {
    // 1. Measure each atomic editorial block inside an A4 content-width sandbox
    const measureBox = document.createElement("div");
    measureBox.style.cssText = `
      width: ${A4_WIDTH_PX - PAGE_PAD_X * 2}px;
      background: #FFFFFF;
      color: #000000;
    `;
    host.appendChild(measureBox);

    const blocks = createEditorialBlocks(subject, sheet, copy);
    const measured: Array<{ el: HTMLElement; height: number }> = [];
    for (const block of blocks) {
      measureBox.appendChild(block);
      const rect = block.getBoundingClientRect();
      measured.push({ el: block, height: Math.ceil(rect.height) + 12 });
    }

    // 2. Pack blocks into clean non-sliced A4 pages (preventing orphan section headings)
    const pageGroups: HTMLElement[][] = [];
    let currentPage: HTMLElement[] = [];
    let usedH = HEADER_H;

    for (let idx = 0; idx < measured.length; idx++) {
      const item = measured[idx];
      const nextItem = measured[idx + 1];
      const isHeading = item.el.dataset.pdfHeading === "true";
      const requiredH =
        isHeading && nextItem ? item.height + nextItem.height : item.height;
      const limit =
        pageGroups.length === 0 ? USABLE_CONTENT_H : USABLE_CONTENT_H + 30;
      if (currentPage.length > 0 && usedH + requiredH > limit) {
        pageGroups.push(currentPage);
        currentPage = [];
        usedH = 0;
      }
      currentPage.push(item.el);
      usedH += item.height;
    }
    if (currentPage.length > 0) {
      pageGroups.push(currentPage);
    }

    // 3. Render each A4 page cleanly at 2x pixel ratio into jsPDF
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
      compress: true,
    });

    const totalPages = pageGroups.length;
    host.innerHTML = "";

    for (let i = 0; i < totalPages; i++) {
      const pageEl = document.createElement("div");
      pageEl.style.cssText = `
        width: ${A4_WIDTH_PX}px;
        height: ${A4_HEIGHT_PX}px;
        background: #FFFFFF;
        color: #000000;
        padding: ${PAGE_PAD_Y}px ${PAGE_PAD_X}px;
        box-sizing: border-box;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      `;

      const bodyWrap = document.createElement("div");
      bodyWrap.style.cssText = "flex: 1; overflow: hidden;";

      if (i === 0) {
        const headerWrap = document.createElement("div");
        headerWrap.innerHTML = buildPageHeaderHtml(
          subject,
          copy.workspace.examNight.title,
          isNativeAr
        );
        bodyWrap.appendChild(headerWrap);
      }

      for (const block of pageGroups[i]) {
        bodyWrap.appendChild(block);
      }

      const footerWrap = document.createElement("div");
      footerWrap.innerHTML = buildPageFooterHtml(
        subject.code,
        i + 1,
        totalPages
      );

      pageEl.appendChild(bodyWrap);
      pageEl.appendChild(footerWrap);
      host.appendChild(pageEl);

      // Render with cacheBust: false & skipAutoScale: true for fast Safari/WebKit stability
      const dataUrl = await toPng(pageEl, {
        pixelRatio: 2,
        width: A4_WIDTH_PX,
        height: A4_HEIGHT_PX,
        backgroundColor: "#FFFFFF",
        cacheBust: false,
        skipAutoScale: true,
        skipFonts: true,
      });

      if (i > 0) {
        pdf.addPage("a4", "portrait");
      }
      pdf.addImage(dataUrl, "PNG", 0, 0, 210, 297, undefined, "FAST");
      host.removeChild(pageEl);
    }

    const safeCode = subject.code.replace(/\s+/g, "-");
    const filename = `Raim-${safeCode}-Exam-Night.pdf`;
    const pdfBlob = pdf.output("blob");
    const blobUrl = URL.createObjectURL(pdfBlob);
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1500);
    return filename;
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}
