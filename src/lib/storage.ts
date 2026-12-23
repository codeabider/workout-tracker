import type { AppState } from '../types'

const STORAGE_KEY = 'workout-tracker:v1'

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AppState> | null
    if (!parsed || !Array.isArray(parsed.workoutDays)) return null
    const workoutDays = parsed.workoutDays.filter(
      (day): day is number => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6,
    )
    if (workoutDays.length === 0) return null
    return {
      workoutDays,
      plans: parsed.plans && typeof parsed.plans === 'object' ? parsed.plans : {},
      logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
    }
  } catch {
    return null
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    return
  }
}
