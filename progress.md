# Progress

> **Maintenance rule:** Update this file after every change to the app — mark bugs fixed as they land, add new features to the feature list, move backlog items into the changelog, and re-record the lint/build verification result. Do not delete history; append to the changelog.

- **Last updated:** 2026-12-26
- **Baseline commit:** `ab51a23` feat: exercise list updated; progress.md
- **Verification:** `npm run lint` ✅ · `npm run build` ✅ (Node v22.14.0); Navy formula spot-checked in Node (male waist 82/neck 38/h 175 → 14.5%; female waist 70/hip 95/neck 32/h 165 → 24.9%); unified tabs + profile prompt visually checked in headless Chrome (desktop + 390px mobile) across Day/Week/Month/Progress, DayModal tabs, and the one-time profile prompt

## Features

### Planning
- 2-step setup: pick workout days (Mon-first), then 1–3 types per day — Strength, Cardio, Recovery (`src/components/Setup.tsx`)
- Multiple workout types per day, each with its own plan and log; plans are weekday-recurring
- "Daily recovery walk" shortcut seeds a 1-set incline walk on all 7 days
- Plan editor: checkbox add/remove, drag-to-reorder (dnd-kit, keyboard supported), 1–10 sets, and for rep exercises a rep range (default 8–12) + weight increment (`src/components/PlanEditor.tsx`, `src/lib/progression.ts`)
- Fixed catalog of 21 strength, 2 cardio, 6 recovery exercises (`src/data/exercises.ts`) — no custom exercises

### Logging
- **Two-section UI everywhere:** one primary view nav — **Day / Week / Month / Progress** (plus Today, prev/next, and mobile bottom nav) — with the same **Workout | Body** `SectionTabs` switch shown at the top of every view; choosing a view + section shows the matching surface
- Day: one day card / page for Workout (plan + completed logs) or Body (weight + measurements + body-fat banner), both navigable by day
- Week: Workout page shows scheduled/logged day cards with sets/reps; Body page shows 7 day cards with weight, body fat, measurements and flex gain; opening any card opens the unified Day dialog on the matching tab
- Month: Workout page shows type dots/logged checks; Body page (`BodyMonthCalendar.tsx`) shows per-day weight, body-fat estimate and measurements with a legend — clicking any day opens Day dialog on the Body tab
- Progress: one Progress page with Workout (exercise chart, weekly activity, PRs) and Body (weight, measurements, body fat) tabs
- Unified **Day dialog** (`DayModal.tsx`): Workout | Body tabs; Workout keeps the workout-type chips + Track / Edit plan sub-tabs; Body shows the same weight + measurements editor (`BodyDayView`)
- Set-by-set entry with ghost (last-session) values, "Repeat last", per-set weights in kg (per-hand for dumbbells, total for EZ-bar), skip-a-set by leaving blank; double progression "Try X kg" suggestions; inline PR badges + toast on save

### Body tracker (`src/components/BodyDayView.tsx`, `BodyWeekView.tsx`, `BodyMonthCalendar.tsx`, `BodyTrends.tsx`, `BodyMeasurementsForm.tsx`, `BodyStatsSummary.tsx`, `ProfileForm.tsx`, `src/lib/measurements.ts`)
- Body surfaces are reached through the Workout | Body tab on every view (Day / Week / Month / Progress) and inside the Day dialog
- Optional daily body weight (kg) on Day, Week cards, Month cells, and Progress/Trends; body-only days appear on Body Week/Month and open on the Body tab
- Measurements: chest, waist, neck, left/right biceps (relaxed + flexed) per date; stored canonically in cm, cm/inches toggle auto-converts drafts and values; per-field save-on-blur with ghost placeholders from the previous entry, per-field plausible-range validation + error hint, summary chips on week cards
- **Body-fat estimate** (Body Day banner, Body Week cards, Body Month cells, Body Trends): US Navy circumference estimate needs profile sex + height (plus hip for women); when no circumference estimate exists, falls back to an **age-adjusted BMI estimate** (Deurenberg) from weight + profile sex/age/height. History uses a consistent series — Navy entries whenever any exist, otherwise BMI weigh-in days — labeled Navy / BMI, with trend chart, category, and delta since first estimate
- Profile (sex, age, height; hip for women) set-once form shown at the top of the Body Trends measurements card and in the header **Profile** dialog (amber dot until sex, age + height are set); a one-time **profile prompt** (`ProfilePrompt.tsx`) appears after setup until those three fields are provided or skipped (`promptDismissed`), and `promptDismissed`/`age` are persisted and normalized in `src/lib/storage.ts`

