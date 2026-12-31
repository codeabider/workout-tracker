# Model Handoff — Workout Tracker

## Current state

- Date: 2026-12-31
- Branch: `main` (local; **not pushed**). Latest commits:
  - `5fbca9c` `feat(ui): refresh palette with Butter & Plum tones` (V2 — latest code commit)
  - `153a372` `feat(demo): add Try demo mode for production sign-in` (D1)
  - `8f57270` `feat(ui): add pastel dawn palette and stat typography` (V1)
  - Earlier audit remediation: `b0955f8`, `aaee38a`, `978022a`, docs `46ff9f1`,
    `62aaace`.
- Working tree: clean after the V2 code + docs commits.

## Completed this session

1. **V2 Butter & Plum palette (colour-only)** — Portfolio-inspired palette with
   pink/rose removed per follow-up. Light: butter-cream canvas `#fbf4dc`,
   warm cream surfaces `#fff9ea → #f3e6c6`, plum ink ramp
   `#3b1e45/#553360/#6e5478/#776080`, plum accent `#4a2255` +
   `--on-accent #fff8e6`, brand gradient butter → peach → lilac
   (`#fbe9b0/#ffd9c2/#dcd2f5`). Dark: aubergine `#1d1329`, surfaces
   `#2a1d3d/#332547/#40305a`, cream inks `#fbf2e2/#e3d3e6/#bdaac9/#b29dbf`,
   butter-gold accent `#f6ce8e` + `#2a1630` on-accent, brand gradient
   `#efd291/#f0b79e/#b4a6ea`, deep muted `--pastel-*` fills so chips keep AA.
   Categories now: strength coral, cardio sky, recovery mint/teal, weight
   sand/amber, bodyfat lilac, BMI periwinkle, measure teal. New tokens
   `--on-accent`, `--on-danger`, `--scrim`, `--selection`, `--ambient-a/b/c`;
   primary actions and selected controls use `bg-accent text-on-accent`; modal
   overlays use `bg-scrim`; `dangerBtn`/`ConfirmDialog` use danger tokens (last
   `rose-*` classes removed); `AmbientBackdrop` reads ambient vars; favicon and
   `index.html` theme colours updated. No layout, typography, copy, feature,
   storage or auth changes.
   Verified: rendered sweep 108 states (0 overflow/overlap/tiny targets/tiny
   text; only brand-gradient false positives + unchanged under-44 advisory),
   re-audit 38 states 0 flags, interaction suite 16/16, configured preview
   login light/dark 0 console errors, detector `[]`, all gates green.
2. **D1 production demo mode** (previous) — `workout-tracker:demo` flag,
   Try demo on Login, auth/sync skipped in demo, lazy Supabase client.
3. **V1 pastel + stat typography** (earlier, now colour-superseded by V2) —
   Barlow/Barlow Condensed self-hosted fonts remain unchanged.

See `PLAN.md` (V2), `TESTING.md` (V2 results), `progress.md` changelog and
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

- **Palette tokens** live in `src/index.css` (`:root` light, `.dark` night,
  `@theme inline` Tailwind mapping). Use semantic utilities only:
  `bg-accent text-on-accent` (primary/selected), `bg-scrim` (overlays),
  `text-danger`/`bg-danger`/`text-on-danger` (destructive), `data-*`
  (AA text/icons), `chart-*` (lines/dots/donut, ≥3:1 on light surface),
  `pastel-*` (fills/badges; dark values are deep muted tints). No pink/rose
  tokens; only Google OAuth logo hexes remain outside the token blocks (plus
  neutral black shadows in button utility classes).
- **`index.html`** theme-color + bootstrap background must stay in sync with
  `--canvas`: `#fbf4dc` light / `#1d1329` dark. Theme storage key unchanged
  (`workout-tracker:theme`; dark remains default).
- **Supabase is lazy**: import `getSupabase` (never a sync `supabase` client)
  and `await` it. `useAuthSession(enabled=false)` does nothing. Demo mode never
  calls it.
- **Demo mode**: `isDemoMode()`/`setDemoMode()` in `src/lib/demo.ts`; flag key
  `workout-tracker:demo`. Do not delete `workout-tracker:v1` when exiting demo.
  Demo UI is only offered when Supabase env is configured (Login only exists then).
- **Fonts**: in `src/assets/fonts` (Barlow 400–700, Barlow Condensed 600–700),
  `@font-face` at top of `src/index.css` with `./assets/fonts/...` URLs.
  `font-stat` is for display/stat roles only. `tabular-nums` works in both faces.
- Shared dialogs: `src/hooks/useDialog.ts`; `ConfirmDialog` is portalled to body.
- Lazy chunks in `App.tsx`: `WorkoutProgress`, `BodyTrends`, `DayModal`,
  `ImportDataDialog`, `ProfilePrompt`.
- Verification helpers live in the session temp dir (`wt-audit/`):
  `verify-fix.mjs` (108-state rendered sweep), `reaudit.mjs` (38 states with
  gradient-text skip), `verify-a2.mjs` (dialogs 16/16), `shot-v2.mjs` (visual
  screenshots + computed tokens), `login-v2.mjs` (configured preview Login);
  never commit them. `verify-fix.mjs` reports brand-gradient text as low
  contrast because it cannot composite background images — on-brand contrast is
  verified by calculation (see `TESTING.md`).

## Not verified

- Real devices / Safari / Firefox, screen-reader pass, Lighthouse/runtime profiling.
- Real Supabase magic-link / password / Google sign-in against a live project
  (no credentials here); auth handlers remain type-checked and the Login page's
  lazy auth chunk load was confirmed earlier on a configured production preview.
- Backend sync writes/reads (useCloudSync) in configured mode were not exercised.

## How to verify

```bash
cd /Users/harshdeep/Documents/webdev/workout-tracker
npm run lint && npx tsc -b --noEmit && npm test && npm run build
git status --short && git log --oneline -8
```

Do not push during this session unless the user asks.
