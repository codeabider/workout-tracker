# Model Handoff — Workout Tracker

## Current state

- Date: 2026-12-31
- Branch: `main` (local; not pushed). HEAD: see `git log --oneline -1`
  ("fix(ui): harden dialogs and optimize layout and bundle").
- Working tree: clean after the A2 commit.
- Discrepancy at start of this pass: this file previously described branch
  `agent/ui-ux-metrics-refresh` / "next: R2" while `git log` already had the
  R1–R3 work on `main` (`8f61607`). Git was treated as source of truth; the
  old branch pointer still exists at the same commit.

## Current task

Audit remediation from `.impeccable/audit/2026-12-31T07-44-21Z__workout-tracker.md`
(13/20, 16 issues), split into milestones A1–A3 in `PLAN.md`.

- **A1 (P1 responsive, typography, colour): done** — commit `b0955f8`.
- **A2 (P2 layout, distill, dialog hardening, code-splitting): done** — see
  `PROGRESS.md` "2026-12-31 (audit remediation A2)" and `TESTING.md`.
- **Next: A3 (P3 clarify, polish, re-audit)**.

## Next task (A3)

1. **clarify** — already done in A1/A2: short phone week/day labels, one-decimal
   chart ticks (`formatTick`), shortened BodyTrends/BodyMeasurementsForm/
   ProfileForm helper copy with constrained measure. Verify once more in the
   browser at 390/1440 and both themes.
2. **polish / audit** — run the bundled detector once on changed files:
   `/Users/harshdeep/.config/opencode/skills/impeccable/scripts/impeccable detect --json --changed`
   from the project root. Then re-run the rendered audit **in this session**
   (single-model workflow forbids delegating to a subagent): reuse the
   `wt-audit/verify-fix.mjs` + `verify-a2.mjs` scripts and the existing audit
   function in `wt-audit/run-audit.mjs`; record the new score / remaining
   findings in `TESTING.md`, `PROGRESS.md` and the audit folder (git-ignored).
3. Update `PLAN.md` A3 → done, `MODEL_HANDOFF.md`, commit locally with a
   Conventional Commit (e.g. `chore(ui): polish copy, re-audit, and record
   verification`), leave `git status` clean. No push.

## Acceptance criteria

See `PLAN.md` A1–A3 and `TESTING.md`. Every milestone keeps existing features
working: one-off plans/logs, unified Workout|Body cards, body-fat method
preference, CSV/Notes import, mobile header menu, `workout-tracker:v1` schema
and storage keys.

## Notes / gotchas

- Shared dialog behavior lives in `src/hooks/useDialog.ts` (topmost-only keys,
  focus trap/restore, scroll lock). `ConfirmDialog` (`role="alertdialog"`) is
  portalled to `body`; any component with its own document-level Escape
  handler must ignore keys while its confirm is open (see `AccountMenu`).
- Lazy chunks in `App.tsx`: `WorkoutProgress`, `BodyTrends`, `DayModal`,
  `ImportDataDialog`, `ProfilePrompt`. Main chunk is ~373 kB; keep it under
  500 kB if adding eager imports.
- Tokens: `text-on-brand` on `.brand-gradient`, `shadow-brand`, and
  `text-data-*` / `bg-data-*/10` / `stroke-data-*` for chart/semantic colour.
  `--ink-3`/`--ink-4` are AA on canvas/surface-2; avoid `ink-4` for body copy.
- `DayModal.css` was deleted; form-guide styles are Tailwind tokens in
  `DayModal.tsx`.
- `MODEL_HANDOFF.md` / `PLAN.md` R2–R7 may lag behind git for older work; do
  not rewrite that history.
- Dev server + headless Chrome may still be running (ports 5187 / 9340);
  helper scripts in the session temp dir (`wt-audit/`). Never commit them.

## How to verify

```bash
cd /Users/harshdeep/Documents/webdev/workout-tracker
npm run lint && npx tsc -b --noEmit && npm test && npm run build
git status --short && git log --oneline -8
```

Do not push to `origin`/`main` during this pass.