### Progress / Trends
- **Workout Progress** (`WorkoutProgress.tsx`): per-exercise chart (top-set weight or total reps/mins, auto-chosen), 8-week stacked activity chart, Personal Records card (best weight / best reps, PR count and dates)
- **Body Trends** (`BodyTrends.tsx`): body-weight trend, measurements editor with date picker for backfilling + unit toggle, body-fat estimate, per-field trend chart, latest-vs-first table with flex gain, history with per-entry delete

### Sync / account
- Local-first `localStorage` with defensive normalization (`src/lib/storage.ts`)
- Optional Supabase cloud sync (magic link, email+password, Google), 700ms-debounced pushes, 60s/focus pulls, set-password, delete-all-data
- Dark/light theme, Apple-Fitness-style responsive UI

## Open Bugs

1. **First-ever session never triggers a PR toast** — `detectNewPrs` requires `baseline !== null` (`src/lib/progression.ts:228,242`), yet `personalRecords` counts the first session as a PR. Inconsistent.
2. **PR check uses a stale closure** — `App.tsx:499` calls `detectNewPrs(state?.logs, ...)` outside the `setState` updater, and the baseline still contains the section being replaced, so editing up → down → back up won't fire. Compute it inside the updater, excluding the target date/type.
3. **Unsaved log entries are silently lost** — `TrackPanel` initializes from props once and is keyed by `JSON.stringify(items) + savedAt` (`DayModal.tsx:353`), so switching workout type, closing, or saving a plan discards in-progress input with no dirty warning.
4. **Weight-only / zero-value saves are accepted** — Save enables on any non-empty cell (`hasAnyValue`); typing only a weight produces an all-`null` values section (weights then discarded in `save()`). `0` is also accepted everywhere, but `progress.ts` counts `0` as a completed set while `progression.ts` excludes `<= 0` — the two modules disagree.
5. **Ghost-weight fallback is wrong when set count grows** — `buildInitialWeights` falls back to the catalog default (12/24 kg) for set indices missing from the previous session instead of reusing that session's last weight.
6. **Progression only covers weighted rep exercises** — bodyweight lifts (pull-ups) get no suggestion despite having rep targets, and `ready` requires *every* previous set to be weighted and ≥ repMax; `lastWeight` is the session max, not the last/top set, so a peak-then-drop session still suggests +increment from the peak.
7. **Empty exercises leak into the Progress selector** — `exerciseProgress` inserts the map entry *before* the `if (!session) continue` check (`progress.ts:90-104`), so an all-blank saved section shows up as an exercise with 0 sessions.
8. **Sync is whole-document last-writer-wins** with client-supplied `updated_at` (`src/lib/sync.ts`, `useCloudSync.ts`) — concurrent edits on two devices clobber each other, and a failed initial fetch blocks the whole app on `SyncScreen` even when valid local data exists. Initial sync also applies remote whenever local has no `updatedAt` timestamp, regardless of content recency.
9. **Minor:** `WorkoutProgress` and `BodyTrends` freeze "today" via `useState(() => new Date())` (stale after midnight); `PlanEditor` can't save an empty plan (must Remove the type instead); editing the schedule never re-seeds the recovery walk for newly added Recovery days (`dailyRecoveryWalk` state always starts `false`); rep-target drafts show 99 until blur clamps them to 30.
10. **No tests at all** — no test script, framework, or E2E suite in `package.json`. The E2E contracts mentioned in earlier work aren't verifiable in this repo.

## Improvement Backlog

- **Missing workout functionality:** rest timer, estimated 1RM / volume load, streaks and missed-day states, session notes/RPE, cardio distance/heart-rate, lb↔kg toggle, custom exercises, copy-plan-between-days, templates for onboarding.
- **Progress:** range selector (4/12/26 weeks), a manual weight-vs-volume toggle for weighted exercises (currently auto-switched), and `useMemo` around the recomputed charts/records.
- **Safety:** JSON export/import + backup reminder; replace `window.confirm` with inline confirmation; guard unsaved TrackPanel edits; validate ranges (e.g. cap mins/secs).
- **Accessibility:** focus trap + initial focus in `DayModal` and the Edit Schedule modal (currently no dialog semantics or Escape), announce ghost values to screen readers, and make weekly-activity bars keyboard-accessible (currently `title` hover only).
- **PWA:** add a web manifest and service worker — `index.html` already sets iOS home-screen meta tags, but there's no manifest, so installability/offline support is incomplete.
- **Sync robustness:** per-field or vector-clock merging, or at minimum a "local is newer — keep local?" prompt instead of silent overwrite; surface an offline/unsynced indicator.

## Changelog

