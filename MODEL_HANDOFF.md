# Model Handoff — Workout Tracker

## Current state

- Date: 2026-12-31
- Branch: `main` (local; **not pushed**). Latest code commit: `978022a` (A3);
  docs commits `46ff9f1` and the docs-sync commit on top (check
  `git log --oneline -3`).
- Working tree: clean after the docs-sync commit.
- Discrepancy found at start of this pass: this file previously described branch
  `agent/ui-ux-metrics-refresh` / "next: R2" while `git log` already had the
  R1–R3 work on `main` (`8f61607`). Git was treated as source of truth; the old
  branch pointer still exists at the same commit. `PLAN.md` R2–R7 statuses were
  left as recorded.

## Audit remediation — complete

Source audit: `.impeccable/audit/2026-12-31T07-44-21Z__workout-tracker.md`
(13/20, 16 issues). Re-audit: `.impeccable/audit/2026-12-31T08-23-55Z__workout-tracker-reaudit.md`
(**19/20**, 0 P0–P2, 3 P3 advisories). Both audit files are git-ignored.

| Milestone | Commit | Scope |
|---|---|---|
| A1 | `b0955f8` | responsive header/Month/Year, 11px type floor, AA ink tokens, `--on-brand` + `--data-*` tokens, shadow tokens, raw-hex removal, form-guide CSS removed |
| A2 | `aaee38a` | shared `useDialog`, in-app `ConfirmDialog` (no `window.confirm`), heading order, flattened Day/Year/Progress, eyebrow removal, lazy chunks, blur reduction, detector-driven fixes |
| A3 | `978022a` (+ docs `46ff9f1`) | one-decimal ticks, label-gap fix, shortened helper copy, easing fix, title tooltips, AA check disks, re-audit + docs |

## Remaining advisories (P3, optional follow-up)

1. Secondary controls 28–40px tall (Week/Section tabs, header chips, Year day
   cells 36px, trend toggles) pass WCAG 2.5.8 ≥24px but are below 44px touch
   best practice; primary controls are 44px.
2. `AccountMenu` uses `role="menu"`/`menuitem` without Arrow-key roving focus
   (Escape, outside click, Tab work).
3. Week cards truncate long exercise/result strings at xl with `title` tooltips;
   full values live in the Day dialog (intentional density tradeoff).

Background backlog (unchanged): `progress.md` Open Bugs (PR baseline/zero-save/
ghost-weight/progression, whole-document sync), PWA manifest/service worker.

## Notes / gotchas

- Shared dialog behavior: `src/hooks/useDialog.ts` (topmost-only keys, focus
  trap/restore, scroll lock, `[data-autofocus]`). `ConfirmDialog` is portalled
  to `body`; any component with its own document Escape handler must ignore
  keys while its confirm is open (see `AccountMenu`).
- Lazy chunks in `App.tsx`: `WorkoutProgress`, `BodyTrends`, `DayModal`,
  `ImportDataDialog`, `ProfilePrompt`. Main chunk ~373 kB (110 kB gzip); keep
  it under 500 kB if adding eager imports.
- Tokens: `text-on-brand` on `.brand-gradient`, `shadow-brand`,
  `text-data-*` / `bg-data-*/10` / `stroke-data-*` for chart/semantic colour.
  `--ink-3`/`--ink-4` are AA on canvas/surface-2; avoid `ink-4` for body copy.
- `MonthCalendar` renders a phone-only agenda below the grid; `YearCalendar`
  renders a phone month index (<640 px) and flat mini-months at ≥640 px.
- Verification helpers live in session temp (`wt-audit/verify-fix.mjs`,
  `verify-a2.mjs`, `reaudit.mjs`, `run-audit.mjs`); never commit them.
- Not verified: real devices/Safari/Firefox, screen-reader/Lighthouse passes,
  Supabase/auth paths (not configured in local mode).

## How to verify

```bash
cd /Users/harshdeep/Documents/webdev/workout-tracker
npm run lint && npx tsc -b --noEmit && npm test && npm run build
git status --short && git log --oneline -8
```

Do not push during this pass unless the user asks.
