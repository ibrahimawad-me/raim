# Raim — Project Specification

> **Architecture Principle:** Strict separation between UI engine (`src/app`, `src/components`, `src/lib`) and curriculum content (`src/content`). Adding a new subject, lecture, resource, or question set never requires modifying UI components.

---

## 1. Folder Structure

```text
raim/
├── DESIGN_SYSTEM.md              # Binding visual & interaction contract ("Quiet Precision")
├── PROJECT_SPEC.md               # Architecture, folder layout, and data schema
├── next.config.ts
├── tsconfig.json
├── package.json
└── src/
    ├── app/
    │   ├── layout.tsx            # Fonts (Inter, IBM_Plex_Sans_Arabic, JetBrains_Mono), providers, anti-FOUC theme script
    │   ├── globals.css           # Light/Dark CSS variables & Tailwind v4 theme tokens
    │   ├── page.tsx              # Home page (Hero, Latest Drops, 4-Year Curriculum Grid, Footer)
    │   └── subjects/
    │       └── [subjectId]/      # Future: Subject hub, lecture reader, question bank, exam-night sheet
    ├── components/
    │   ├── layout/
    │   │   ├── Navbar.tsx        # Frosted sticky header, subject switcher, EN/AR, theme, backup trigger
    │   │   └── Footer.tsx        # Minimal 1-line student footer + report link
    │   ├── home/
    │   │   ├── HomeClient.tsx    # Interactive home layout (Hero, Updates Strip, Curriculum Grid)
    │   │   ├── UpdatesStrip.tsx  # Latest Drops & Dropping Next strip
    │   │   └── SubjectCard.tsx   # Per-subject card rendered in native direction (RTL/LTR)
    │   ├── modals/
    │   │   └── BackupModal.tsx   # Data & Backup modal placeholder (expanded in Step 4)
    │   └── ui/
    │       └── SegmentedControl.tsx # Reusable macOS/iOS-style segmented control
    ├── content/
    │   ├── registry.ts           # Subject catalog, latest drops, upcoming releases, question count index
    │   └── subjects/             # Per-subject modular content bundles (lectures, PDFs, sheets, questions)
    │       ├── arabic-101.ts
    │       ├── mgt-101.ts
    │       ├── cs-101.ts
    │       └── math-101.ts
    ├── lib/
    │   ├── i18n.ts               # UI chrome EN/AR dictionary & direction helpers
    │   ├── storage.ts            # SSR-safe localStorage wrapper (theme, lang, lastVisited, mastery/progress)
    │   └── providers.tsx         # Client context for theme, UI language, and user progress (zero hydration mismatch)
    └── types/
        └── curriculum.ts         # Canonical TypeScript data schema
```

---

## 2. Core Data Schema (`src/types/curriculum.ts`)

### `Subject`
| Field | Type | Description |
| :--- | :--- | :--- |
| `id` | `string` | Unique URL slug (e.g. `cs-101`, `arabic-101`) |
| `code` | `string` | Academic course code (e.g. `CS 101`) |
| `title` | `string` | English title |
| `titleAr` | `string` | Arabic title |
| `level` | `1 \| 2 \| 3 \| 4` | Academic year (Level 1–4) |
| `semester` | `1 \| 2` | Academic semester |
| `lang` | `'ar' \| 'en'` | Native instructional language & card text direction |
| `updatedAt` | `string` | ISO date string of last content update |
| `verificationBadge` | `string` | Calm factual verification label (EN) |
| `verificationBadgeAr` | `string` | Calm factual verification label (AR) |
| `status` | `'live' \| 'coming-soon'` | Availability status |
| `description` | `string` | Concise 1-line factual scope (EN) |
| `descriptionAr` | `string` | Concise 1-line factual scope (AR) |
| `questionCount` | `number` | Pre-indexed question count for curriculum overview |
| `lectureCount` | `number` | Pre-indexed lecture count |

### `Lecture` & `LessonSection`
- **`Lecture`**: `id`, `subjectId`, `number`, `title`, `summary`, `updatedAt`, `sections: LessonSection[]`
- **`LessonSection`**: `id`, `number`, `title`, `guidingQuestion`, `content`, `codeSnippet?`, `examNote?`, `rememberBox?`, `quickSummary?`

### `PdfResource`
- `title`, `lectureNo`, `category: 'slides' | 'summary' | 'past-exam'`, `url`, `isNew?`

### `ExamNightSheet`
- `keyNumbers`: key figures, limits, or constants
- `distinctions`: side-by-side conceptual contrasts / common exam traps
- `keyFormulasOrProofs`: core rules, syntax patterns, or derivations

### `Question`
- `id`, `subjectId`, `lectureId`, `type: 'mcq' | 'tf'`, `sourceBadge: 'doctor' | 'past-exam' | 'ai-practice'`, `question`, `code?`, `options: string[]`, `correctAnswerText: string`, `hintAr?`, `explanation`, `conflictNote?`

---

## 3. Client Persistence & Hydration Safety (`src/lib/storage.ts`)

- Stored under versioned key `raim:state:v1` in `localStorage`.
- Persists:
  - `theme`: `'light' | 'dark'`
  - `uiLang`: `'en' | 'ar'`
  - `lastVisited`: `{ subjectId: string; lectureId?: string; updatedAt: string }` (defaults to `cs-101`)
  - `progress`: `Record<string, { answeredIds: string[]; masteredIds: string[]; completedLectureIds: string[] }>`
- SSR renders deterministic defaults; hydration synchronizes stored preferences in `useEffect` (with an inline `<head>` script setting `.dark` before first paint to eliminate dark-mode flash without hydration warnings).
