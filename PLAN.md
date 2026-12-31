# Plan — Workout Tracker UI/UX + metrics refresh

## Goal

Bring the same level of polish and coaching value that workout-buddy received
to workout-tracker: richer Day / Week / Month / Year calendars, a stronger
Progress view with meaningful training metrics, and clear in-app form
descriptions for every exercise — without changing storage keys, breaking
existing data, or requiring new services.

Requested 2026-12-29: "workout-tracker could use some of the same UI/UX
enhancements. in calendar day/week/month/year view, progress, metrics, form
description, etc." Work stays on the local branch
`agent/ui-ux-metrics-refresh`; nothing is pushed to `main`.

## Stack (existing, unchanged)

React 19 + TypeScript 7 + Vite 8 + Tailwind CSS v4, lucide-react, @dnd-kit.
Local-first `localStorage` (`workout-tracker:v1`) with optional Supabase sync.
`project-tech.md` is the deep architecture reference; `KNOWLEDGE.md` is the
working summary for this refresh.

## Non-goals / constraints

- Keep `workout-tracker:v1` schema and keys compatible; any new preference
  would be additive and optional. No backend or paid service changes.
- Do not rewrite auth/sync. Pure domain logic stays in `src/lib/*`; components
  render.
- Don't break existing features: one-off plans/logs, unified Workout|Body
  cards, body-fat method preference, imports, mobile header menu.
- No dependency unless it buys measurable verification value (Vitest is the
  only planned addition).

## Milestones

### R0 Docs scaffold + handoff — done
Create `PLAN.md`, `KNOWLEDGE.md`, `MODEL_HANDOFF.md`; keep existing
`progress.md` as the progress document (the project's established filename).
Branch off `main` at `6d30c02`; commit only locally.
Acceptance: four docs exist and agree with `git log`/`git status`.

### R1 Test foundation + metrics core — done
Add Vitest (`npm test`) and `src/lib/metrics.ts`: working-set rules (value > 0),
volume load (weight × reps; per-hand weights count both hands), Epley estimated
1RM, per-result / per-log / per-range summaries, plan completion, and
strength sets by primary muscle area. Extend `exerciseProgress` sessions with
`best1RM` and fix empty exercises leaking into the selector.
Acceptance: unit tests cover the maths, per-hand doubling, zero/invalid inputs,
period bounds, plan completion; lint + tsc + build green.

### R2 Exercise form guides (data + tests) — planned
`src/data/exerciseGuides.ts`: PT-written guide for all 29 exercises (why,
equipment, primary area, setup, execution steps, clean-form standard, common
mistakes, breathing). `guides.test.ts` enforces complete coverage, non-empty
sections and no camera wording.
Acceptance: 29/29 guides; tests fail if a new exercise is added without one.

### R3 Form guides in the UI — planned
Shared `ExerciseGuideDialog` (Escape close, focus handling, accessible name)
plus a reusable `ExerciseGuideButton`. Surfaced from:
PlanEditor (selected + available rows), DayModal TrackPanel, DayView completed
and planned rows, WorkoutProgress exercise card.
Acceptance: open/close via mouse + keyboard, guide content renders for all
exercises, smoke/a11y checks pass.

### R4 Calendar summaries — Day / Week / Month / Year — planned
Shared `MetricGrid`/metric cards and `periodSummary` helpers.
- Week: workouts logged, active days, volume lifted, body check-ins.
- Month: same four with plan-completion hint; body delta hint.
- Year: same four plus 12-month activity chart (sessions by type per month).
- Day: session digest (sets, volume, reps/time, completed exercises) and
  per-exercise set details; planned-only digest when not yet logged.
Acceptance: seeded states render correctly in dark/light and 390/1440 px with
no horizontal overflow; hidden when the period has nothing? (Summaries render
zeros with useful hints when empty.)

### R5 Progress: volume, estimated 1RM, muscle balance — planned
- Volume load card with range total + bucketed bars.
- Exercise progress toggle Top set / Est. 1RM for weighted exercises.
- Strength sets by primary muscle area for the range.
Acceptance: tests cover helpers; live page switches charts; empty states for
no weighted volume / no strength sets.

### R6 Correctness + accessibility polish — planned
Fix verified items from `progress.md` Open Bugs that affect trust in the new
metrics: first-session PR toast, stale PR baseline on edit, zero/weight-only
saves, empty-exercise leak (R1), ghost-weight fallback for extra sets.
Dialog focus trap / initial focus / focus restore for DayModal, guide dialog
and header dialogs; Escape closes profile/schedule dialogs.
Acceptance: targeted unit tests + headless smoke; no regressions in a11y audit.

### R7 Verification + final docs — planned
Full headless Chrome pass at 1440 / 768 / 390 px in dark and light: guide
dialog, calendar summaries, year chart, progress toggles, new metrics, mobile
overflow, console errors, a11y audit. Sync `progress.md`, `KNOWLEDGE.md`,
`MODEL_HANDOFF.md`, `README.md` (features). Commit locally; no push.
Acceptance: lint/tsc/build/test green, working tree clean, handoff accurate.

## Audit remediation pass — 2026-12-31

Source: `.impeccable/audit/2026-12-31T07-44-21Z__workout-tracker.md` (13/20, 16 issues).
Reuses the audit's impeccable playbooks (adapt, typeset, colorize, layout,
distill, harden, optimize, clarify, polish) grouped into three milestones.
Executed single-model per `single-model-coding` (no subagents) on local `main`
(not pushed); the branch note in the earlier refresh section is historical.

