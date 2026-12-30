import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

const ARABIC_RE = /[\u0600-\u06FF]/;

function clampText(raw: string, maxLen: number): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

async function loadArabicFont(): Promise<ArrayBuffer | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2200);
    const cssRes = await fetch(
      "https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@600&display=swap",
      {
        signal: controller.signal,
        headers: {
          // Legacy UA yields direct .ttf URL compatible with Satori
          "User-Agent":
            "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
        },
      }
    );
    clearTimeout(timer);
    if (!cssRes.ok) return null;
    const cssText = await cssRes.text();
    const match = /src:\s*url\(([^)]+)\)\s*format\(['"]?(?:truetype|opentype)['"]?\)/i.exec(
      cssText
    );
    const fontUrl = match?.[1]?.replace(/^['"]|['"]$/g, "");
    if (!fontUrl) return null;

    const fontController = new AbortController();
    const fontTimer = setTimeout(() => fontController.abort(), 2200);
    const fontRes = await fetch(fontUrl, { signal: fontController.signal });
    clearTimeout(fontTimer);
    if (!fontRes.ok) return null;
    return await fontRes.arrayBuffer();
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);

  const kind = searchParams.get("kind") || "subject";
  const code = clampText(searchParams.get("code") || "RAIM", 16);
  const badge = clampText(searchParams.get("badge") || "", 32);
  const title = clampText(
    searchParams.get("title") || "Computer Science Study Platform",
    130
  );
  const subtitle = clampText(
    searchParams.get("subtitle") ||
      "Structured lecture notes, verified question banks, and live C# & C++ lab.",
    165
  );
  const meta = clampText(
    searchParams.get("meta") || "4-Year Computer Science Curriculum",
    72
  );

  const hasArabicText =
    ARABIC_RE.test(title) || ARABIC_RE.test(subtitle) || ARABIC_RE.test(meta);
  const arabicFontData = hasArabicText ? await loadArabicFont() : null;

  const headlineFontSize =
    title.length > 96 ? 34 : title.length > 62 ? 40 : 48;

  const kindLabel =
    kind === "question"
      ? "VERIFIED QUESTION"
      : kind === "lesson"
        ? "STRUCTURED UNIT"
        : "COURSE WORKSPACE";

  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#050505",
          backgroundImage:
            "radial-gradient(circle at 50% -15%, rgba(255,255,255,0.09), rgba(5,5,5,0) 62%)",
          padding: "36px",
          color: "#fafafa",
          fontFamily: arabicFontData
            ? '"IBM Plex Sans Arabic", sans-serif'
            : "system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#0b0b0d",
            border: "1px solid #242429",
            borderRadius: "28px",
            padding: "46px 52px",
            boxSizing: "border-box",
          }}
        >
          {/* Top Bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "14px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "40px",
                  height: "40px",
                  borderRadius: "11px",
                  backgroundColor: "#fafafa",
                  color: "#050505",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                R
              </div>
              <span
                style={{
                  fontSize: "28px",
                  fontWeight: 700,
                  letterSpacing: "-0.03em",
                  color: "#fafafa",
                }}
              >
                Raim
              </span>
              <span
                style={{
                  fontSize: "15px",
                  fontWeight: 600,
                  color: "#8e8e98",
                  border: "1px solid #27272c",
                  backgroundColor: "#121215",
                  borderRadius: "999px",
                  padding: "4px 12px",
                }}
              >
                v1.2
              </span>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <span
                style={{
                  fontSize: "16px",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "#e4e4e7",
                  backgroundColor: "#16161a",
                  border: "1px solid #303038",
                  borderRadius: "999px",
                  padding: "7px 18px",
                }}
              >
                {code}
              </span>
              {badge ? (
                <span
                  style={{
                    fontSize: "16px",
                    fontWeight: 700,
                    letterSpacing: "0.06em",
                    color: "#050505",
                    backgroundColor: "#fafafa",
                    borderRadius: "999px",
                    padding: "7px 18px",
                  }}
                >
                  {badge}
                </span>
              ) : null}
            </div>
          </div>

          {/* Center Editorial Content */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              marginTop: "12px",
              marginBottom: "12px",
            }}
          >
            <span
              style={{
                fontSize: "14px",
                fontWeight: 600,
                letterSpacing: "0.18em",
                color: "#71717a",
              }}
            >
              {kindLabel}
            </span>

            <div
              style={{
                display: "flex",
                fontSize: `${headlineFontSize}px`,
                fontWeight: 700,
                lineHeight: 1.24,
                letterSpacing: ARABIC_RE.test(title) ? "0" : "-0.028em",
                color: "#fafafa",
                direction: ARABIC_RE.test(title) ? "rtl" : "ltr",
              }}
            >
              {title}
            </div>

            {subtitle ? (
              <div
                style={{
                  display: "flex",
                  fontSize: "22px",
                  fontWeight: 400,
                  lineHeight: 1.5,
                  color: "#a1a1aa",
                  direction: ARABIC_RE.test(subtitle) ? "rtl" : "ltr",
                }}
              >
                {subtitle}
              </div>
            ) : null}
          </div>

          {/* Footer Bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              borderTop: "1px solid #1f1f24",
              paddingTop: "22px",
            }}
          >
            <span
              style={{
                fontSize: "18px",
                fontWeight: 500,
                color: "#a1a1aa",
                direction: ARABIC_RE.test(meta) ? "rtl" : "ltr",
              }}
            >
              {meta}
            </span>

            <span
              style={{
                fontSize: "17px",
                fontWeight: 500,
                letterSpacing: "0.02em",
                color: "#71717a",
              }}
            >
              raimcs.vercel.app
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      ...(arabicFontData
        ? {
            fonts: [
              {
                name: "IBM Plex Sans Arabic",
                data: arabicFontData,
                style: "normal",
                weight: 600,
              },
            ],
          }
        : {}),
      headers: {
        "Cache-Control":
          "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800",
      },
    }
  );
}
