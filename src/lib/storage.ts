import type { AppState } from '../types'

const STORAGE_KEY = 'workout-tracker:v1'
const UPDATED_AT_KEY = 'workout-tracker:v1:updatedAt'

export function normalizeState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== 'object') return null
  const parsed = raw as Partial<AppState>
  if (!parsed.workoutDays || !Array.isArray(parsed.workoutDays)) return null
  const workoutDays = parsed.workoutDays.filter(
    (day): day is number => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6,
  )
  if (workoutDays.length === 0) return null
  return {
    workoutDays,
    plans: parsed.plans && typeof parsed.plans === 'object' ? parsed.plans : {},
    logs: parsed.logs && typeof parsed.logs === 'object' ? parsed.logs : {},
  }
}

export function loadState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    return normalizeState(JSON.parse(raw))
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

export function loadUpdatedAt(): string | null {
  try {
    return localStorage.getItem(UPDATED_AT_KEY)
  } catch {
    return null
  }
}

export function saveUpdatedAt(updatedAt: string): void {
  try {
    localStorage.setItem(UPDATED_AT_KEY, updatedAt)
  } catch {
    return
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
    localStorage.removeItem(UPDATED_AT_KEY)
  } catch {
    return
  }
}
