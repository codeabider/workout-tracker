# Knowledge — Workout Tracker (working summary)

Deep architecture, Supabase/RLS and sync details live in `project-tech.md`.
This file records what a model needs to continue the UI/UX + metrics refresh.

## Stack & constraints

- React 19 + TypeScript 7 + Vite 8 + Tailwind CSS v4 (CSS-first tokens in
  `src/index.css`), lucide-react icons, @dnd-kit for PlanEditor reorder.
- State: single `AppState` document in `App.tsx`; persisted under
  `workout-tracker:v1`, sync timestamp `workout-tracker:v1:updatedAt`, theme
  `workout-tracker:theme`. Never rename or reshape these keys.
- Optional Supabase cloud sync is env-gated; do not touch auth/sync for UI work.
- All domain logic lives in `src/lib/*` and is pure; tests live next to it as
  `*.test.ts` (Vitest, `npm test`).
- The audit pass was committed on local `main` (not pushed); the older
  `agent/ui-ux-metrics-refresh` branch pointer still exists at `8f61607`. Do not
  push unless the user asks.
- `src/lib/ui.ts` holds shared button/field/eyebrow classes; `focusRing` is the
  exported focus-visible ring used by `ConfirmDialog`.

## Directory map (relevant)

```
src/
  App.tsx                     # state, routing, dialogs, mutations; lazy-loads heavy views/dialogs
  types.ts                    # AppState, DayPlan, WorkoutLog, ExerciseResult...
  data/exercises.ts           # 29 exercises (21 strength, 2 cardio, 6 recovery)
  data/exerciseGuides.ts      # form guides for every exercise (why, setup, steps, mistakes, breathing)
  lib/metrics.ts              # volume, e1RM, period summaries, muscle areas (tested)
  lib/progress.ts             # exerciseProgress/activityHistory/range summary
  lib/range.ts                # HistoryRange helpers (last X days/weeks/months/years)
  lib/measurements.ts         # cm/inch, body fat (Navy/BMI), BMI, WHtR
  lib/plans.ts                # plans, one-off overlay, section building
  lib/storage.ts              # load/normalize/save state
  lib/ui.ts                   # shared button/field/label/focus classes
  hooks/useDialog.ts          # shared modal focus/trap/Escape/restore/stack
  hooks/useCloudSync.ts, hooks/useAuthSession.ts
  components/ConfirmDialog.tsx  # in-app alertdialog replacing window.confirm
  components/WorkoutProgress.tsx, ProgressCharts.tsx, BodyTrends.tsx
  components/DayView.tsx, WeekCalendar.tsx, MonthCalendar.tsx, YearCalendar.tsx
  components/DayModal.tsx     # track + edit plan + body dialog + form-guide fold
  components/PlanEditor.tsx   # add/remove, DnD order, targets
  components/ImportDataDialog.tsx, ProfilePrompt.tsx, MobileHeaderMenu.tsx, AccountMenu.tsx
```

## Data flow

`App.tsx` loads state via `loadState()`; every mutation is a functional
`setState` producing a new state object; a `useEffect` saves it. Calendars and
progress views are read-only projections of `state`; the month/week/year cells
open `DayModal`, which owns plan/log/body editing. All new summary/metric
helpers must be pure functions of `logs`, `plans`, `datePlans`, body maps and
range, so they are testable and sync automatically.

## Metric rules (R1)

- Working set = finite numeric value **> 0** (0, blank, negative are ignored).
- Volume load = value × weight, where per-hand dumbbells multiply by 2 (both
  hands); EZ-bar (`total`) uses weight as-is; unweighted exercises add 0.
- Estimated 1RM = Epley: `weight × (1 + reps / 30)` for weighted rep sets
  (reps 1–15 for the headline estimate — higher-rep sets are excluded as
  unreliable); rounded to 0.1 kg. Always labelled as an estimate.
- Reps/minutes/seconds are summed independently (`reps`, `timedMinutes` only
  for `mins`? see `metrics.ts` implementation).
- Plan completion: planned type-sessions in the range (recurring merged with
  date one-offs) that have a matching logged section; one-off logged workouts
  without a plan count as extra sessions, not in the denominator.
- Strength muscle balance: each strength exercise maps to one primary area
  (`back`, `chest`, `shoulders`, `arms`, `core`, `legs`, `full-body`); count
  working sets in the range.

## Form guides

- `src/data/exerciseGuides.ts` is the single source of form copy, equipment and
  primary area. `src/data/exerciseGuides.test.ts` enforces one guide per catalog
  exercise with all sections non-empty, valid area for strength exercises, and
  no leftover camera/project wording from the sibling workout-buddy copy.
- UI today: `DayModal.tsx` (`TrackPanel`) renders an expandable
  `<details>` form-guide fold per planned exercise (why, setup, steps, clean-form
  standard, common mistakes, breathing) using token classes. There is no
  standalone guide dialog/button in the current code — the R3 dialog plan was not
  built.

## Palette + typography (2026-12-31 — Butter & Plum + Barlow)

