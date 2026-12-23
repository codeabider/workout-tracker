import type { DayPlan, WorkoutLog } from '../types'

export function planFromLog(log: WorkoutLog): DayPlan {
  return {
    type: log.dayType,
    items: log.results.map((result) => ({
      exerciseId: result.exerciseId,
      sets: Math.max(1, result.values.length),
    })),
  }
}
