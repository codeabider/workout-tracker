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

## Audit remediation A2 — Layout, distill, dialogs, splitting (pending)

| # | Scenario | Expected |
|---|---|---|
| A2.1 | Open each dialog (Day modal, Import, Profile, Edit schedule, Profile prompt) | Focus moves inside, Tab cycles, Escape closes, focus returns to the trigger |
| A2.2 | Stacked confirmation inside Day modal / account menu | Escape closes only the top confirmation; focus returns to its trigger |
| A2.3 | Destructive actions (remove plan type, remove one-off, delete log, delete all data) | In-app confirmation dialog; no native `window.confirm` |
| A2.4 | Day view heading order | `h1` → `h2` → `h3` with no skipped level |
| A2.5 | Progress build + view | Progress views load lazily; main chunk under 500 kB; no warning; views render identically |
| A2.6 | Year/Month/Week/Progress layout at 1440/768/390 | No nested card borders in Year, Progress, Day; Week cards size to content; no overflow |

## Audit remediation A3 — Copy, polish, re-audit (pending)

| # | Scenario | Expected |
|---|---|---|
| A3.1 | Weight/BMI chart y-axis ticks | At most one decimal (two only for sub-unit ratio charts) |
| A3.2 | Body helper copy | ≤ ~80 characters per line, 12px text, constrained measure |
| A3.3 | Detector + rendered re-audit | Score improves; remaining findings explained |
