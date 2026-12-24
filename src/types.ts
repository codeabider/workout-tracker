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
  logs: Record<string, WorkoutLog>
  bodyWeights: Record<string, number>
}

export type CalendarView = 'day' | 'week' | 'month' | 'progress'

export type DayTab = 'track' | 'plan' | 'auto'
