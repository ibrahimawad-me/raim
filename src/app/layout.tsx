import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import { IBM_Plex_Sans_Arabic, Inter, JetBrains_Mono } from "next/font/google";
import { RaimProvider } from "@/lib/providers";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { BackupModal } from "@/components/modals/BackupModal";
import { AboutModal } from "@/components/modals/AboutModal";
import { ReportModal } from "@/components/modals/ReportModal";
import { ShortcutsModal } from "@/components/modals/ShortcutsModal";
import { HowRaimWorksModal } from "@/components/modals/HowRaimWorksModal";
import { QuickPracticeModal } from "@/components/modals/QuickPracticeModal";
import { CommandPalette } from "@/components/modals/CommandPalette";
import { IntroOverlay } from "@/components/ui/IntroOverlay";
import { FocusModePill } from "@/components/ui/FocusModePill";
import { OfflinePill } from "@/components/ui/OfflinePill";
import { ToastBar } from "@/components/ui/ToastBar";
import "katex/dist/katex.min.css";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const ibmPlexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-arabic",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "https://raimcs.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Raim — Computer Science Study Platform",
  description:
    "Structured lecture notes, exam-night summaries, verified question banks, and a live C# & C++ sandbox for a 4-year Computer Science curriculum.",
  manifest: "/manifest.json",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Raim",
  },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Raim",
    title: "Raim — 4-Year Computer Science Study Platform",
    description:
      "Every lecture, verified exam bank, mistake vault, and live code sandbox in one quiet academic home.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Raim — 4-Year Computer Science Study Platform",
    description:
      "Every lecture, verified exam bank, mistake vault, and live code sandbox in one quiet academic home.",
  },
};

const PRE_HYDRATION_SCRIPT = `
(function() {
  try {
    var raw = localStorage.getItem('raim:state:v1');
    var theme = 'dark';
    var lang = 'ar';
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.theme === 'dark' || parsed.theme === 'light')) theme = parsed.theme;
      if (parsed && (parsed.uiLang === 'ar' || parsed.uiLang === 'en')) lang = parsed.uiLang;
    }
    var root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    root.style.colorScheme = theme;
    root.dataset.theme = theme;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  } catch (e) {}
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`dark ${inter.variable} ${ibmPlexArabic.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: PRE_HYDRATION_SCRIPT }} />
      </head>
      <body className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] antialiased">
        <RaimProvider>
          <IntroOverlay />
          <FocusModePill />
          <OfflinePill />
          <Navbar />
          <main className="relative z-[2] flex-1">{children}</main>
          <Footer />
          <CommandPalette />
          <BackupModal />
          <AboutModal />
          <ReportModal />
          <ShortcutsModal />
          <HowRaimWorksModal />
          <QuickPracticeModal />
          <ToastBar />
        </RaimProvider>
        <Analytics />
      </body>
    </html>
  );
}
