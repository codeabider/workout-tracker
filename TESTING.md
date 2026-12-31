# Testing — Workout Tracker

Derived from acceptance criteria in `PLAN.md`. Results are recorded per milestone;
previous results are preserved.

## Commands

```bash
npm run lint
npx tsc -b --noEmit
npm test
npm run build
```

Rendered checks use headless Chrome over CDP against `npm run dev -- --port 5187`
with a seeded `workout-tracker:v1` state (dark + light, 320–1440 px). Scripts live
in the session temp directory and are never committed.

## Audit remediation A1 — Responsive, typography, colour (2026-12-31)

Scenarios and expected outcomes:

| # | Scenario | Expected |
|---|---|---|
| A1.1 | For every view (Day/Week/Month/Year/Progress/Body) at 320, 390, 640, 768, 900, 960, 1024, 1280, 1440 px, light and dark | Period title does not intersect `Today`, arrows or the view nav; no horizontal scroll |
| A1.2 | Phone week range label at 390/320 px | Short label (`Dec 28 – Jan 3` / `Dec 28 '26 – Jan 3 '27`), complete text, no ellipsis; `Today` sits inline with arrows |
| A1.3 | Phone Month view | Cells show day + compact activity marks; readable metric agenda lists below the grid; tapping a cell opens Day dialog |
| A1.4 | Phone Year view | Compact 3-column month index with activity counts; tapping a month opens Month view; mini-month grids render at ≥640 px |
| A1.5 | Every visible text node in all views | No functional text below 11px; no WCAG AA contrast failure on solid backgrounds in either theme |
| A1.6 | Interactive targets | No target below 24×24 px; prev/next, header icon buttons, bottom nav and phone `Today` are ≥44 px; Week tabs ≥24 px |
| A1.7 | Unit tests, types, lint, build | `npm test` 50/50, lint 0 warnings (no jsx-key), tsc clean, build passes |

### A1 results (2026-12-31)

- Automated rendered sweep: **108/108** theme × width × view rows clean —
  0 overlaps, 0 horizontal overflow, 0 targets <24 px, 0 text <11 px, 0 clipped
  titles, 0 real contrast failures. The only contrast flags are text sitting on
  the sunrise gradient (background-image is not evaluated by the script); dark
  `--on-brand` on the brand gradient is 5.27–10.77:1 by calculation.
- Visual spot checks (light, 1440 / 390 px): Week, Month, Year, Day. Tablet
  768/900/960 px: toolbar stacked below the title, no overlap.
- `npm run lint` ✅ (0 warnings) · `npx tsc -b --noEmit` ✅ · `npm test` 50/50 ✅ ·
  `npm run build` ✅ (chunk-size warning remains; addressed in A2).
- Console errors: 0; runtime exceptions: 0.

## Audit remediation A2 — Layout, distill, dialogs, splitting (2026-12-31, done)

| # | Scenario | Expected |
|---|---|---|
| A2.1 | Open each dialog (Day modal, Import, Profile, Edit schedule, Profile prompt) | Focus moves inside, Tab cycles, Escape closes, focus returns to the trigger |
| A2.2 | Stacked confirmation inside Day modal / account menu | Escape closes only the top confirmation; focus returns to its trigger |
| A2.3 | Destructive actions (remove plan type, remove one-off, delete log, delete all data) | In-app confirmation dialog; no native `window.confirm` |
| A2.4 | Day view heading order | `h1` → `h2` → `h3` with no skipped level |
| A2.5 | Progress build + view | Progress views load lazily; main chunk under 500 kB; no warning; views render identically |
| A2.6 | Year/Month/Week/Progress layout at 1440/768/390 | No nested card borders in Year, Progress, Day; Week cards size to content; no overflow |

## Audit remediation A3 — Copy, polish, re-audit (2026-12-31, done)

| # | Scenario | Expected |
|---|---|---|
| A3.1 | Weight/BMI chart y-axis ticks | At most one decimal (two only for sub-unit ratio charts) |
| A3.2 | Body helper copy | ≤ ~80 characters per line, 12px text, constrained measure |
| A3.3 | Detector + rendered re-audit | Score improves; remaining findings explained |

### A2 results (2026-12-31)

Automated headless-Chrome interaction suite (`wt-audit/verify-a2.mjs`): **16/16 passed**, 0 console errors, 0 exceptions.

