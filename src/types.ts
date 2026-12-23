export type DayType = 'strength' | 'cardio' | 'recovery'

export type Unit = 'reps' | 'mins' | 'secs'

export interface ExerciseDef {
  id: string
  name: string
  unit: Unit
}

export interface PlanItem {
  exerciseId: string
  sets: number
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
}

export type CalendarView = 'day' | 'week' | 'month'

export type DayTab = 'track' | 'plan' | 'auto'
