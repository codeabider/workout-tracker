# Workout Tracker

Plan your week and track your sets. A local-first workout tracker for strength, cardio, and recovery days.

Live app: https://codeabider.github.io/workout-tracker/

## Features

- Weekly schedule (Monday-first) with one or more of Strength, Cardio, or Recovery for each day
- Multiple workout types on the same day, each with its own plan and log
- **Daily recovery walk** shortcut in setup adds Recovery with a 1-set Post-Dinner Incline Walk plan to all 7 days while preserving existing strength/cardio plans
- Day, Week, Month, and Progress views in the Workout tracker with prev/next navigation and Today shortcut
- Per-type exercise checklist with set targets; rep exercises default to 3 sets and timed exercises (walking, cycling, stretching) default to 1 set
- Set-by-set logging per workout type, including per-set lifted weight (kg) for dumbbell and EZ-bar exercises (dumbbell weight is per hand; EZ-bar weight is total)
- **Two separate trackers:** **Workout** (Day, Week, Month, Progress — sets, reps & weights only) and **Body** (Log, Week, Trends — body weight, measurements, and body fat only), switched from the tracker pill under the header
- Optional daily body weight (kg) in the Body tracker: on the Log day page, on every Week card, and for today in Trends
- **Body measurements** in the Body tracker: chest, waist, neck, and left/right biceps (relaxed and flexed). Enter in cm or inches — stored canonically in cm and auto-converted on display; previous values appear as ghost placeholders and fields save on blur
- **Profile** (sex and height, hip for women) is set once per user from the header **Profile** button or the top of the Body Trends measurements card, and syncs like the rest of your data
- **Import** body weight or measurements from a CSV file or pasted text (header **Import** button): flexible dates, cm/inch conversion, preview with skip/overwrite for existing days, downloadable templates
- **Body fat % estimate** (US Navy circumference method) in Body Trends, from waist, neck (plus hip for women) and the one-time profile. Shown with a trend chart, category, and change since first estimate
- **Progress** (Workout): per-exercise progress (total reps/minutes plus top-set weight trend and recent sessions), weekly logged sessions by workout type, and personal records
- **Trends** (Body): body-weight trend and body-measurement trends (any field, latest vs first, bicep flex gain, history)
- Dark theme by default, with a light/dark toggle
- Local-first storage in `localStorage` (`workout-tracker:v1`); theme in `workout-tracker:theme`. Measurements/profile/unit preference live in the same synced state document, so older saved states load with cm defaults
- Optional cloud sync: sign in with an email magic link, email + password, or Google account to keep your data in sync across devices
- Set a password from the account menu while signed in, then use email + password sign-in on new devices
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

Edit `src/data/exercises.ts` to add or change exercises. Each exercise has an `id`, `name`, `unit` (`reps`, `mins`, or `secs`), and an optional `weightMode`: `per-hand` (dumbbell weight per hand) or `total` (EZ-bar total weight). Weighted exercises show a per-set kilogram input while logging.

## Cloud sync (Supabase)

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set at build time, the app requires sign-in and syncs each user's tracker state to a `tracker_state` row protected by Row Level Security. Without those variables, the app runs in local-only mode.

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. In Authentication → URL Configuration, set the Site URL to `https://codeabider.github.io/workout-tracker/` and add redirect URLs for `https://codeabider.github.io/workout-tracker/**` and `http://localhost:5173/**`.
4. Put the Project URL and `anon` public key in `.env.local` for local development, or in the repository's Actions variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
5. Optional Google sign-in: enable the Google provider in Supabase (using a Google Cloud OAuth web client whose redirect URI is `https://<project-ref>.supabase.co/auth/v1/callback`) and set `VITE_GOOGLE_LOGIN=true`.

## Sign-in notes

- **Email rate limit:** Magic-link emails use Supabase's built-in email sender, which is limited to **2 emails per hour for the entire project**. `email rate limit exceeded` means that hourly email quota was used, not that there is a device/login limit. Configure custom SMTP in Supabase for production, or set a password from the account menu on a signed-in device and use password sign-in on other devices (no email needed).
- **iOS home-screen web app:** An installed home-screen web app has its own storage separate from Safari, so it needs its own one-time sign-in. Password sign-in is the most reliable option there, since magic-link emails may open in Safari instead of the home-screen app.

## Deleting your data

- **In the app:** while signed in, open the account menu (avatar in the top right) and choose **Delete all data**. This clears your schedule, plans, logs, body weight, measurements, and profile on this device and syncs the empty state to your other signed-in devices. You stay signed in and can set up a fresh schedule.
- **Remove the account entirely:** in the Supabase dashboard, open Authentication → Users and delete your user. The `tracker_state` row is removed automatically (`on delete cascade`).

## Deployment

Any push to `main` builds the app and deploys `dist/` to GitHub Pages via `.github/workflows/deploy.yml`. The production build uses the `/workout-tracker/` base path and reads `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, and `VITE_GOOGLE_LOGIN` from repository Actions variables.
