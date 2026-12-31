# Model Handoff — Workout Tracker

## Current state

- Date: 2026-12-31
- Branch: `main` (local; **not pushed**). Run `git log --oneline -6` for exact
  hashes; latest code commits:
  - `8f57270` `feat(ui): add pastel dawn palette and stat typography` (V1)
  - `feat(demo): add Try demo mode for production sign-in` (D1 — latest)
  - Earlier audit remediation: `b0955f8`, `aaee38a`, `978022a`, docs `46ff9f1`,
    `62aaace`.
- Working tree: clean after the D1 commit.

## Completed this session

1. **Audit remediation A1–A3** — 13/20 → 19/20, 0 P0–P2, 3 P3 advisories
   (report in `.impeccable/audit/2026-12-31T08-23-55Z__workout-tracker-reaudit.md`,
   git-ignored).
2. **V1 pastel + stat typography** — pastel dawn light/dark palette, pastel
   brand gradient, `--pastel-*` fills, `--chart-*` soft hues, `--data-*` AA inks,
   `--danger*`; self-hosted Barlow (UI) + Barlow Condensed (`font-stat` display)
   in `src/assets/fonts/`; no Tailwind palette classes left in components.
   108/108 rendered sweep clean, 16/16 dialogs, detector `[]`, gates green.
3. **D1 production demo mode** — `workout-tracker:demo` flag (`src/lib/demo.ts`),
   `Try demo — no sign-in` on Login, auth/sync skipped in demo
   (`useAuthSession(!demoMode)`, `useCloudSync enabled: configured && !demoMode`),
   `DemoExitButton` in desktop header + onboarding, Sign in row + Demo pill in
   mobile header/menu, demo uses the same `workout-tracker:v1` localStorage
   document; `getSupabase()` now lazily imports `@supabase/supabase-js` so demo
   and localhost never fetch auth code and the configured prod build clears the
   >500 kB warning. Verified 14/14 on a configured production preview
   (`verify-demo.mjs`), 0 console errors.

See `PLAN.md` (V1/D1), `TESTING.md` (V1/D1 results), `progress.md` changelog and
`KNOWLEDGE.md` ("Palette + typography", "Demo mode + lazy Supabase client") for
details.

## Remaining advisories (P3, optional follow-up)

1. Secondary controls 28–40px tall (Week/Section tabs, header chips, Year day
   cells 36px, trend toggles) pass WCAG 2.5.8 ≥24px but are below 44px touch
   best practice; primary controls are 44px.
2. `AccountMenu` uses `role="menu"`/`menuitem` without Arrow-key roving focus.
3. Week cards truncate long exercise/result strings at xl with `title` tooltips.

Background backlog (unchanged): `progress.md` Open Bugs (PR baseline/zero-save/
ghost-weight/progression, sync robustness), PWA manifest/service worker.

## Notes / gotchas

- **Supabase is lazy now**: import `getSupabase` (never a sync `supabase` client)
  and `await` it. `useAuthSession(enabled=false)` does nothing. `public` build
  emits the lazy `dist-*.js` chunk even when unconfigured, but it is only fetched
  when auth/sync runs.
- **Demo mode**: `isDemoMode()`/`setDemoMode()` in `src/lib/demo.ts`; flag key
  `workout-tracker:demo`. Do not delete `workout-tracker:v1` when exiting demo.
  Demo UI is only offered when Supabase env is configured (Login only exists then).
- **Fonts**: in `src/assets/fonts` (Barlow 400–700, Barlow Condensed 600–700),
  `@font-face` at top of `src/index.css` with `./assets/fonts/...` URLs.
  `font-stat` is for display/stat roles only. `tabular-nums` works in both faces.
- **Colour roles**: `data-*` (AA text/icons/chips), `chart-*` (chart lines, donut,
  dots), `pastel-*` (fills/badges), `text-on-brand` on `.brand-gradient`.
  `index.html` theme bootstrap uses canvas colours `#f6f2fb` / `#100e17`.
- Shared dialogs: `src/hooks/useDialog.ts`; `ConfirmDialog` is portalled to body.
- Lazy chunks in `App.tsx`: `WorkoutProgress`, `BodyTrends`, `DayModal`,
  `ImportDataDialog`, `ProfilePrompt`.
- Verification helpers live in the session temp dir (`wt-audit/`: `verify-fix.mjs`,
  `verify-a2.mjs`, `reaudit.mjs`, `verify-demo.mjs`, `shot-visual.mjs`); never
  commit them. Demo verification needs a build/preview with dummy
  `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` env vars.

## Not verified

- Real devices / Safari / Firefox, screen-reader pass, Lighthouse/runtime profiling.
- Real Supabase magic-link / password / Google sign-in against a live project
  (no credentials here); auth handlers were type-checked and the Login page's
  lazy auth chunk load was confirmed on a configured production preview.
- Backend sync writes/reads (useCloudSync) in configured mode were not exercised.

## How to verify

```bash
cd /Users/harshdeep/Documents/webdev/workout-tracker
npm run lint && npx tsc -b --noEmit && npm test && npm run build
git status --short && git log --oneline -8
```

Do not push during this session unless the user asks.