- **Fonts**: self-hosted in `src/assets/fonts/` (fetched with the impeccable
  `font-fetch` helper): Barlow 400/500/600/700 for UI/body (`font-sans`,
  default) and Barlow Condensed 600/700 as `font-stat`. `@font-face` rules live
  at the top of `src/index.css` with relative `./assets/fonts/...` URLs so Vite
  fingerprints them. Use `font-stat` only for display/stat roles — period h1s,
  dialog titles, card titles, KPI/stat values, Week day numbers, big
  weight/BF/measurement readouts, donut centre. Body/labels stay Barlow.
  `tabular-nums` is supported by both families (verified in DOM).
- **World**: portfolio-inspired **Butter & Plum**, with pink/rose removed on
  request. Butter-cream paper + deep plum in the day theme; aubergine +
  butter-gold actions at night; butter/peach/lilac pastel brand gradient;
  coral, teal, sky, mint, sand and lilac category tones (weight is sand/amber,
  never pink).
- **Light theme** (`:root`): `--canvas #fbf4dc`, `--surface #fff9ea`,
  `--surface-2 #fbf2da`, `--surface-3 #f3e6c6`; inks `#3b1e45 / #553360 /
  #6e5478 / #776080`; lines `#e8dcc6 / #cfbea3`; `--accent #4a2255` with
  `--on-accent #fff8e6`; brand gradient `#fbe9b0 → #ffd9c2 → #dcd2f5` with
  `--on-brand #3b1e45`; data inks `#ae4532 (strength), #2f6796 (cardio),
  #1f7466 (recovery), #8a5a12 (weight), #6b4b9c (bodyfat), #405c9c (bmi),
  #177377 (measure)`; chart hues `#c9644a/#4f88bb/#348d78/#b07620/#9276cf/
  #5f83cc/#2e9093`; pastel fills `#ffd9c2/#c2e4f2/#c9ecd8/#f5ddb0/#dcd2f5/
  #cfdcf6/#c5ebe3` plus `--pastel-butter #fbe9b0`; danger `#a63a3a` /
  `#852d2d` with `--on-danger #fff8e6`; scrim `rgb(59 30 69 / .55)`.
- **Dark theme** (`.dark`): `--canvas #1d1329`, `--surface #2a1d3d`,
  `--surface-2 #332547`, `--surface-3 #40305a`; lines `#443353 / #5e4a6c`;
  cream inks `#fbf2e2 / #e3d3e6 / #bdaac9 / #b29dbf`; `--accent #f6ce8e`
  (butter gold) with `--on-accent #2a1630`; brand gradient `#efd291 → #f0b79e
  → #b4a6ea` with `--on-brand #2a1630`; data/chart inks `#f29a82/#9cc7e4/
  #9bd3be/#efd291/#c3b0f0/#a8c4f0/#86d9d2`; danger `#ff9b98` / `#ffb3ad` with
  `--on-danger #2a1630`; scrim `rgb(12 7 20 / .86)`. **Pastel fills are
  overridden in dark** to deep muted tints (`#5c3b33/#31485e/#2f4f49/#574a2c/
  #443b61/#364866/#2e5050/#584826`) so `/30–/80` chips keep AA text contrast.
- **Roles**: use `data-*` for coloured text/icons and delta chips; `chart-*`
  for chart strokes, donut segments and dots (≥3:1 on light surface);
  `pastel-*` as backgrounds/badges with opacity utilities (`bg-pastel-strength/30`);
  `bg-accent text-on-accent` for primary buttons and selected tabs/segmented
  controls (plum day, butter-gold night); `bg-scrim` for modal overlays;
  `text-danger` / `bg-danger` + `text-on-danger` for destructive actions.
  `--ambient-a/b/c` (peach/lilac/mint day, gold/violet/teal night) feed
  `AmbientBackdrop`; `--selection` styles `::selection`. `--shadow-brand` and
  `--elev-*` are plum-tinted in light.
- No pink/rose/magenta tokens or Tailwind palette colour classes in components
  (`amber-500`, `emerald-600`, `rose-*` are out — only the Google OAuth logo
  keeps brand hex colours). `favicon.svg` is plum `#4a2255` with cream
  `#fff8e6` dumbbell.
- `index.html` theme-color meta and inline theme bootstrap use the canvas
  colours `#fbf4dc` (light) / `#1d1329` (dark); keep in sync if `--canvas`
  changes. Theme localStorage key and dark-by-default behaviour are unchanged.

## Demo mode + lazy Supabase client (2026-12-31)

- **Flag**: `localStorage['workout-tracker:demo'] === '1'`, helpers `isDemoMode()` /
  `setDemoMode(on)` in `src/lib/demo.ts`. Additive key; never touches
  `workout-tracker:v1`, `workout-tracker:v1:updatedAt` or `workout-tracker:theme`.
  If storage is blocked, demo still works for the current page load.
