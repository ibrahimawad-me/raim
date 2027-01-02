# Raim Design System — Quiet Precision

> **Binding Contract:** Every component, layout, page, interaction, and state across Raim MUST strictly obey this specification. Deviations are treated as defects.

---

## Philosophy: "Quiet Precision"

Raim feels like a native Apple / Linear / Craft web application—calm, razor-sharp, spacious, and handcrafted. The interface recedes so the learner's focus stays entirely on the material. Clarity comes from typography, proportion, surface contrast, and whitespace—never visual noise.

---

## 1. Strict Anti-Slop Rules (Forbidden Patterns)

Never introduce any of the following anywhere in the application:

1. **No Emojis in UI Chrome:** Zero emojis in navigation items, headings, buttons, badges, empty states, status labels, or toasts. Use crisp `lucide-react` icons exclusively with `strokeWidth={1.6}`.
2. **No Decorative Gradients or Effects:** Zero purple/indigo gradients, neon glows, drop-shadow halos, ambient radial background blobs, glassmorphism-over-rainbow backdrops, or confetti animations.
3. **No Generic Dark-Navy Backgrounds:** Never use `#0B0F17`, `#0F172A`, or slate-blue tints in dark mode. Dark mode uses true neutral Apple obsidian/graphite tones only.
4. **No Unnecessary Card-in-Card Nesting:** Never wrap bordered cards inside bordered cards. Establish hierarchy with whitespace, typography scale, subtle hairline dividers, or muted surface fills (`--surface-subtle`).
5. **No Gimmicky Motion:** Never use hover jump offsets (`-translate-y-1`, `-translate-y-0.5`), bouncy spring keyframes, pulse animations on static UI, or shake animations. Keep motion understated, swift, and physical.
6. **No AI / Marketing Hype Copy:** Never use words like *"Supercharge"*, *"Unlock"*, *"Master effortlessly"*, *"Level up"*, or exclamation marks in UI chrome. Use short, calm, precise labels (e.g., `Continue`, `Review mistakes`, `14 of 40`, `Saved`).

---

## 2. Color Tokens

### CSS Custom Properties (`globals.css`)

```css
:root {
  /* Warm Editorial Light Surfaces */
  --bg-canvas: #F6F5F1;
  --surface-elevated: #FFFFFF;
  --surface-subtle: #EEECE6;
  --surface-nav: rgba(246, 245, 241, 0.84);
  --glass-lip: 0 1px 2px rgba(0, 0, 0, 0.03), 0 8px 24px -12px rgba(0, 0, 0, 0.06);

  /* Borders */
  --border-hairline: rgba(15, 23, 42, 0.08);
  --border-strong: rgba(15, 23, 42, 0.16);

  /* Typography */
  --text-primary: #111318;
  --text-secondary: #4B5563;
  --text-tertiary: #71717A;

  /* Actions */
  --btn-primary-bg: #111318;
  --btn-primary-fg: #FFFFFF;
  --btn-primary-hover: #262A34;
  --accent: #2563EB;
  --accent-fg: #1D4ED8;
  --accent-soft: rgba(37, 99, 235, 0.09);

  /* Semantic Status (feedback only, never decoration) */
  --status-correct: #15803D;
  --status-correct-bg: #ECFDF5;
  --status-wrong: #BE123C;
  --status-wrong-bg: #FFF1F2;
  --status-warning: #B45309;
  --status-warning-bg: #FFFBEB;
}

.dark {
  /* Surfaces */
  --bg-canvas: #09090B; /* Pure #000000 permitted for full-bleed dark canvases */
  --surface-elevated: #141416;
  --surface-subtle: #1D1D20;
  --surface-segment-active: #2C2C2E;
  --surface-nav: rgba(9, 9, 11, 0.75);

  /* Borders */
  --border-hairline: rgba(255, 255, 255, 0.09);
  --border-strong: rgba(255, 255, 255, 0.18);

  /* Typography */
  --text-primary: #F5F5F7;
  --text-secondary: #98989D;
  --text-tertiary: #6E6E73;

  /* Actions */
  --btn-primary-bg: #F5F5F7;
  --btn-primary-fg: #09090B;
  --btn-primary-hover: #E5E5EA;
  --accent: #0A84FF;

  /* Semantic Status (feedback only, never decoration) */
  --status-correct: #30D158;
  --status-correct-bg: rgba(48, 209, 88, 0.10);
  --status-wrong: #FF453A;
  --status-wrong-bg: rgba(255, 69, 58, 0.10);
  --status-warning: #FF9F0A;
  --status-warning-bg: rgba(255, 159, 10, 0.10);
}
```

### Token Reference Table

