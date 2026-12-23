# Workout Tracker

Plan your week and track your sets. A local-first workout tracker for strength, cardio, and recovery days.

Live app: https://codeabider.github.io/workout-tracker/

## Features

- Weekly schedule (Monday-first) with Strength, Cardio, or Recovery for each day
- Day, Week, and Month views with prev/next navigation and Today shortcut
- Exercise checklist with per-exercise set targets
- Set-by-set logging (leave any set blank to skip it)
- Dark theme by default, with a light/dark toggle
- Data saved on-device in `localStorage` (`workout-tracker:v1`); theme in `workout-tracker:theme`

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

## Deployment

Any push to `main` builds the app and deploys `dist/` to GitHub Pages via `.github/workflows/deploy.yml`. The production build uses the `/workout-tracker/` base path.