- **Gating in `App.tsx`**: `demoMode` state (initialized from `isDemoMode()`),
  `useAuthSession(!demoMode)`, `useCloudSync({ enabled: configured && !demoMode,
  userId: demoMode ? null : userId })`, and the authLoading / Login / SyncScreen
  early returns are skipped while `demoMode`. `handleSignOut` / AccountMenu never
  render in demo. `enterDemoMode` sets flag + state; `exitDemoMode` clears flag +
  state and returns to Login, keeping demo data in localStorage.
- **Entry/exit UI**: `Login.tsx` accepts `onTryDemo` and renders the pastel
  "Try demo — no sign-in" button under the sign-in form; `DemoExitButton.tsx`
  ("Demo · Sign in") appears in the desktop header and the onboarding top-right;
  `MobileHeaderMenu` takes `demoMode` + `onExitDemo` and shows a Sign in row
  ("Leave demo mode — data stays on this device"). A small Demo pill shows next
  to the wordmark on phones.
- **Lazy Supabase**: `src/lib/supabase.ts` exports `getSupabase(): Promise<SupabaseClient | null>`
  which dynamically imports `@supabase/supabase-js` (separate ~219 kB chunk,
  `dist-*.js`). Callers (`useAuthSession`, `Login` handlers, `AccountMenu`,
  `App.handleSignOut`, `lib/sync.ts`) must `await getSupabase()`. Demo mode never
  calls it, so the auth chunk is never downloaded; unconfigured localhost also
  never loads it.
- **Build note**: even the unconfigured build emits the lazy Supabase chunk (it
  is not loaded); configured build: main ~368 kB + lazy Supabase ~219 kB, no
  >500 kB warning. Verified on a production preview built with dummy
  `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY`.

## UI/UX audit remediation (2026-12-31)

- **Tokens** (`src/index.css`): `--ink-2/3/4` are tuned for AA on canvas/surface-2
  (light `#4b4b57/#646470/#6d6d7a`, dark `#a8a8b3/#9a9aa6/#8a8a96`); light
  `--accent` is `#c9381c`. Use `text-on-brand` on `.brand-gradient` (dark ink,
  5.27–10.77:1), `shadow-brand` for the brand mark, and `text-data-*` /
  `bg-data-*/10` / `stroke-data-*` (`strength`, `cardio`, `recovery`, `weight`,
  `bodyfat`, `bmi`, `measure`) for chart and status colour. No raw hex in
  components except OAuth brand colours. (Colour values were later superseded by
  the Butter & Plum palette above — see "Palette + typography".)
- **Dialogs**: `src/hooks/useDialog.ts` provides initial focus
  (`[data-autofocus]` or first focusable), Tab trap, Escape close, focus restore,
  optional scroll lock and a module stack (only the topmost dialog handles keys).
  `src/components/ConfirmDialog.tsx` is the in-app `window.confirm` replacement
  (`role="alertdialog"`, Cancel focused first, portal to body). Components with
  their own document-level Escape/outside-click handlers must ignore events while
  their confirm is open (see `AccountMenu`).
- **Code-splitting**: `App.tsx` lazy-loads `WorkoutProgress`, `BodyTrends`,
  `DayModal`, `ImportDataDialog` and `ProfilePrompt` via `Suspense` (spinner
  `DialogLoading`, skeleton `ProgressLoading`). Main chunk ~373 kB; keep it under
  Vite's 500 kB warning threshold.
- **Responsive structure**: `x`l (`1280px`) is the header's single-row breakpoint;
  below it the period controls stack under the title. Phones get a compact week/
  day range label (`formatWeekRangeShort`, `formatDateCompact`), a dot-only Month
  grid plus a "This month's log" agenda, and a 3-column Year month index that
  jumps to Month (flat mini-month grids render at ≥640 px).
- **Form guides**: `DayModal.css` was deleted; the guide fold uses Tailwind token
  classes inside `DayModal.tsx`.
- **Blur**: decorative backdrop blur was removed from modal overlays, tooltips,
  the TrackPanel footer and the phone header/bottom nav; desktop header keeps a
  medium blur.
- Audit reports live in `.impeccable/audit/` (git-ignored). Verification helpers
  live in the session temp dir (`wt-audit/`), never in the repo.

## Commands

```bash
npm run dev
npm run lint
npx tsc -b --noEmit
npm test
npm run build
```

## Gotchas

- `src/lib/progress.ts` `exerciseProgress` must only create an exercise entry
  after a valid session exists (fixed in R1).
- Old logs may have `weightMode` missing from a result; always look up the
  definition via `getExercise(exerciseId)`.
- Dates are local-time ISO (`toISO`), never `toISOString()`; DST-safe day
  iteration uses `new Date(y, m, d + n)` via `addDays`.
- `App.tsx` keeps modal handlers inline; the PR toast baseline must exclude
  the section being replaced (R6).
- Tailwind v4 tokens: `bg-surface`, `text-ink-2`, `border-line`, `shadow-card`,
  `brand-gradient`; use these rather than raw colors so light/dark both work.
- Headless verification uses raw CDP (Chrome `--headless=new`,
  `--remote-debugging-port`), scripts kept outside the repo in the session temp
  directory; never commit them.
