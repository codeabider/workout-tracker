# Progress

> **Maintenance rule:** Update this file after every change to the app — mark bugs fixed as they land, add new features to the feature list, move backlog items into the changelog, and re-record the lint/build verification result. Do not delete history; append to the changelog.

- **Last updated:** 2026-12-25
- **Baseline commit:** `1c31f70` feat: feature enhancements
- **Verification:** `npm run lint` ✅ · `npm run build` ✅ (Node v22.14.0)

## Features

### Planning
- 2-step setup: pick workout days (Mon-first), then 1–3 types per day — Strength, Cardio, Recovery (`src/components/Setup.tsx`)
- Multiple workout types per day, each with its own plan and log; plans are weekday-recurring
- "Daily recovery walk" shortcut seeds a 1-set incline walk on all 7 days
- Plan editor: checkbox add/remove, drag-to-reorder (dnd-kit, keyboard supported), 1–10 sets, and for rep exercises a rep range (default 8–12) + weight increment (`src/components/PlanEditor.tsx`, `src/lib/progression.ts`)
- Fixed catalog of 17 strength, 2 cardio, 6 recovery exercises (`src/data/exercises.ts`) — no custom exercises

### Logging
- Day / Week / Month / Progress views with prev-next, Today, and a mobile bottom nav
- Set-by-set entry with ghost (last-session) values, "Repeat last", per-set weights in kg (per-hand for dumbbells, total for EZ-bar), skip-a-set by leaving blank
- Double progression: "Try X kg" suggestion when every set hit repMax last time
- Inline PR badges while typing + toast on save; optional daily body weight in Day view, DayModal, and Progress

### Progress (`src/components/ProgressView.tsx`, `src/lib/progress.ts`)
- Body-weight trend chart, per-exercise chart (top-set weight or total reps/mins, auto-chosen), 8-week stacked activity chart, Personal Records card (best weight / best reps, PR count and dates)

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
9. **Minor:** `ProgressView` freezes "today" via `useState(() => new Date())` (stale after midnight); `PlanEditor` can't save an empty plan (must Remove the type instead); editing the schedule never re-seeds the recovery walk for newly added Recovery days (`dailyRecoveryWalk` state always starts `false`); rep-target drafts show 99 until blur clamps them to 30.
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
