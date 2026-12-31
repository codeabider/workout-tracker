# Model Handoff — Workout Tracker

## Current state

- Date: 2026-12-31
- Branch: `main` (local; **not pushed**).
- Latest code commit: visual refresh V1 (`feat(ui): add pastel dawn palette and
  stat typography`); run `git log --oneline -5` for the exact order.
- Working tree: clean after the V1 commit.
- Earlier audit remediation (A1–A3) is complete: `b0955f8`, `aaee38a`, `978022a`,
  docs `46ff9f1`, `62aaace`; re-audit score 19/20 (git-ignored report in
  `.impeccable/audit/`).

## Current task

Two new milestones requested 2026-12-31: pastel palette + "stat"-y font (V1)
and production demo mode with a Try demo button (D1). Plan in `PLAN.md`
("Visual refresh + prod demo mode"), tests in `TESTING.md`.

- **V1 (done)**: pastel dawn palette (light lilac-cream / dark inky plum, pastel
  brand gradient, `--pastel-*` fills, `--chart-*` soft hues, `--data-*` AA inks,
  `--danger*`) + self-hosted Barlow (UI) / Barlow Condensed (`font-stat`
  display). 108/108 rendered sweep clean, 16/16 dialogs, detector `[]`, gates
  green.
- **Next: D1 — production demo mode**.

## Next task (D1)

1. Storage helper in `src/lib/storage.ts` (or small `src/lib/demo.ts`):
   `DEMO_KEY = 'workout-tracker:demo'`, `isDemoMode()`, `setDemoMode(on)` with
   try/catch like the theme helpers. Additive key only — never touch
   `workout-tracker:v1`, `workout-tracker:v1:updatedAt`, `workout-tracker:theme`.
2. `Login.tsx`: add `onTryDemo: () => void` prop; render a clearly labelled
   **Try demo** button near the sign-in form (below the primary button / under
   the helper text, e.g. secondary button or outlined "or" block) with one line
   of copy: no account needed, data stays in this browser.
3. `App.tsx`:
   - `const [demoMode, setDemoMode] = useState(() => isDemoMode())`.
   - Auth gating skips when `demoMode`: loading, Login and SyncScreen branches
     become `!demoMode && configured && …`.
   - Pass `onTryDemo={enterDemoMode}` to `<Login>`; enter sets flag + state.
   - `useCloudSync({ enabled: configured && !demoMode, userId: demoMode ? null : session?.user.id ?? null, … })`
     so no Supabase call/sync phase runs in demo.
   - Exit affordance: when `demoMode` (and configured), show a "Demo · Sign in"
     control in the desktop header and a "Demo mode — sign in" row in
     `MobileHeaderMenu` (new props `demoMode`, `onExitDemo`). Exit clears the
     flag and sets demoMode false → Login renders; keep demo data in localStorage.
   - Do not render AccountMenu in demo (no account); Profile/Import/Schedule/theme
     keep working.
4. Verify with Supabase env configured (dummy `VITE_SUPABASE_URL` +
   `VITE_SUPABASE_ANON_KEY`): e.g. run a second dev/preview server with those env
   vars so Login renders. Test: Login shows Try demo + normal options; click
   Try demo → onboarding when empty / app when seeded; make a change and reload
   → persisted in `localStorage['workout-tracker:v1']`, still in demo; exit demo
   → Login; no console errors; simulate Supabase requests blocked/assert none in
   demo. Unconfigured localhost must be unchanged.
5. Update `TESTING.md` D1 results, `PROGRESS.md`, `KNOWLEDGE.md` (demo key +
   gating), `README.md`, `PLAN.md` D1 → done, this handoff; commit
   `feat(demo): add Try demo mode for production sign-in`. No push.

## Remaining advisories (P3, optional follow-up)

1. Secondary controls 28–40px tall (Week/Section tabs, header chips, Year day
   cells 36px, trend toggles) pass WCAG 2.5.8 ≥24px but are below 44px touch
   best practice; primary controls are 44px.
2. `AccountMenu` uses `role="menu"`/`menuitem` without Arrow-key roving focus.
3. Week cards truncate long exercise/result strings at xl with `title` tooltips.

Background backlog (unchanged): `progress.md` Open Bugs, PWA manifest/service
worker, sync conflict handling.

## Notes / gotchas

- Palette/typography roles are documented in `KNOWLEDGE.md` ("Palette +
  typography"): `data-*` for coloured text/icons, `chart-*` for chart lines /
  donut / dots, `pastel-*` for fills/badges, `font-stat` only for display/stat
  roles. Fonts live in `src/assets/fonts/` (Barlow 400–700, Barlow Condensed
  600–700) and are referenced from `src/index.css` via `./assets/fonts/...`.
- Shared dialog behavior: `src/hooks/useDialog.ts`; `ConfirmDialog` is portalled
  to `body`; components with their own document Escape/outside-click handlers
  must ignore events while their confirm is open (`AccountMenu`).
- Lazy chunks in `App.tsx`: `WorkoutProgress`, `BodyTrends`, `DayModal`,
  `ImportDataDialog`, `ProfilePrompt`. Main chunk ~372 kB (110 kB gzip).
- `index.html` inline theme bootstrap uses canvas colours `#f6f2fb` / `#100e17`.
- Verification helpers live in session temp (`wt-audit/verify-fix.mjs`,
  `verify-a2.mjs`, `reaudit.mjs`, `shot-visual.mjs`); never commit them.

## How to verify

```bash
cd /Users/harshdeep/Documents/webdev/workout-tracker
npm run lint && npx tsc -b --noEmit && npm test && npm run build
git status --short && git log --oneline -8
```

Do not push during this pass unless the user asks.
