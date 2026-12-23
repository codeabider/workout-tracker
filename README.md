# Workout Tracker

Plan your week and track your sets. A local-first workout tracker for strength, cardio, and recovery days.

Live app: https://codeabider.github.io/workout-tracker/

## Features

- Weekly schedule (Monday-first) with one or more of Strength, Cardio, or Recovery for each day
- Multiple workout types on the same day, each with its own plan and log
- Day, Week, and Month views with prev/next navigation and Today shortcut
- Per-type exercise checklist with set targets
- Set-by-set logging per workout type (leave any set blank to skip it)
- Dark theme by default, with a light/dark toggle
- Local-first storage in `localStorage` (`workout-tracker:v1`); theme in `workout-tracker:theme`
- Optional cloud sync: sign in with an email magic link or Google account to keep your data in sync across devices
- Delete all data from the account menu to reset your schedule, plans, and logs on every signed-in device

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm run build
npm run preview
```

## Exercise catalog

Edit `src/data/exercises.ts` to add or change exercises. Each exercise has an `id`, `name`, and `unit` (`reps`, `mins`, or `secs`).

## Cloud sync (Supabase)

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set at build time, the app requires sign-in and syncs each user's tracker state to a `tracker_state` row protected by Row Level Security. Without those variables, the app runs in local-only mode.

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. In Authentication → URL Configuration, set the Site URL to `https://codeabider.github.io/workout-tracker/` and add redirect URLs for `https://codeabider.github.io/workout-tracker/**` and `http://localhost:5173/**`.
4. Put the Project URL and `anon` public key in `.env.local` for local development, or in the repository's Actions variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
5. Optional Google sign-in: enable the Google provider in Supabase (using a Google Cloud OAuth web client whose redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`) and set `VITE_GOOGLE_LOGIN=true`.

## Deleting your data

- **In the app:** while signed in, open the account menu (avatar in the top right) and choose **Delete all data**. This clears your schedule, plans, and logs on this device and syncs the empty state to your other signed-in devices. You stay signed in and can set up a fresh schedule.
- **Remove the account entirely:** in the Supabase dashboard, open Authentication → Users and delete your user. The `tracker_state` row is removed automatically (`on delete cascade`).

## Deployment

Any push to `main` builds the app and deploys `dist/` to GitHub Pages via `.github/workflows/deploy.yml`. The production build uses the `/workout-tracker/` base path and reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_GOOGLE_LOGIN` from repository Actions variables.
