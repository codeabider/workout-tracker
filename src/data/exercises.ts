import type { DayType, ExerciseDef } from '../types';

export const EXERCISES: Record<DayType, ExerciseDef[]> = {
  strength: [
    { id: 'pull-ups', name: 'Pull-Ups', unit: 'reps' },
    {
      id: 'dumbbell-floor-press',
      name: 'Dumbbell Floor Press',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
    {
      id: 'decline-push-ups',
      name: 'Decline Push-Ups (Feet Elevated)',
      unit: 'reps',
    },
    {
      id: 'single-arm-dumbbell-row',
      name: 'Single-Arm Dumbbell Row',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
    {
      id: 'ez-bar-romanian-deadlift',
      name: 'EZ-Bar Romanian Deadlift',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'dumbbell-lateral-raise',
      name: 'Dumbbell Lateral Raise',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 4,
    },
    { id: 'ab-rollout', name: 'Ab Rollout', unit: 'reps' },
    {
      id: 'ez-bar-squat',
      name: 'EZ-Bar Squat',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'ez-bar-row',
      name: 'EZ-Bar Row',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'ez-bar-glute-bridge',
      name: 'EZ-Bar Glute Bridge',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'resistance-band-hamstring-curl',
      name: 'Resistance Band Hamstring Curl',
      unit: 'reps',
    },
    {
      id: 'dumbbell-standing-calf-raise',
      name: 'Dumbbell Standing Calf Raise',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
    {
      id: 'ez-bar-curl',
      name: 'EZ-Bar Curl',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'ez-bar-overhead-triceps-extension',
      name: 'EZ-Bar Overhead Triceps Extension',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'dumbbell-weighted-crunch',
      name: 'Dumbbell Weighted Crunch',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
    { id: 'side-plank', name: 'Side Plank', unit: 'secs' },
    {
      id: 'ez-bar-kneeling-shoulder-press',
      name: 'EZ-Bar Kneeling Shoulder Press',
      unit: 'reps',
      weightMode: 'total',
      defaultWeight: 24,
    },
    {
      id: 'dumbbell-fly',
      name: 'Dumbbell Fly',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
    {
      id: 'resistance-band-face-pull',
      name: 'Resistance Band Face Pull',
      unit: 'reps',
    },
    {
      id: 'dumbbell-hammer-curl',
      name: 'Dumbbell Hammer Curl',
      unit: 'reps',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
    {
      id: 'dumbbell-farmer-carry',
      name: 'Dumbbell Farmer Carry',
      unit: 'secs',
      weightMode: 'per-hand',
      defaultWeight: 12,
    },
  ],

  cardio: [
    { id: 'cycling', name: 'Cycling', unit: 'mins' },
    { id: 'indoor-walking', name: 'Indoor Walking', unit: 'mins' },
  ],

  recovery: [
    { id: 'incline-walk', name: 'Post-Dinner Incline Walk', unit: 'mins' },
    { id: 'stretching', name: 'Full-Body Stretching', unit: 'mins' },
    { id: 'foam-rolling', name: 'Foam Rolling', unit: 'mins' },
    { id: 'mobility-flow', name: 'Mobility Flow', unit: 'mins' },
    { id: 'easy-walk', name: 'Easy Walk', unit: 'mins' },
    { id: 'breathing', name: 'Breathing & Wind-Down', unit: 'mins' },
  ],
};

const ALL_EXERCISES = Object.values(EXERCISES).flat();

export function getExercise(id: string): ExerciseDef | undefined {
  return ALL_EXERCISES.find((exercise) => exercise.id === id);
}

export function getExerciseName(id: string): string {
  return getExercise(id)?.name ?? id;
}