| # | Evidence | Result |
|---|---|---|
| A2.1 | Profile, Edit schedule, Import, Day modal: focus moves inside (`Close` button/first field), Tab wraps last→first and Shift+Tab first→last, Escape closes and restores the trigger (including mobile header menu) | Pass |
| A2.2 | Day modal → Delete log → alertdialog focuses **Cancel**; Escape closes only the confirm; Day modal stays open and focus returns to "Delete log"; "Remove Strength" confirm shows correct title/message, Escape cancels, Day modal Escape closes | Pass |
| A2.3 | No `window.confirm` in `src` (only the `ConfirmDialog` doc comment); destructive actions use `role="alertdialog"` with title/description and safe focus | Pass |
| A2.4 | Day view heading sequence `["H1","H2"]` — no skipped level | Pass |
| A2.5 | Build: main `index-*.js` 372.86 kB (110.15 kB gzip), lazy chunks: DayModal 97.56 kB, BodyTrends 18.17 kB, ProgressCharts 14.50 kB, WorkoutProgress 13.38 kB, ImportDataDialog 11.48 kB, ProfilePrompt 2.47 kB; **no >500 kB warning** | Pass |
| A2.6 | Rendered sweep (108 rows): 0 overlap, 0 overflow, 0 targets <24 px, 0 text <11 px, 0 real contrast failures, 0 clipped titles | Pass |
| — | `npm run lint` ✅ 0 warnings · `npx tsc -b --noEmit` ✅ · `npm test` 50/50 ✅ · `npm run build` ✅ | Pass |

Visual spot checks: Day view flattened sections (390 px), Progress Workout (1440 px), Year flat grid (1440 px), Month (768 px), delete-log confirmation dialog. Also fixed a chart x-label collision (`Dec 18`/`Dec 30`) found in the Progress screenshot by raising the label gap to 64 px, and reduced Month sm gaps so "Recovery" fits at 768 px.

### A3 results (2026-12-31)

| # | Scenario | Evidence | Result |
|---|---|---|---|
| A3.1 | Weight/BMI chart y-axis ticks | `formatTick`: whole numbers for spans ≥20, 1 decimal for ≥0.3, 2 only for sub-unit ratios; Progress screenshot shows 12.6 / 12.3 / 11.9 | Pass |
| A3.2 | Body helper copy | `BodyMeasurementsForm`, `ProfileForm`, `BodyTrends` helpers now 12px (`text-xs`), shortened, `max-w-[52–62ch]`; long BodyTrends captions wrap at 62ch | Pass |
| A3.3 | Detector + rendered re-audit | `impeccable detect --json` on 25 changed source files → `[]`; `detect --json --changed` → `[]` (advisory `bounce-easing` found and fixed in `pop-in`); re-audit sweep 38 states → 0 overflow/unnamed/unlabeled/tiny targets/tiny text/heading skips/clipping (2 false positives are an `sr-only` label); re-audit score **19/20**, 0 P0–P2, 3 P3 advisories recorded in `.impeccable/audit/2026-12-31T08-23-55Z__workout-tracker-reaudit.md` | Pass |
| — | Extra polish from review | Progress chart x-labels `Dec 18`/`Dec 30` collision fixed (min gap 52→64 px); "Recovery" fits Month cells at 768 px (tighter gaps); Week truncated text has `title` tooltips; emerald check disks use AA-contrast `emerald-600`; `pop-in` easing overshoot removed | Done |
| — | Final gates | `npm run lint` ✅ 0 warnings · `npx tsc -b --noEmit` ✅ · `npm test` 50/50 ✅ · `npm run build` ✅ (main 372.91 kB / 110.16 kB gzip, no chunk warning) | Pass |

Not verified: real devices/Safari/Firefox, screen-reader pass, Lighthouse/runtime profiling, Supabase/auth paths (local mode). Re-audit was performed by the same model (no subagent), per the single-model workflow.

## Visual refresh V1 — pastel palette + Barlow stat typography (2026-12-31)

| # | Scenario | Expected |
|---|---|---|
| V1.1 | Both themes (pastel dawn light, inky plum dark) across Day/Week/Month/Year/Progress | Pastel brand gradient + pastel category fills; AA text contrast on solid surfaces; no tiny text/overflow/overlap regressions |
| V1.2 | Typography | Barlow loads for UI/body; Barlow Condensed loads for period titles, dialog titles, KPI values, day numbers; `tabular-nums` produces equal-width digits |
| V1.3 | Chart/dot hues | `--chart-*` soft hues for chart lines, donut, dots; text labels use AA `--data-*` inks |
| V1.4 | Gates | lint 0 warnings, tsc clean, 50/50 tests, build passes with fonts fingerprinted, detector clean |

### V1 results (2026-12-31)

