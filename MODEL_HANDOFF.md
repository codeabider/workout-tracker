# Model Handoff — Workout Tracker

## Current state

- Date: 2026-12-29
- Branch: `agent/ui-ux-metrics-refresh` (local only, off `main` at `6d30c02`)
- HEAD: docs commit adding this scaffold (see `git log --oneline -1`)
- Worktree: clean after the scaffold commit
- Baseline verified: `npm run lint` ✅, `npx tsc -b --noEmit` ✅,
  `npm run build` ✅ at `6d30c02` (no test framework before R1).

## Current task

Milestone R0 complete. Next: **R1 — test foundation + metrics core** in
`PLAN.md`.

## Next task (R1)

1. `npm install -D vitest`; add `"test": "vitest run"` to `package.json`.
2. Create `src/lib/metrics.ts` with working-set validation, volume load,
   Epley e1RM, per-result/log/range summaries, plan completion and strength
   sets by muscle area; test with `src/lib/metrics.test.ts`.
3. Extend `exerciseProgress` sessions with `best1RM` and fix empty exercises
   leaking into the selector; update tests.
4. Run lint, `npx tsc -b --noEmit`, `npm test`, `npm run build`; update
   `progress.md` + this handoff; commit locally.

## Acceptance criteria for remaining milestones

See `PLAN.md` R1–R7. Every milestone must keep existing features working:
one-off plans/logs, unified Workout|Body cards, body-fat method preference,
CSV/Notes import, mobile header menu, and the `workout-tracker:v1` schema.

## Outstanding issues / notes

- Existing Open Bugs list lives in `progress.md`; R6 targets open bugs 1, 2, 4,
  5, 7 and dialog accessibility. Do not silently rewrite unrelated history.
- Headless Chrome dev server on :5187 and debug Chrome on :9340 may still be
  running from the baseline screenshot pass; profile/temp files live under
  `/private/var/folders/4b/bj87kd990v17zc3h46cqgk4c0000gn/T/opencode/`.
- Never push this branch to `main` or to `origin` during this pass.

## How to verify

```bash
cd /Users/harshdeep/Documents/webdev/workout-tracker
npm run lint && npx tsc -b --noEmit && npm test && npm run build
git status --short && git log --oneline -8
```

For visual/behaviour checks, seed `localStorage['workout-tracker:v1']` with a
rich state (body + workout logs across several months) and drive the app with
Chrome DevTools Protocol at 1440 px and 390 px in dark and light themes.