| Role | Light Mode | Dark Mode | Usage |
| :--- | :--- | :--- | :--- |
| **Page Canvas** | `#F6F5F1` | `#09090B` (or `#000000`) | Warm editorial app root background |
| **Elevated Surface** | `#FFFFFF` | `#141416` | Primary cards (`1px solid rgba(15,23,42,0.08)` + soft lift) |
| **Subtle Surface** | `#EEECE6` | `#1D1D20` | Recessed inputs, segmented tracks, secondary pills |
| **Code Slate Surface** | `#14171F` | `#14171F` | `.code-slate` dark syntax-highlighted code blocks in both themes |
| **Hairline Border** | `rgba(15, 23, 42, 0.08)` | `rgba(255, 255, 255, 0.09)` | Default 1px borders and dividers |
| **Strong Border** | `rgba(15, 23, 42, 0.16)` | `rgba(255, 255, 255, 0.18)` | Hover/active borders on interactive surfaces |
| **Primary Text** | `#111318` | `#F5F5F7` | Headings, body copy, primary values |
| **Secondary Text** | `#4B5563` | `#98989D` | Descriptions, metadata, subtitles |
| **Tertiary Text** | `#71717A` | `#6E6E73` | Placeholders, disabled text, quiet hints |
| **Primary Button** | `#111318` / `#FFFFFF` (hover `#262A34`) | `#F5F5F7` / `#09090B` (hover `#E5E5EA`) | Primary call-to-action |
| **System Accent** | `#2563EB` (`rgba(37,99,235,0.09)` / `#1D4ED8`) | `#0A84FF` | Active states, focus rings, links, selected indicator |
| **Correct / Mastered** | `#15803D` on `#ECFDF5` | `#30D158` (`10%` tint) | Verified correct answer, mastery state |
| **Wrong / Mistake** | `#BE123C` on `#FFF1F2` | `#FF453A` (`10%` tint) | Incorrect answer, error feedback |
| **Warning / Exam Trick / Flag** | `#B45309` on `#FFFBEB` | `#FF9F0A` (`10%` tint) | Flagged items, exam traps, caution notices |

**Semantic Color Rule:** Semantic hues are strictly reserved for genuine learning or system feedback. Never color-code categories or decorative cards with green/red/amber unless they represent real status.

---

### 3. Typography & Bilingual Excellence (EN / AR)

### Font Stack (`next/font/google`)
- **English / UI Sans:** `Inter` (`--font-inter`)
- **Arabic Sans:** `IBM_Plex_Sans_Arabic` (`--font-arabic`) with `-apple-system, "SF Arabic"` fallback — clean, architectural, balanced stroke weight; never blocky.
- **Monospace (Code, IDs, Shortcuts, Pure Numbers):** `JetBrains_Mono` (`--font-mono`)

### Strict Arabic Typography Rules (Non-Negotiable)
- **NEVER apply `font-mono` (`JetBrains Mono`) to Arabic text anywhere in the app** (including formulas, exam-night rules, breadcrumbs, badges, or hints). Monospace fallback stretches and breaks Arabic cursive glyphs.
- Arabic UI and Arabic course content MUST strictly use `IBM Plex Sans Arabic` (`var(--font-arabic), -apple-system, "SF Arabic", var(--font-inter), sans-serif`) with `letter-spacing: normal` (`0`).
- Wrap pure numbers, timers, dates, and Latin course codes inside Arabic sentences with `<span dir="ltr" className="font-mono tabular-nums">...</span>`.
- **100% Bilingual UI Chrome:** Switching the UI language to `AR` MUST translate 100% of interface chrome (buttons, tabs, subtitles, filter pills, badges, timestamps, empty states, modals, colophon, and footer) into natural, crisp Arabic—zero leftover English UI strings. Course *content* remains in its native instructional language (`dir="rtl"` for `arabic-101`, `dir="ltr"` for `cs-101` and `mgt-101`).

### Typographic Rules
- **Display & Section Headings:**
  - English (`dir="ltr"`): Tight negative letter-spacing `tracking-[-0.025em]`, `font-semibold`, balanced line height (`leading-[1.15]` to `leading-[1.25]`).
  - Arabic (`dir="rtl"`): **ALWAYS `tracking-normal` (`letter-spacing: 0`)**. Never apply negative letter-spacing to Arabic script—it disconnects cursive letterforms and breaks rendering.
  - Implementation pattern: `ltr:tracking-[-0.025em] rtl:tracking-normal` on all display and heading styles.
- **Reading Measure & Line Height:**
  - Body text, explanations, and question stems: `max-w-[68ch]` with generous `leading-[1.7]`.
- **Tabular Numerals (Mandatory):**
  - ALL timers, scores, percentages, question indices (`04 / 25`), progress counters, streaks, and stat readouts MUST apply `tabular-nums` (`font-variant-numeric: tabular-nums`) to prevent horizontal layout jitter.
- **RTL & Logical Properties (Mandatory):**
  - Always set `dir="rtl"` and `lang="ar"` when rendering Arabic mode, and `dir="ltr"` / `lang="en"` for English mode.
  - Use CSS/Tailwind logical properties everywhere: `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`. Never hardcode `ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*` for directional layout.
  - Mirror directional icons (e.g., `ChevronRight`, `ArrowRight`) in RTL with `rtl:rotate-180`.

---

## 4. Surfaces, Spacing, Components & Motion Craft