- Fonts loaded in headless Chrome: Barlow 400/500/600/700 + Barlow Condensed 600/700; all `document.fonts` entries status `loaded`. Tabular numerals measured in the DOM: Barlow `11111`/`88888` both 107.6px and Barlow Condensed both 95.0px with `.tabular-nums` (proportional without it).
- Rendered sweep (`verify-fix.mjs`): **108/108** rows clean — 0 overlap, 0 overflow, 0 targets <24 px, 0 text <11 px, 0 real contrast failures; the only flags are `on-brand` text on pastel gradient badges (background-image not evaluated by the script; calculated 9.83–12.08:1).
- Interaction suite (`verify-a2.mjs`): 16/16, 0 console errors/exceptions.
- Detector on changed files → `[]`.
- Build: main `index-*.js` 372.32 kB (109.98 kB gzip), fonts emitted as hashed `.woff2` assets (latin + latin-ext, 12 files, ~168 kB), no chunk warning.
- Visual spot checks: light/dark 1440 px (Week, Month, Year, Progress, Day modal) and 390 px (Week, Month, Year, Progress, Day).
- Mobile period title adjusted to 22px Condensed so the year-crossing week label fits on one line at 390 px.

## Production demo mode D1 — done (2026-12-31)

| # | Scenario | Expected |
|---|---|---|
| D1.1 | Login screen with Supabase env configured | A clear "Try demo" action near the sign-in form; normal sign-in options unchanged |
| D1.2 | Activate demo | App opens without auth; empty state shows onboarding; seeded demo state loads; reload stays in demo |
| D1.3 | Data in demo | Edits persist to `localStorage['workout-tracker:v1']`; no Supabase requests/sync phase; sync UI hidden |
| D1.4 | Exit demo | Header / mobile menu has a sign-in control that returns to Login without deleting demo data |
| D1.5 | Regression | Normal sign-in path still gates on auth/sync; localhost (unconfigured) unaffected |

### D1 results (2026-12-31)

Built with dummy `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` and a production preview (`vite preview`), driven at 1440 px and 390 px in headless Chrome (`wt-audit/verify-demo.mjs`): **14/14 passed**, 0 console errors, 0 exceptions.

| # | Evidence | Result |
|---|---|---|
| D1.1 | Login renders "Sign in to Workout Tracker" with the normal Email → Send magic link form **and** the pastel "Try demo — no sign-in" button + caption "Explore the tracker right away. Data stays in this browser." Auth client chunk loads lazily on Login (`dist-*.js`) | Pass |
| D1.2 | Clicking Try demo opens onboarding ("Which days do you work out?", Step 1 of 2) with a `Demo · Sign in` exit button; flag `workout-tracker:demo = '1'`; reload stays in demo (no Login). No Supabase/auth chunk requested during demo entry or demo reloads. With seeded `workout-tracker:v1` state, demo opens directly on the Week view | Pass |
| D1.3 | Real typing edit in Progress > Body ("Today's body weight" 75.1 → 77.7 + Enter) persisted to `localStorage['workout-tracker:v1']` (`bodyWeights[today] = 77.7`), latest weight updated; reload shows still demo with 77.7 intact. No network requests to Supabase | Pass |
| D1.4 | Mobile (390 px): Demo pill in header + mobile menu shows a Sign in row ("Leave demo mode — data stays on this device"). Desktop: `Demo · Sign in` returns to Login, clears the demo flag, keeps `workout-tracker:v1`; reload shows Login; re-entering demo restores the existing local data without onboarding | Pass |
| D1.5 | Unconfigured dev server (localhost): dialog suite 16/16, rendered sweep 36 rows with 0 real flags, 0 console errors. Configured preview with no session still shows Login (auth gating intact) | Pass |
| — | Configured production build: main `index-*.js` 367.68 kB (108.03 kB gzip) + lazy Supabase chunk `dist-*.js` 219.29 kB (56.87 kB gzip) loaded only when auth is used; lazy DayModal/Progress/Import/ProfilePrompt chunks unchanged; **no >500 kB warning**. Default build: main 367.39 kB (107.87 kB gzip) | Pass |
| — | Gates: `npm run lint` ✅ 0 warnings · `npx tsc -b --noEmit` ✅ · `npm test` 50/50 ✅ · `npm run build` ✅ · detector on changed files → `[]` | Pass |

Implementation notes: `src/lib/demo.ts` owns the flag; `useAuthSession(enabled)` skips `getSession`/listener in demo; `getSupabase()` now lazily imports `@supabase/supabase-js` (so demo never downloads auth code and the configured build clears the chunk warning); `DemoExitButton` is shared by the header and onboarding screen, and `MobileHeaderMenu` gained `demoMode` / `onExitDemo`.

Not verified: real magic-link / password / Google sign-in against a live Supabase project (no credentials in this environment); those handlers were only type-checked and their lazy client fetch confirmed on the Login page.
