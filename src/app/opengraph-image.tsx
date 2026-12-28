import { ImageResponse } from "next/og";
import { SUBJECTS } from "@/content/registry";

export const alt = "Raim — 4-Year Computer Science Study Platform";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const totalQuestions = SUBJECTS.reduce((sum, s) => sum + s.questionCount, 0);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#000000",
          backgroundImage:
            "radial-gradient(ellipse 80% 55% at 50% -10%, rgba(255,255,255,0.11), rgba(0,0,0,0) 68%)",
          padding: "36px",
          color: "#F5F5F7",
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
          position: "relative",
        }}
      >
        {/* Subtle Architectural Outer Frame */}
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            borderRadius: "28px",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.012) 100%)",
            padding: "46px 56px",
            position: "relative",
          }}
        >
          {/* Corner + Architectural Registration Marks */}
          <div
            style={{
              position: "absolute",
              top: "18px",
              left: "24px",
              color: "rgba(255,255,255,0.24)",
              fontSize: "16px",
              fontFamily: "monospace",
              display: "flex",
            }}
          >
            +
          </div>
          <div
            style={{
              position: "absolute",
              top: "18px",
              right: "24px",
              color: "rgba(255,255,255,0.24)",
              fontSize: "16px",
              fontFamily: "monospace",
              display: "flex",
            }}
          >
            +
          </div>
          <div
            style={{
              position: "absolute",
              bottom: "18px",
              left: "24px",
              color: "rgba(255,255,255,0.24)",
              fontSize: "16px",
              fontFamily: "monospace",
              display: "flex",
            }}
          >
            +
          </div>
          <div
            style={{
              position: "absolute",
              bottom: "18px",
              right: "24px",
              color: "rgba(255,255,255,0.24)",
              fontSize: "16px",
              fontFamily: "monospace",
              display: "flex",
            }}
          >
            +
          </div>

          {/* Top Bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "8px 18px",
                borderRadius: "999px",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                backgroundColor: "rgba(255, 255, 255, 0.04)",
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  backgroundColor: "#30D158",
                }}
              />
              <span
                style={{
                  fontSize: "14px",
                  letterSpacing: "0.18em",
                  color: "#A1A1AA",
                  fontFamily: "monospace",
                }}
              >
                4-YEAR COMPUTER SCIENCE ARCHITECTURE
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: "6px 14px",
                borderRadius: "10px",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                fontSize: "14px",
                color: "#A1A1AA",
                fontFamily: "monospace",
              }}
            >
              v1.0
            </div>
          </div>

          {/* Center Hero Wordmark & Stats */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-start",
              gap: "20px",
              marginTop: "8px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "18px",
              }}
            >
              <span
                style={{
                  fontSize: "104px",
                  fontWeight: 700,
                  letterSpacing: "-0.04em",
                  lineHeight: 1,
                  color: "#F5F5F7",
                }}
              >
                Raim
              </span>
            </div>

            <div
              style={{
                fontSize: "30px",
                fontWeight: 400,
                color: "#A1A1AA",
                letterSpacing: "-0.015em",
                lineHeight: 1.35,
              }}
            >
              Every lecture, bank, and lab. One quiet academic home.
            </div>

            {/* Verified Stats Pill */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "16px",
                marginTop: "10px",
                padding: "14px 24px",
                borderRadius: "999px",
                border: "1px solid rgba(255, 255, 255, 0.14)",
                backgroundColor: "rgba(10, 10, 12, 0.9)",
                fontSize: "18px",
                color: "#E4E4E7",
              }}
            >
              <span style={{ fontWeight: 600, color: "#FFFFFF" }}>
                {totalQuestions}+ Verified Questions
              </span>
              <span style={{ color: "rgba(255,255,255,0.28)" }}>·</span>
              <span>Live C++ Sandbox</span>
              <span style={{ color: "rgba(255,255,255,0.28)" }}>·</span>
              <span style={{ color: "#30D158" }}>Offline-Ready</span>
            </div>
          </div>

          {/* Bottom Hairline Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
              paddingTop: "22px",
              borderTop: "1px solid rgba(255, 255, 255, 0.09)",
              fontSize: "16px",
              color: "#71717A",
            }}
          >
            <span style={{ color: "#A1A1AA" }}>
              Designed &amp; Built by Ibrahim Awad
            </span>
            <span style={{ fontFamily: "monospace", color: "#71717A" }}>
              EN · AR · ZERO LOGIN WALL
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
