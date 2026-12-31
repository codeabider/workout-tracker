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
- Local branch only: `agent/ui-ux-metrics-refresh`; do not push to `main`.

## Directory map (relevant)

```
src/
  App.tsx                     # state, routing between views, dialogs, mutations
  types.ts                    # AppState, DayPlan, WorkoutLog, ExerciseResult...
  data/exercises.ts           # 29 exercises (21 strength, 2 cardio, 6 recovery)
  data/exerciseGuides.ts      # form guides for every exercise (R2)
  lib/metrics.ts              # volume, e1RM, period summaries, muscle areas (R1)
  lib/progress.ts             # exerciseProgress/activityHistory/range summary
  lib/range.ts                # HistoryRange helpers (last X days/weeks/months/years)
  lib/measurements.ts         # cm/inch, body fat (Navy/BMI), BMI, WHtR
  lib/plans.ts                # plans, one-off overlay, section building
  lib/storage.ts              # load/normalize/save state
  components/MetricCards.tsx  # shared KPI tiles/grid (R4)
  components/ExerciseGuideDialog.tsx / ExerciseGuideButton.tsx (R3)
  components/WorkoutProgress.tsx, ProgressCharts.tsx, BodyTrends.tsx
  components/DayView.tsx, WeekCalendar.tsx, MonthCalendar.tsx, YearCalendar.tsx
  components/DayModal.tsx     # track + edit plan + body dialog
  components/PlanEditor.tsx   # add/remove, DnD order, targets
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

## Form guides (R2/R3)

- `exerciseGuides.ts` is the single source of form copy, equipment and primary
  area. `guides.test.ts` enforces one guide per catalog exercise with all
  sections non-empty, valid area for strength exercises, and no leftover
  camera/project wording from the sibling workout-buddy copy.
- UI: `ExerciseGuideDialog` is a modal (`role=dialog`, `aria-modal`, labelled
  title, Escape + backdrop close, focus trap/restore via shared dialog hook).
  Triggered by `ExerciseGuideButton` from PlanEditor, TrackPanel, DayView and
  WorkoutProgress.

## UI/UX audit remediation (2026-12-31)

- **Tokens** (`src/index.css`): `--ink-2/3/4` are tuned for AA on canvas/surface-2
  (light `#4b4b57/#646470/#6d6d7a`, dark `#a8a8b3/#9a9aa6/#8a8a96`); light
  `--accent` is `#c9381c`. Use `text-on-brand` on `.brand-gradient` (dark ink,
  5.27–10.77:1), `shadow-brand` for the brand mark, and `text-data-*` /
  `bg-data-*/10` / `stroke-data-*` (`strength`, `cardio`, `recovery`, `weight`,
  `bodyfat`, `bmi`, `measure`) for chart and status colour. No raw hex in
  components except OAuth brand colours.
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