> Note: at the start of this pass `MODEL_HANDOFF.md` still said "next: R2" while
> `git log` already contained the exercise-guide and metrics work (`8f61607`).
> Git was treated as the source of truth; R2/R3 details were left as recorded.

### A1 Responsive, typography, colour — P1 (done)
- adapt: remove the tablet toolbar/title collision (stack controls until xl),
  shorten the phone week/day range label, move `Today` inline on phones, 44px
  icon/nav targets, compact phone Month cells + agenda, phone Year month index.
- typeset: raise every functional 9–10px label to ≥11px and helper copy to 12px
  (Month, Year, Week, Progress, bottom nav, dialogs, forms).
- colorize: retune `--ink-2/3/4` for AA in both themes, use dark `--on-brand`
  text on the sunrise gradient, add `--data-*` chart/semantic tokens and
  `--shadow-brand`, remove decorative coloured glows and raw hex in components.
- Acceptance: no title/toolbar overlap or horizontal overflow at 320, 390, 640,
  768, 900, 960, 1024, 1280, 1440 px; no text <11px; no AA contrast failures
  outside gradient surfaces; lint/tsc/test/build green.

### A2 Layout, distill, dialog hardening, code-splitting — P2 (done)
- layout: wider 1400px container, compact Week summaries, smaller Year grid
  without nested cards, typed strings.
- distill: remove repeated eyebrow kickers, flatten nested cards in Day, Year,
  Progress; simplify mobile Month presentation.
- harden: shared `useDialog` (initial focus, focus trap, restore, Escape,
  stacked-dialog awareness); Profile / Edit schedule / Import / Day / ProfilePrompt
  use it consistently; replace `window.confirm` with in-app `ConfirmDialog`;
  fix Day heading order; guide lists get keys + token styles (done in A1).
- optimize: lazy-load Progress views, DayModal, Import and ProfilePrompt; drop
  decorative blur layers; clear the 500 kB chunk-size warning.
- Acceptance: keyboard-only open/trap/Escape/restore passes for every dialog;
  no `window.confirm`; no console errors; build has no >500 kB warning; layout
  checks at 1440/768/390 px.

### A3 Copy, polish, re-audit — P3 (done)
- clarify: shorter mobile labels, one-decimal chart ticks, tighter helper copy.
- polish + audit: run the bundled detector on changed files, re-run the
  rendered audit by the same model (no subagent), record the new score.
- Acceptance: full checks green; working tree clean; docs/handoff accurate.

Milestones R2–R7 above were the previous refresh plan; work in this pass does not
re-open them beyond the audit findings. At the time of the audit pass, git
contained the R2 guide data/tests and a TrackPanel guide fold, but the R2–R7
labels above were not reconciled — treat them as historical until re-verified.

## Visual refresh + prod demo mode — 2026-12-31

Requested: pastel colour palette, a more "stat"-y font family, and a production
**Try demo** mode that behaves like localhost (localStorage only, no sign-in).
Two milestones, executed single-model on local `main` (not pushed).

### V1 Pastel dawn palette + Barlow stat typography — done
- Palette: soft lilac-cream light theme (`#f6f2fb` canvas, white cards, plum ink)
  and inky plum dark theme with pastel inks. Brand gradient becomes pastel
  peach → petal → lilac with dark `--on-brand` ink. Pastel fill tokens
  (`--pastel-strength/cardio/recovery/weight/bodyfat/bmi/measure/butter`) for
  chips, tints and badges; soft mid-tone `--chart-*` hues (≥3:1 on the light
  surface) for chart lines, donut, and activity dots; AA `--data-*` inks remain
  for text labels. All status/success/error colors move to tokens; the last
  Tailwind palette classes were removed from components (OAuth brand colours
  remain).