- **2026-12-25** — Initial audit recorded. Features, 10 open bugs, and improvement backlog captured. `npm run lint` and `npm run build` passing at `1c31f70`.
- **2026-12-26** — Body measurements feature: chest/waist/neck + left/right biceps (relaxed/flexed), cm↔inch auto-conversion with canonical cm storage, Day view/DayModal collapsible card, Progress editor + US Navy body-fat estimate (profile: sex/height/hip) + per-field trends, latest-vs-first, history. `npm run lint` and `npm run build` passing.
- **2026-12-26 (split)** — Two separate trackers, no more mixed metrics: **Workout** (Day / Week / Month / Progress — sets, reps & weights only; DayView and DayModal are workout-only again) and **Body** (Log / Week / Trends — body weight & measurements only, via new `BodyDayView` / `BodyWeekView` / `BodyTrends`; Progress split into `WorkoutProgress` + `BodyTrends`). All numeric inputs are now real `type="number"` fields with decimal steps (0.1 for weights/measurements/height, 1 for reps); the text+sanitize approach and `sanitizeDecimalInput` are gone.
- **2026-12-26 (fix 2)** — Day cards now surface body data: Week cards have Workout / Body pages on the same card (body page shows that day's weight + all measurements + flex gains; body-only days now appear in the week too and open on the Body page), Month cells show that day's weight plus waist/chest and become clickable for body-only days. Profile (sex/height, hip for women) is a set-once-per-user form extracted to `src/components/ProfileForm.tsx`, shown at the top of the Progress measurements card and in a header **Profile** dialog (amber dot until sex + height are set) — no longer buried under the measurements editor.
- **2026-12-26 (fix)** — Unit toggle conversion was inverted (converted with the target unit, then `formatMeasurement` converted again): cm→in showed the cm number as inches and in→cm divided by 2.54, so repeated toggling shrank values; same bug in the profile height/hip conversion. Fixed to source→cm→target via `fromDisplay`. Out-of-range blur no longer silently clears the field — the draft is kept and a range hint is shown; commit now reads the latest entry via a ref so rapid tab-through can't overwrite earlier fields, and untouched fields blurred after a toggle don't rewrite saved values with rounded conversions. Persistence verified: `saveState` writes the whole state (incl. `bodyMeasurements`, `measurementUnit`, `profile`) to localStorage on every change, and `useCloudSync` pushes that same document to Supabase `tracker_state` (jsonb, 700 ms debounce); `normalizeState` preserves measurements on remote load. `npm run lint` and `npm run build` passing; toggle round-trip verified with jiti (84.2 cm ↔ 33.1 in stable over 5 toggles).
- **2026-12-26 (ship)** — Reviewed the split workout/body tracker work, ran `npm run lint`, `npx tsc -b --noEmit`, and `npm run build` (all pass), and smoke-tested measurement parsing/conversion, body-fat estimates, flex gain, previous-entry lookup, and `normalizeState` (measurements, profile, unit, range filtering). Split into four commits: data layer, body tracker components, workout/body split + numeric input migration, and docs. Pushed to `main` for GitHub Pages.
- **2026-12-26 (profile prompt + age-aware body fat)** — Added `age` and `promptDismissed` to `BodyProfile` (validated/normalized 13–100), one-time `ProfilePrompt` dialog after setup (sex + age + height, skip stores `promptDismissed`), age field in `ProfileForm`. Body-fat history (`bodyFatHistory`) now merges weight and measurement dates: Navy circumference first, then age-adjusted BMI fallback when profile sex/age/height and a weight exist; Body Trends and Body Day show the method (Navy / BMI) and guidance when profile or data is missing. Verification: `npm run lint` ✅ · `npx tsc -b --noEmit` ✅ · `npm run build` ✅; jiti smoke test: `profileNeedsPrompt`/`parseAge`/normalization/reject bad age, BMI BF 20.1% (75 kg, 30 y, 175 cm male), Navy BF 14.5%, merged history picks Navy on measured day + BMI on weigh-in day.
- **2026-12-26 (unified two-tab UI)** — Collapsed the separate Workout/Body trackers into one nav (**Day / Week / Month / Progress**) with the same **Workout | Body** `SectionTabs` control on every view and inside the **Day dialog** (`DayModal`). Added Body Month calendar (`BodyMonthCalendar`) showing weight/body-fat/measurement per day; Body Week cards show body-fat estimates (Navy/BMI) via `BodyStatsSummary`; DayModal Body tab reuses `BodyDayView`; body week/month cards open directly on the Body tab. Body-fat history now returns a consistent series (Navy when any Navy entries exist, else BMI) so trends and deltas don't mix methods. Fixed ProfilePrompt button layout/label (`Save profile`, disabled until sex/age/height complete) and shortened mobile month-cell labels. Verified `npm run lint` ✅, `npx tsc -b --noEmit` ✅, `npm run build` ✅, and headless-Chrome screenshots at 1280px and 390px for every view/section, DayModal tabs, and profile prompt; jiti checked consistent BF history.
