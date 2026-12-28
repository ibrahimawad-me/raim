export interface ResultCardParams {
  courseCode: string;
  sessionTitle: string;
  modeLabel: string;
  accuracy: number;
  gradeLabel: string;
  correct: number;
  incorrect: number;
  total: number;
  durationFormatted: string;
  dateFormatted: string;
  uiLang: "en" | "ar";
  labels: {
    accuracy: string;
    correct: string;
    incorrect: string;
    time: string;
    footerCredit: string;
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawPlusMark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  arm = 7
) {
  ctx.beginPath();
  ctx.moveTo(cx - arm, cy);
  ctx.lineTo(cx + arm, cy);
  ctx.moveTo(cx, cy - arm);
  ctx.lineTo(cx, cy + arm);
  ctx.stroke();
}

function clampText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 3 && ctx.measureText(`${trimmed}…`).width > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed.trimEnd()}…`;
}

/**
 * Renders a high-DPI 1080×1350 Apple-Watch-style Obsidian Result Receipt PNG
 * purely via native HTML5 Canvas with zero external library dependencies.
 */
export function renderResultCardCanvas(
  params: ResultCardParams
): HTMLCanvasElement {
  const W = 1080;
  const H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  const sansFont =
    params.uiLang === "ar"
      ? '"IBM Plex Sans Arabic", -apple-system, BlinkMacSystemFont, "SF Arabic", sans-serif'
      : 'Inter, -apple-system, BlinkMacSystemFont, "SF Pro Display", system-ui, sans-serif';
  const monoFont =
    '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

  // 1. Pure Obsidian Canvas + Overhead Studio Light Bloom
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, W, H);

  const studioGlow = ctx.createRadialGradient(W / 2, -60, 40, W / 2, 220, 760);
  studioGlow.addColorStop(0, "rgba(255, 255, 255, 0.085)");
  studioGlow.addColorStop(0.65, "rgba(255, 255, 255, 0.015)");
  studioGlow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = studioGlow;
  ctx.fillRect(0, 0, W, H);

  // 2. Matte Space Black Outer Card
  const cardX = 64;
  const cardY = 64;
  const cardW = W - 128;
  const cardH = H - 128;
  const cardR = 44;

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, cardR);
  ctx.fillStyle = "#0A0A0C";
  ctx.fill();

  const cardSheen = ctx.createLinearGradient(cardX, cardY, cardX, cardY + cardH);
  cardSheen.addColorStop(0, "rgba(255, 255, 255, 0.045)");
  cardSheen.addColorStop(0.35, "rgba(255, 255, 255, 0.014)");
  cardSheen.addColorStop(1, "rgba(255, 255, 255, 0.008)");
  ctx.fillStyle = cardSheen;
  ctx.fill();

  ctx.lineWidth = 2;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.11)";
  ctx.stroke();

  // Top rim light catch
  ctx.save();
  drawRoundedRect(ctx, cardX + 2, cardY + 1, cardW - 4, 4, 2);
  const rimGrad = ctx.createLinearGradient(cardX, 0, cardX + cardW, 0);
  rimGrad.addColorStop(0, "rgba(255,255,255,0)");
  rimGrad.addColorStop(0.25, "rgba(255,255,255,0.22)");
  rimGrad.addColorStop(0.75, "rgba(255,255,255,0.22)");
  rimGrad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rimGrad;
  ctx.fill();
  ctx.restore();

  // 3. Corner + Registration Marks
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 1.6;
  drawPlusMark(ctx, cardX + 36, cardY + 36, 7);
  drawPlusMark(ctx, cardX + cardW - 36, cardY + 36, 7);
  drawPlusMark(ctx, cardX + 36, cardY + cardH - 36, 7);
  drawPlusMark(ctx, cardX + cardW - 36, cardY + cardH - 36, 7);

  // 4. Header: Raim Wordmark (left) + Course Code Pill (right)
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#F5F5F7";
  ctx.font = `600 36px ${sansFont}`;
  ctx.fillText("Raim", cardX + 68, cardY + 96);

  // v1.0 pill
  const raimWidth = ctx.measureText("Raim").width;
  const verX = cardX + 68 + raimWidth + 16;
  drawRoundedRect(ctx, verX, cardY + 78, 66, 34, 10);
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.stroke();
  ctx.fillStyle = "#98989D";
  ctx.font = `500 18px ${monoFont}`;
  ctx.textAlign = "center";
  ctx.fillText("v1.0", verX + 33, cardY + 96);

  // Course code pill on right
  ctx.font = `600 20px ${monoFont}`;
  const codeW = Math.max(136, ctx.measureText(params.courseCode).width + 44);
  const codeX = cardX + cardW - 68 - codeW;
  drawRoundedRect(ctx, codeX, cardY + 74, codeW, 44, 22);
  ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.stroke();
  ctx.fillStyle = "#F5F5F7";
  ctx.textAlign = "center";
  ctx.fillText(params.courseCode, codeX + codeW / 2, cardY + 97);

  // Subtle header divider
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 68, cardY + 152);
  ctx.lineTo(cardX + cardW - 68, cardY + 152);
  ctx.stroke();

  // 5. Watch-Bezel Micro-Tick Score Ring (Centerpiece)
  const ringCx = W / 2;
  const ringCy = 492;
  const ringR = 188;

  // 36 Watch-Bezel Micro-Ticks
  for (let i = 0; i < 36; i++) {
    const angle = (i * 10 - 90) * (Math.PI / 180);
    const isCardinal = i % 9 === 0;
    const inner = ringR + 24;
    const outer = isCardinal ? ringR + 40 : ringR + 34;
    ctx.strokeStyle = isCardinal
      ? "rgba(255, 255, 255, 0.36)"
      : "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = isCardinal ? 2.4 : 1.5;
    ctx.beginPath();
    ctx.moveTo(ringCx + Math.cos(angle) * inner, ringCy + Math.sin(angle) * inner);
    ctx.lineTo(ringCx + Math.cos(angle) * outer, ringCy + Math.sin(angle) * outer);
    ctx.stroke();
  }

  // Recessed track ring
  ctx.beginPath();
  ctx.arc(ringCx, ringCy, ringR, 0, Math.PI * 2);
  ctx.strokeStyle = "#18181B";
  ctx.lineWidth = 26;
  ctx.stroke();

  // Active score arc
  const ringColor =
    params.accuracy >= 80
      ? "#30D158"
      : params.accuracy >= 60
        ? "#FF9F0A"
        : "#FF453A";
  const pctClamped = Math.max(0, Math.min(100, params.accuracy));
  if (pctClamped > 0) {
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + (Math.PI * 2 * pctClamped) / 100;
    ctx.beginPath();
    ctx.arc(ringCx, ringCy, ringR, startAngle, endAngle);
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 26;
    ctx.lineCap = "round";
    ctx.stroke();
  }

  // Center Accuracy % + Label + Grade Pill
  ctx.textAlign = "center";
  ctx.fillStyle = "#F5F5F7";
  ctx.font = `700 104px ${sansFont}`;
  ctx.fillText(`${pctClamped}%`, ringCx, ringCy - 12);

  ctx.fillStyle = "#86868B";
  ctx.font = `500 22px ${sansFont}`;
  ctx.fillText(params.labels.accuracy, ringCx, ringCy + 58);

  // Grade badge pill under ring
  ctx.font = `600 22px ${sansFont}`;
  const gradeW = Math.max(152, ctx.measureText(params.gradeLabel).width + 48);
  drawRoundedRect(ctx, ringCx - gradeW / 2, ringCy + 248, gradeW, 46, 23);
  ctx.fillStyle = "rgba(10, 132, 255, 0.14)";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(10, 132, 255, 0.34)";
  ctx.stroke();
  ctx.fillStyle = "#0A84FF";
  ctx.fillText(params.gradeLabel, ringCx, ringCy + 272);

  // 6. Session Title & Mode
  ctx.fillStyle = "#F5F5F7";
  ctx.font = `600 36px ${sansFont}`;
  const safeTitle = clampText(ctx, params.sessionTitle, cardW - 140);
  ctx.fillText(safeTitle, ringCx, 822);

  ctx.fillStyle = "#98989D";
  ctx.font = `400 23px ${sansFont}`;
  ctx.fillText(
    `${params.modeLabel}  ·  ${params.dateFormatted}`,
    ringCx,
    868
  );

  // 7. 3-Column Recessed Stats Tray
  const trayX = cardX + 68;
  const trayY = 924;
  const trayW = cardW - 136;
  const trayH = 186;

  drawRoundedRect(ctx, trayX, trayY, trayW, trayH, 26);
  ctx.fillStyle = "#050507";
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.stroke();

  const colW = trayW / 3;
  // Dividers
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1.5;
  for (let c = 1; c <= 2; c++) {
    ctx.beginPath();
    ctx.moveTo(trayX + colW * c, trayY + 34);
    ctx.lineTo(trayX + colW * c, trayY + trayH - 34);
    ctx.stroke();
  }

  const statCols = [
    {
      val: String(params.correct),
      label: params.labels.correct,
      color: "#30D158",
    },
    {
      val: String(params.incorrect),
      label: params.labels.incorrect,
      color: "#FF453A",
    },
    {
      val: params.durationFormatted,
      label: params.labels.time,
      color: "#F5F5F7",
    },
  ];

  statCols.forEach((col, i) => {
    const cx = trayX + colW * i + colW / 2;
    ctx.textAlign = "center";
    ctx.fillStyle = col.color;
    ctx.font = `600 52px ${sansFont}`;
    ctx.fillText(col.val, cx, trayY + 74);

    ctx.fillStyle = "#86868B";
    ctx.font = `500 21px ${sansFont}`;
    ctx.fillText(col.label, cx, trayY + 132);
  });

  // 8. Bottom Credit Hairline Footer
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardX + 68, cardY + cardH - 110);
  ctx.lineTo(cardX + cardW - 68, cardY + cardH - 110);
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#98989D";
  ctx.font = `500 22px ${sansFont}`;
  ctx.fillText(`Raim  ·  ${params.labels.footerCredit}`, ringCx, cardY + cardH - 60);

  return canvas;
}

export async function saveOrShareResultCard(
  params: ResultCardParams
): Promise<"shared" | "downloaded"> {
  const canvas = renderResultCardCanvas(params);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) {
    throw new Error("Could not encode result card PNG.");
  }

  const slug = params.courseCode.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const filename = `raim-result-${slug}-${params.accuracy}pct.png`;

  const isCoarsePointer =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches;

  if (
    isCoarsePointer &&
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function" &&
    typeof File !== "undefined"
  ) {
    try {
      const file = new File([blob], filename, { type: "image/png" });
      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          title: `Raim · ${params.courseCode} (${params.accuracy}%)`,
          files: [file],
        });
        return "shared";
      }
    } catch {
      // Fall through cleanly to direct PNG download
    }
  }

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return "downloaded";
}