### Surface & Border Hierarchy
- **Sticky Navbar:** Frosted translucent glass:
  ```
  bg-white/75 dark:bg-[#09090B]/75 backdrop-blur-xl backdrop-saturate-150 border-b border-[var(--border-hairline)]
  ```
- **Primary Cards & Panels:** `bg-[var(--surface-elevated)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8`
- **No heavy drop shadows:** Rely on 1px hairline borders and surface contrast. Use `shadow-xs` only where physical separation is needed (e.g., active segmented control pill, popover menus).

### Border Radius Hierarchy
| Element | Class | Value |
| :--- | :--- | :--- |
| Outer cards, panels, modals | `rounded-2xl` | `16px` |
| Option buttons, text inputs, segmented tracks | `rounded-xl` | `12px` |
| Segmented items, small buttons, compact badges | `rounded-lg` | `8px` |
| Status pills, filter chips, icon buttons | `rounded-full` | `9999px` |

### Segmented Controls (Fluid Sliding iOS / macOS Style)
- Track: `bg-[#EFEFF1] dark:bg-[#1D1D20] p-1 rounded-xl inline-flex items-center relative`
- Sliding active pill indicator: positioned smoothly via `translateX` + measured `width` (`bg-white dark:bg-[#2C2C2E] shadow-xs rounded-lg transition-[transform,width] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]`) in both LTR and RTL.
- Inactive segment: `text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-transparent`

### Keynote Optical Craft
- **3.2-Second Optical Intro (`IntroOverlay`):** Pure obsidian (`#000000`) backdrop, horizontal aperture hairline drawing in, subtle `Raim` wordmark focus-and-sweep reveal with `Engineered by Ibrahim Awad` underneath, smooth fade-out at 3.2s + instant `Skip` button. Auto-plays once per browser tab (`sessionStorage`), with a quiet `Intro` replay button in the navbar. Respects `prefers-reduced-motion`.
- **Border-Only Specular Cursor Glow (`.specular-card`):** Cursor-following highlight masked strictly to the `1px` outer border (`mask-composite: exclude` / `-webkit-mask-composite: xor`). NEVER paint circular radial fills across card interiors (prevents OLED banding).
- **Clean Print Stylesheet (`@media print`):** Exam Night sheets strip navigation, tabs, buttons, and footer, rendering crisp black-on-white typography with `break-inside: avoid` on cards.

### Interactive Controls & Focus
- **Primary Button:** High-contrast neutral fill (`bg-[#1D1D1F] text-white hover:bg-[#333336] dark:bg-[#F5F5F7] dark:text-[#09090B] dark:hover:bg-[#E5E5EA]`).
- **Secondary Button:** `bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)]` or crisp hairline outline on elevated surface.
- **Focus Ring:** Crisp accessible focus outline using System Accent: `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0071E3] dark:focus-visible:ring-[#0A84FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]`.

### Motion & Tactile Feedback
- **Standard Transition:** `transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]` (prefer `transition-colors` / `transition-transform` over `transition-all` when animating specific properties).
- **Tactile Press Feedback:** `active:scale-[0.985]` on interactive buttons and option cards.
- **Reduced Motion:** Respect `prefers-reduced-motion: reduce`.

### Whitespace & Layout Rhythm
- **Card Padding:** `p-6` to `p-8` on primary cards.
- **Section Rhythm:** `gap-6` (`24px`) between major sections; `gap-3` (`12px`) between stacked interactive options.
- **Page Containers:** Clean centered containers (`max-w-5xl` for workspace/dashboard views, `max-w-3xl` for focused reading/exam sessions) with `px-4 sm:px-6` horizontal breathing room.

### Iconography
- Library: `lucide-react` exclusively.
- Stroke width: `strokeWidth={1.6}` everywhere.
- Sizes: `16px` (`w-4 h-4`) inline with text/buttons; `18px–20px` (`w-5 h-5`) for navigation/header actions.

---

## 5. Mandatory Visual Self-Audit (After Every Step)

After implementing any feature or page, open the running application in the browser and explicitly verify all four gates before considering the step complete:

1. **Zero Slop Check:** Are there ANY emojis, purple/neon gradients, dark-navy backgrounds, hover jumps, hype copy, or cramped card-in-card borders? If any exist, remove them immediately.
2. **Bilingual & RTL Integrity:** Does Arabic (`dir="rtl"`) render with `IBM Plex Sans Arabic`, cleanly connected glyphs (zero negative letter-spacing), properly mirrored logical spacing/margins, and flipped directional icons?
3. **Light & Dark Mode Parity:** Does Light Mode (`#F5F5F7` canvas, `#FFFFFF` cards, crisp hairlines) look just as refined, legible, and calm as Dark Mode (`#09090B`/`#000000` canvas, `#141416` cards)?
4. **Visual Calm & Responsiveness:** Do cards, buttons, segmented controls, `tabular-nums` readouts, and typography look uncluttered, aligned, and cohesive across both desktop and mobile viewports?