- Typography: self-hosted **Barlow** (400/500/600/700) for UI/body and
  **Barlow Condensed** (600/700) as `font-stat` for display headings, period
  titles, dialog titles, KPI/stat values, day numbers, and big weight/body-fat
  readouts. Tabular numerals verified in DOM for both families. Fonts live in
  `src/assets/fonts/` (12 woff2 files, ~168 kB, latin + latin-ext) and are
  fingerprinted by Vite.
- Acceptance: AA contrast on solid surfaces in both themes, no tiny-text
  regressions, no overlap/overflow at 320–1440 px, lint/tsc/test/build green,
  detector clean on changed files.

### D1 Production demo mode ("Try demo") — done
- On the sign-in screen add a clearly labelled **Try demo** action near the
  sign-in form: enters the app without auth, reading/writing the same
  `localStorage` keys as localhost (`workout-tracker:v1`, theme, etc.).
- Demo flag stored in `localStorage` (`workout-tracker:demo`) so reloads stay in
  demo; auth gating and `useCloudSync` are bypassed while the flag is set.
- Exit affordance: a "Demo" / sign-in control in the header (and in the mobile
  header menu) leaves demo mode and returns to the sign-in screen without
  deleting demo data. Never call Supabase while in demo mode.
- Acceptance: with Supabase env configured, Login renders Try demo; clicking it
  shows the app (onboarding when empty, seeded app when demo state exists),
  changes persist in localStorage across reload; Exit demo returns to Login;
  normal sign-in path unchanged; headless verification on a configured build.

### V2 Butter & Plum palette refresh — done
- Requested 2026-12-31: "just update the color palette taking inspo from
  portfolio" with the follow-up "avoid pink-ish colors. choose another base
  color to replace such colors. still pastelle though."
- Palette: borrow the portfolio's **Butter & Plum** world without its
  rose/pink tones. Light theme: butter-cream canvas `#fbf4dc`, warm cream
  surfaces `#fff9ea → #f3e6c6`, plum ink `#3b1e45 → #776080`, plum accent
  `#4a2255` with cream `--on-accent #fff8e6`. Dark theme: aubergine canvas
  `#1d1329`, surfaces `#2a1d3d → #40305a`, cream ink `#fbf2e2`, butter-gold
  accent `#f6ce8e` with dark `--on-accent #2a1630`. Brand gradient becomes
  butter → peach → lilac (light) / butter-gold → peach → lilac (dark) with
  plum-on-pastel ink; dark pastel fills are deep muted tints so chips stay
  legible. Category colours: strength coral, cardio sky blue, recovery mint,
  weight sand/amber (replaces pink), bodyfat lilac, BMI periwinkle, measure
  teal; danger uses brick red (day) / salmon (night) with `--on-danger`.
  Ambient washes, scrims, selection and shadows use tokens; favicon and
  `index.html` theme colours follow the new canvas colours.
- Colour-only change: no layout, typography, copy, feature, storage or
  auth/sync changes. Primary actions and selected controls now use
  `bg-accent text-on-accent` (plum day / butter-gold night); the leftover
  rose Tailwind classes in `dangerBtn` move to `text-danger` tokens.
- Acceptance: AA text/icons and ≥3:1 chart hues on solid surfaces in both
  themes, no pink/rose/magenta tokens or classes in app code, rendered sweep
  108/108 clean (gradient false positives excluded), re-audit 38 states 0
  flags, interaction suite 16/16, lint/tsc/test/build green, detector clean.

## Risks

- Volume semantics (per-hand dumbbells ×2) must be explained in the UI so the
  number is not mistaken for a different convention.
- Estimated 1RM is a formula estimate, not a tested max — label it clearly and
  keep it off by default.
- Calendar views are dense on 390 px; new summary strips/charts must not
  introduce horizontal scrolling or push the day grid too far down.
- `progress.md` is large; append changelog entries and update the top
  "Last updated"/verification line without deleting history.
- Adding Vitest changes `package.json`/lockfile; keep it a devDependency only.

## Commands

```bash
npm run dev
npm run lint
npx tsc -b --noEmit
npm test
npm run build
```

## Backlog (not in this pass unless time allows)

- Rest timer / RPE / notes, lb↔kg toggle, custom exercises, copy-plan-between-days.
- ~~Replace remaining `window.confirm` prompts with inline confirmation.~~ Done in A2 (`ConfirmDialog`).
- PWA manifest/service worker.
- Sync conflict handling beyond last-write-wins.
- Audit re-check follow-ups (P3): 44px touch targets for secondary controls,
  AccountMenu Arrow-key roving focus, optional wrapper for Week truncation.
