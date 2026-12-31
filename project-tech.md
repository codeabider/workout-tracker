# Workout Tracker — Project Tech Analysis

A local-first workout tracker for strength, cardio, and recovery days, with
optional cloud sync. React 19 + TypeScript + Vite + Tailwind CSS v4 on the
frontend; no backend of its own — `localStorage` is the primary store and
Supabase (Postgres + Auth) is an optional sync layer.

> Audience note: written for a frontend engineer with deep React/TypeScript
> experience. The unfamiliar pieces here are Supabase/Row Level Security,
> last-write-wins sync design, and Tailwind v4's CSS-first configuration.

---

## 1. At a glance

| Concern | Choice | Version (from `package.json`) |
|---|---|---|
| Framework | React + React DOM | `^19.3.1` |
| Language | TypeScript (project references: `tsconfig.app.json`, `tsconfig.node.json`) | `~7.1.2` |
| Bundler | Vite | `^8.4.5` |
| Styling | Tailwind CSS via the Vite plugin (CSS-first, no config file) | `^4.3.5` |
| Icons | lucide-react | `^1.96.0` |
| Drag & drop | @dnd-kit (core, sortable, utilities) | `^6.3.1` / `^10.0.0` |
| Auth + DB | Supabase JS client (optional, env-gated) | `^2.121.0` |
| Lint | oxlint | `^1.98.0` |
| Deploy | GitHub Actions → GitHub Pages (`dist/`) | Node 22 in CI |

