export type DayType = 'strength' | 'cardio' | 'recovery'

export type Unit = 'reps' | 'mins' | 'secs'

export type WeightMode = 'per-hand' | 'total'

export interface ExerciseDef {
  id: string
  name: string
  unit: Unit
  weightMode?: WeightMode
  defaultWeight?: number
}

export interface PlanItem {
  exerciseId: string
  sets: number
  repMin?: number
  repMax?: number
  increment?: number
}

export interface DayPlan {
  type: DayType
  items: PlanItem[]
}

export interface ExerciseResult {
  exerciseId: string
  exerciseName: string
  unit: Unit
  values: (number | null)[]
  weights?: (number | null)[]
}

export interface LogSection {
  type: DayType
  results: ExerciseResult[]
  savedAt: string
}

export interface WorkoutLog {
  date: string
  sections: LogSection[]
}

export interface AppState {
  workoutDays: number[]
  plans: Record<number, DayPlan[]>
  /** One-off plans keyed by ISO date; never copied to other dates by the weekly schedule. */
  datePlans: Record<string, DayPlan[]>
  logs: Record<string, WorkoutLog>
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  measurementUnit: MeasurementUnit
  /** Which body-fat estimate is shown everywhere (read-only cards, day view, trends). */
  bodyFatMethod?: 'navy' | 'bmi'
  profile?: BodyProfile
}

export type CalendarView = 'day' | 'week' | 'month' | 'year' | 'progress'

export type DayTab = 'track' | 'plan' | 'body' | 'auto'

export type MeasurementUnit = 'cm' | 'in'

export type Sex = 'male' | 'female'

export type MeasurementKey =
  | 'chest'
  | 'waist'
  | 'neck'
  | 'bicepLeft'
  | 'bicepLeftFlexed'
  | 'bicepRight'
  | 'bicepRightFlexed'

/** Body circumferences, always stored in centimetres (display unit is separate). */
export interface BodyMeasurements {
  chest?: number
  waist?: number
  neck?: number
  bicepLeft?: number
  bicepLeftFlexed?: number
  bicepRight?: number
  bicepRightFlexed?: number
}

/** Minimum profile data needed for body-fat estimates. Heights/hips in cm. */
export interface BodyProfile {
  sex?: Sex
  /** Age in years; used for the age-adjusted BMI body-fat estimate. */
  age?: number
  heightCm?: number
  hipCm?: number
  /** Set once the user skips the one-time profile prompt so it does not reappear. */
  promptDismissed?: boolean
}
