import type { DayType } from '../types'

export const DAY_TYPES: DayType[] = ['strength', 'cardio', 'recovery']

export function isDayType(value: unknown): value is DayType {
  return value === 'strength' || value === 'cardio' || value === 'recovery'
}