Scripts: `npm run dev` (Vite), `npm run build` (`tsc -b && vite build`),
`npm run lint`, `npm run preview`.

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│ Browser: React UI                                           │
│  App.tsx (state, view routing, mutation handlers)           │
│  components/* (calendars, DayModal, PlanEditor, charts…)    │
│  lib/* (pure domain logic: dates, plans, progress, sync)    │
│  hooks/* (useAuthSession, useCloudSync)                     │
└──────────────────────────────┬──────────────────────────────┘
                               │ saveState() on every state change
                               ▼
                 localStorage: workout-tracker:v1
                 localStorage: workout-tracker:v1:updatedAt
                               │ debounced push / 60s pull
                               │ (only when Supabase env vars set)
                               ▼
                 Supabase Postgres: tracker_state
                   (user_id PK → auth.users, state jsonb,
                    updated_at timestamptz)
                 Protected by Row Level Security (RLS)
```

### Data flow

1. **Boot.** `src/main.tsx` renders `<App />` in `StrictMode` and imports
   `index.css`. `App` initialises state from `loadState()` (localStorage).
2. **Auth gate.** `useAuthSession` restores the Supabase session and subscribes
   to `onAuthStateChange`. `App.tsx` renders early returns in this order:
   loading spinner → `Login` (if configured and no session) → `SyncScreen`
   (if signed in but sync not `ready`) → `Setup` (if no workout days) → main UI.
3. **Local-first writes.** Every mutation is a functional `setState` call
   (`{ ...current, logs: { ...current.logs, [iso]: nextLog } }`). A
   `useEffect` on `[state]` persists the whole document with `saveState`.
4. **Cloud sync (optional).** `useCloudSync` resolves the initial local-vs-
   remote state by timestamp, then debounces pushes (700 ms) and polls remote
   on a 60 s interval, `focus`, `visibilitychange`, and `online`.
5. **Views.** `App` switches among Day / Week / Month / Year / Progress.
   Week/Month/Year calendars are read-only summaries; clicking a day opens
   `DayModal`, which owns plan editing, logging, and body check-ins. All
   views read from the same `AppState` — there is no per-view data fetch.

---

## 3. The core data model (`src/types.ts`)

The whole app state is **one document**, not normalised tables:

```ts
interface AppState {
  workoutDays: number[]                      // JS getDay(): 0 = Sunday …
  plans: Record<number, DayPlan[]>           // recurring plans, keyed by weekday
  datePlans: Record<string, DayPlan[]>       // one-off plans, keyed by ISO date
  logs: Record<string, WorkoutLog>           // keyed by ISO date
  bodyWeights: Record<string, number>        // keyed by ISO date, kg
  bodyMeasurements: Record<string, BodyMeasurements>
  measurementUnit: 'cm' | 'in'
  bodyFatMethod?: 'navy' | 'bmi'
  profile?: BodyProfile
}
```

Key design decisions:

- **Recurring + one-off plans.** `plans[weekday]` repeats every week;
  `datePlans[isoDate]` overlays a single date. `mergeDayPlans`
  (`src/lib/plans.ts`) lets a one-off plan for a type *override* the recurring
  plan for that type on that date only. This is the single most important
  domain rule in the app.
- **Multiple workout types per day.** `DayPlan[]` / `LogSection[]` are arrays
  keyed by `DayType` (`strength | cardio | recovery`), always sorted via
  `sortPlans` / `sortLogSections` using the `DAY_TYPES` order.
- **Canonical units internally.** Measurements are stored in centimetres,
  weights in kg, regardless of display unit. `src/lib/measurements.ts`
  converts at the boundary (`toDisplay` / `fromDisplay`, `CM_PER_INCH = 2.54`)
  and range-checks every field. Display-unit preference is separate state.
- **Plans vs. logs.** A `PlanItem` is a target (exercise, sets, rep range,
  increment). An `ExerciseResult` is what was actually done (`values[]`,
  optional `weights[]` per set, with `weightMode: 'per-hand' | 'total'`).

The exercise catalogue is a static, hand-edited record in
`src/data/exercises.ts`: `Record<DayType, ExerciseDef[]>` with `id`, `name`,
`unit` (`reps`/`mins`/`secs`), optional `weightMode` and `defaultWeight`.
Adding an exercise is a one-line data change.

---

## 4. Tech stack — what it is and why it was used

### React 19 + TypeScript, no router, no state library

There is no react-router and no Zustand/Redux. `App.tsx` is a **god
component** (~1000 lines) holding `state`, `view`, `anchorDate`, `modal`,
`editingSchedule`, `editingProfile`, `importing`, and all mutation handlers,
passed down as props. This is simple and works for a single-user app, but it
is the main scalability wart: every view re-renders through one state tree,
and `App` owns both UI and orchestration.

The saving grace is that **all domain logic is pure and quarantined in
`src/lib/*`** — `date.ts`, `plans.ts`, `progress.ts`, `progression.ts`,
`measurements.ts`, `import.ts`, `range.ts`. Components render; libs compute.
If you recreate this, keep that split and split `App.tsx` into a store +
view components from day one.

### Vite 8 + Tailwind CSS v4

`vite.config.ts` is 8 lines: `react()` + `tailwindcss()` plugins, and
`base: mode === 'production' ? '/workout-tracker/' : '/'` (needed because
GitHub Pages serves from a sub-path).

Tailwind v4 is **CSS-first**: no `tailwind.config.js`. Everything lives in
`src/index.css`:

- `@import "tailwindcss";` then `@custom-variant dark (&:where(.dark, .dark *))`
  makes dark mode class-based (`.dark` on `<html>`).
- `:root` / `.dark` define design tokens as CSS variables
  (`--canvas`, `--surface`, `--ink`, `--accent`, shadow tokens…).
- `@theme inline` maps those variables to Tailwind colour/shadow tokens, so
  `bg-canvas`, `text-ink-2`, `shadow-card` track the theme automatically.
- `@layer base` sets `body` typography via `@apply`, plus a handful of
  custom keyframe animations (`anim-sheet-in`, `anim-rise-in`, …) with a
  `prefers-reduced-motion` escape hatch.

The theme is applied imperatively (`src/lib/theme.ts` → `applyTheme`) and
restored **before first paint** by an inline script in `index.html` that
reads `localStorage['workout-tracker:theme']` and toggles the `dark` class —
otherwise you'd get a light flash on dark-mode reloads.

### @dnd-kit (only in `PlanEditor.tsx`)

Used solely for reordering exercises in a plan. The pattern to copy:

- `DndContext` with `onDragEnd`, `SortableContext` with
  `verticalListSortingStrategy`.
- `useSortable` per row returning `attributes`, `listeners`, `setNodeRef`,
  `transform`, `transition`, `isDragging`.
- Sensors: `PointerSensor` with a **6 px activation distance** (so a tap on a
  stepper button doesn't start a drag) plus `KeyboardSensor` with
  `sortableKeyboardCoordinates` for accessibility.
- On drag end: `arrayMove(prev, oldIndex, newIndex)`.

HTML5 drag-and-drop is not used — it is mouse-only and unreliable on touch,
which matters for a mobile-first tracker.

### Supabase (optional auth + Postgres)

Supabase is the BaaS: hosted Postgres, GoTrue auth, and a JS client.
`src/lib/supabase.ts` is the gate and loads the client lazily:

```ts
export const isSupabaseConfigured = Boolean(url && anonKey)
export function getSupabase(): Promise<SupabaseClient | null> // dynamic import('@supabase/supabase-js')
```

The client chunk only downloads when cloud auth/sync is actually used
(`useAuthSession` with auth enabled, Login actions, sync calls, `AccountMenu`).
Demo mode (`localStorage['workout-tracker:demo'] === '1'`, helpers in
`src/lib/demo.ts`) runs `useAuthSession(false)` + `useCloudSync({ enabled: false })`,
skips the Login/SyncScreen gates, never loads the Supabase chunk, and uses the
same localStorage keys as local-only mode. `DemoExitButton` / the mobile menu's
Sign in row clears the flag and returns to sign-in without deleting demo data.

**The anon key is public by design.** Security comes from Row Level Security
in `supabase/schema.sql`, not from hiding the key. See §5.

Auth methods (`src/components/Login.tsx`): email magic link
(`signInWithOtp`), email + password (`signInWithPassword`), and Google OAuth
(`signInWithOAuth`, gated by `VITE_GOOGLE_LOGIN === 'true'`). `AccountMenu`
can set a password later via `updateUser({ password })`.

### Charts are hand-rolled SVG

`ProgressCharts.tsx` has no chart dependency. Line/area charts are computed
`path` strings, donut charts are `stroke-dasharray` circles, and tooltips
handle pointer + keyboard (arrow keys) over SVG. This buys full design
control at the cost of ~650 lines of geometry code. `src/lib/progress.ts`
does the aggregation (per-exercise progress, activity buckets, weekday
consistency, streaks); `src/lib/range.ts` implements the shared
"last X days/weeks/months/years" range control with calendar-aligned
boundaries.

### oxlint

Fast Rust-based linter, run in CI before the build. No ESLint/Prettier
setup — formatting is whatever the author typed.

---

## 5. Supabase: schema, RLS, and sync (the unfamiliar part)

### Schema (`supabase/schema.sql`, 33 lines)

```sql
create table public.tracker_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);
```

One row per user, holding the entire `AppState` as `jsonb`. Deleting the
auth user cascades and removes the row. "Delete all data" in the UI does
**not** delete the row — it pushes an empty state, which syncs to other
devices while keeping the user signed in.

### Row Level Security

```sql
alter table public.tracker_state enable row level security;
revoke all on table public.tracker_state from anon;
grant select, insert, update on table public.tracker_state to authenticated;
-- policies: using / with check ((select auth.uid()) = user_id)
```

Every policy checks that the JWT's `auth.uid()` equals the row's `user_id`.
This is the actual security boundary: any client with the anon key can
*attempt* queries, but Postgres itself rejects anything that isn't the
caller's own row. Note there is deliberately **no DELETE policy**.

### Sync protocol (`src/lib/sync.ts` + `src/hooks/useCloudSync.ts`)

This is **last-write-wins whole-document sync**, not CRDTs or field-level
merging. Read these in order:

1. **`resolveInitialSync` (`sync.ts:21-40`)** — on sign-in, compare the
   local `updatedAt` (kept in a *separate* localStorage key,
   `workout-tracker:v1:updatedAt`) with the remote `updated_at`. Newer
   wins; ties go to remote. If local is newer, push it.
2. **Push path (`useCloudSync.ts:173-193`)** — 700 ms debounce. The pending
   state is kept in a `pendingRef`, a `dirtyRef` flag is set, and
   `flushPush` (79-110) loops until `pendingRef` is empty, retrying after
   5 s on error. Refs (`pushingRef`, `uidRef`) prevent re-entrancy and
   cross-user leakage when the session changes.
3. **Pull path (195-245)** — poll every 60 s, plus on `focus`,
   `visibilitychange`, and `online`. **It skips the pull while
   dirty/pushing/pending**, otherwise a stale remote could clobber unsaved
   local edits. `shouldApplyRemote` only accepts a remote whose
   `updated_at` is strictly newer than the last applied one.
4. **`fetchRemoteState` normalises on the way in** (`normalizeState`), so a
   corrupt or legacy remote document can never poison the UI.

Trade-offs to understand before copying: concurrent edits on two devices
silently lose one side (last writer wins); sync is up to 60 s stale
(no Realtime subscription); the whole document is re-uploaded on each
change (fine at this size, wasteful at scale); localStorage has a ~5 MB
quota that `saveState` swallows silently on failure.

### Auth session hook (`src/hooks/useAuthSession.ts`)

`supabase.auth.getSession()` for the initial session, then
`onAuthStateChange` for refresh/sign-out. `clearAuthParamsFromUrl` strips
`#access_token…` / `?code=…` from the address bar after OAuth/magic-link
redirects via `history.replaceState`.

---

## 6. Files to study, in order

| Priority | File | What to pay attention to |
|---|---|---|
| 1 | `src/lib/storage.ts` | `normalizeState` (282) and the `normalize*` family — validate untrusted JSON at the boundary, migrate legacy shapes (e.g. single-section logs, 193-199), clamp/dedupe. Separate `updatedAt` key (28-29). |
| 2 | `src/hooks/useCloudSync.ts` | The sync state machine: debounce, `flushPush` loop, retry, dirty-guard on pulls, ref-based guards. |
| 3 | `src/lib/sync.ts` | `resolveInitialSync` — the entire conflict policy in 20 lines. |
| 4 | `supabase/schema.sql` | One table + RLS. The whole security model. |
| 5 | `src/types.ts` | The single-document model and canonical-units decision. |
| 6 | `src/lib/plans.ts` | `mergeDayPlans` (recurring vs one-off), `buildDaySections`. |
| 7 | `src/lib/date.ts` | Local-time ISO dates via `getFullYear/getMonth/getDate` — never `toISOString()` (UTC day-shift bug). `MON_FIRST`, `startOfWeek`. |
| 8 | `src/lib/measurements.ts` | Unit conversion, plausible ranges, US Navy + Deurenberg body-fat formulas, `previousMeasurementEntry` (ghost placeholders). |
| 9 | `src/lib/progression.ts` | Rep-range defaults (8–12), per-hand vs total increments, `detectNewPrs`, personal records. |
| 10 | `src/lib/import.ts` | CSV/paste parsing: flexible dates, `,`/`;`/tab delimiters, cm/inch conversion, skip/overwrite/merge modes. |
| 11 | `src/App.tsx` | The gate order (auth → sync → setup → UI) and every mutation handler. Study it, then don't copy its size. |
| 12 | `src/index.css` | Tailwind v4 `@theme inline`, `@custom-variant`, token system. |
| 13 | `src/components/PlanEditor.tsx` | @dnd-kit sensors, activation distance, `arrayMove`. |
| 14 | `src/components/DayModal.tsx` | The largest component (956 lines): Track / Edit-plan / Body tabs, one-off builder. |
| 15 | `src/components/ProgressCharts.tsx` | Hand-rolled SVG charts + accessible tooltips. |
| 16 | `vite.config.ts` / `index.html` | Production `base` path; pre-paint theme script. |
| 17 | `.github/workflows/deploy.yml` | `npm ci` → lint → build with `VITE_*` Actions variables → `upload-pages-artifact`. |

---

## 7. Domain logic highlights

- **Date handling.** All dates are local-time ISO strings built from
  `getFullYear()/getMonth()/getDate()` — `toISOString()` would shift the
  day for UTC− timezones. `parseISODate` rejects overflow dates
  (`2026-02-31`) by round-tripping through `new Date(...)`.
- **Progression advice** (`progression.ts:138`). If every set hit the rep
  range max, suggest increasing weight by the mode's increment (2 kg
  per-hand, 2.5 kg total); if sets fell below the min, suggest decreasing.
  `detectNewPrs` compares top-set weight / best reps against all prior logs
  and drives the PR toast in `App.tsx`.
- **Body fat.** US Navy circumference method (waist, neck, + hip for
  women, log10 density formula) when measurements exist; age-adjusted
  Deurenberg BMI fallback otherwise. `estimateBodyFat` honours the user's
  chosen method everywhere so scales never mix.
- **Import** (`ImportDataDialog` + `lib/import.ts`). Preview before commit,
  per-entry skip/overwrite or field-level merge, downloadable templates,
  and recognition of pasted "Biceps"/"Waist"/"Body fat" tables.

---

## 8. Recreating something like this

1. Scaffold Vite + React + TS; add Tailwind v4 via `@tailwindcss/vite` and
   define tokens in CSS with `@theme inline` — no config file needed.
2. Define one `AppState` type first. Decide canonical units and storage
   keys up front; write `normalizeState` before any UI.
3. Persist with `useEffect(() => saveState(state), [state])` and a separate
   `updatedAt` key. Keep domain logic pure in `lib/`.
4. Only then add Supabase: one `jsonb` table, RLS policies keyed on
   `auth.uid()`, env-gated client (`null` when unconfigured), magic link +
   password auth.
5. Implement sync as: initial timestamp resolution → debounced push with
   retry → guarded poll. Accept last-write-wins for a single-user app; if
   multi-user collaboration is ever needed, move to per-entity tables +
   Realtime.
6. Use @dnd-kit only where drag-reorder genuinely helps; keep charts
   hand-rolled SVG only if the design demands it — otherwise a chart
   library will be faster.
7. Pre-paint theme script in `index.html` to avoid FOUC; production `base`
   path in `vite.config.ts` if deploying to a sub-path.

---

## 9. Known limitations / warts

- `App.tsx` (~1073 lines) is a god component; `DayModal.tsx` (1036) and
  `BodyTrends.tsx` (670) are large. Logic is pure in `lib/`, but
  orchestration is centralised.
- Last-write-wins sync silently discards concurrent edits on two devices.
- Polling sync (60 s / focus) instead of Supabase Realtime — acceptable
  here, stale elsewhere.
- `saveState` swallows `localStorage` quota errors silently.
- Unit tests exist for `src/lib/metrics.ts` (volume, e1RM, summaries) and
  `src/data/exerciseGuides.ts` (coverage/completeness) via Vitest (`npm test`,
  50 tests). The rest of the repo has no committed automated tests; correctness
  relies on the defensive `normalize*` layer and manual/headless checking
  (headless Chrome scripts live in the session temp dir, not the repo).
- Magic-link emails use Supabase's built-in sender (2/hour project limit);
  password sign-in is the reliable path after one signed-in device sets it.
- Supabase rate-limit / iOS home-screen storage notes are documented in
  `README.md` ("Sign-in notes").
