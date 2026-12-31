# Workout Tracker

Plan your week and track your sets. A local-first workout tracker for strength, cardio, and recovery days.

Live app: https://codeabider.github.io/workout-tracker/

## Features

- Weekly schedule (Monday-first) with one or more of Strength, Cardio, or Recovery for each day
- Multiple workout types on the same day, each with its own plan and log
- **One-off workouts:** log a workout on any date without changing the weekly schedule — one-off plans and logs stay on that date and are never copied to future weeks. Use **Edit schedule** to change recurring days/types
- **Daily recovery walk** shortcut in setup adds Recovery with a 1-set Post-Dinner Incline Walk plan to all 7 days while preserving existing strength/cardio plans
- **Day, Week, Month, Year, and Progress views** with prev/next navigation, a Today shortcut, and a mobile bottom nav
- **Unified calendars with only-when-needed tabs:** Week shows all 7 days together — each card shows a compact **Workout | Body** switch only when that day has both kinds of data, shows the single present kind without tabs, and marks unscheduled days as rest days (rest cards open a one-off workout or body check-in). Month shows workout types/logs and body weight, body fat and measurements on the same cells; clicking a day opens the Day dialog on the matching tab. On phones the Month grid shows day numbers and compact activity marks, with a readable day-by-day agenda beneath it. **Year** shows twelve Apple Calendar–style mini months for the whole year with planned/logged workout and body check-in dots, month-name shortcuts into Month view, and every day clickable to open its Day dialog; on phones the Year view is a compact month index that opens Month. Day is actionable on every day: rest days offer **Log one-off workout** and **Add body check-in**, body-only days include a **Log one-off workout** action, and workout days keep their log/plan controls; a lone workout or body view renders without a tab bar, and a Workout | Body switch appears only when both exist. The **Day dialog** always offers top-level Workout | Body tabs, a one-off workout builder that stays on that date, and the Track / Edit plan sub-tabs for Workout. **Progress** switches between workout progress and body trends with a Workout | Body tab
- Per-type exercise checklist with set targets; rep exercises default to 3 sets and timed exercises (walking, cycling, stretching) default to 1 set
- Set-by-set logging per workout type, including per-set lifted weight (kg) for dumbbell and EZ-bar exercises (dumbbell weight is per hand; EZ-bar weight is total)
- Optional daily body weight (kg) and measurements (chest, waist, neck, and left/right biceps, relaxed and flexed) on Day/Week/Month and in the Day dialog. Enter measurements in cm or inches — stored canonically in cm and auto-converted on display; previous values appear as ghost placeholders and fields save on blur
- **Import** body weight or measurements from a CSV file or pasted text (header **Import** button): flexible dates, tab/comma/semicolon rows, cm/inch conversion, preview with skip/overwrite or field-level merge for existing days, and downloadable templates. Pasted measurement tables are also recognised (Biceps, Waist, Chest, or the Waist/Neck lines of a Body fat table)
- **Profile** (sex, age, height; hip for women) is set once per user via a one-time prompt after setup (skippable), the header **Profile** button, or the top of Body Progress. It syncs like the rest of your data
- **Body fat % estimate** on Body Day, Week, Month, and Progress: US Navy circumference method from waist, neck (plus hip for women) and height; falls back to an age-adjusted BMI estimate from weight, height, sex, and age when circumference data is unavailable. Shown with a trend chart, category, and change since first estimate
- **Flexible progress history range:** one shared control on Progress (Workout and Body) filters charts to the **last X days, weeks, months, or years** (any custom X from 1 to 999; calendar-aligned for weeks/months/years). Activity buckets follow the selected unit (by day/week/month/year), and line-chart tooltips support mouse, touch, and keyboard arrows
- **Workout Progress:** per-exercise progress (top-set weight or total reps/minutes trend, range stats and recent sessions), a workout-mix donut with range totals (sessions, active days, sets, current streak, average sessions per week), an activity-over-time stacked chart with this week’s total, a training-days-by-weekday consistency chart, and all-time personal records
- **Body Progress:** body-weight trend and range change, body composition (BMI with healthy-range band, or waist-to-height with a 0.5 guide, from profile height), body-fat estimate with trend, per-field measurement trend, measurements editor with date picker for backfilling + unit toggle, latest-vs-first table with flex gain, and history with per-entry delete
- **Butter & Plum** light/dark themes (dark by default, with a light/dark toggle): butter-cream paper and deep plum in the day theme, aubergine and butter-gold at night, with coral, teal, sky, mint, sand and lilac pastels (no pink/rose); Barlow for UI text and Barlow Condensed for period titles, headings and stat readouts
- Local-first storage in `localStorage` (`workout-tracker:v1`); theme in `workout-tracker:theme`. Measurements/profile/unit preference live in the same synced state document, so older saved states load with cm defaults
- Optional cloud sync: sign in with an email magic link, email + password, or Google account to keep your data in sync across devices
- Set a password from the account menu while signed in, then use email + password sign-in on new devices
- **Demo mode:** on the sign-in screen, **Try demo — no sign-in** opens the tracker without an account, storing everything in this browser's `localStorage` exactly like the local-only build. A **Demo · Sign in** control (header, onboarding screen, or the mobile menu's Sign in row) returns to sign-in without deleting the demo data. Demo sessions never contact Supabase or load its client code
- **Delete all data** from the account menu to reset your schedule, plans, and logs on every signed-in device; destructive actions (remove plan, delete log, delete all data) use an in-app confirmation dialog
- Keyboard-accessible dialogs (initial focus, Tab trap, Escape to close, focus restore), AA-contrast light/dark colour tokens, compact phone labels, and on-demand loading for Progress views, the Day dialog, Import and the profile prompt

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run lint
npm test
npm run build
npm run preview
```

## Exercise catalog

Edit `src/data/exercises.ts` to add or change exercises. Each exercise has an `id`, `name`, `unit` (`reps`, `mins`, or `secs`), and an optional `weightMode`: `per-hand` (dumbbell weight per hand) or `total` (EZ-bar total weight). Weighted exercises show a per-set kilogram input while logging. Every exercise also needs a matching entry in `src/data/exerciseGuides.ts` (enforced by `exerciseGuides.test.ts`); the form guide appears as an expandable fold on each exercise in the Day dialog's Track panel.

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
