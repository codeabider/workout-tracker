import { getExercise } from '../data/exercises'
import type { DayType, Unit, WeightMode, WorkoutLog } from '../types'
import {
  addDays,
  formatMonthDay,
  isValidISODate,
  parseISODate,
  startOfWeek,
  toISO,
} from './date'
import { DAY_TYPES } from './dayTypes'

export interface BodyWeightEntry {
  date: string
  weight: number
}

export interface ExerciseSession {
  date: string
  sets: number
  total: number
  topWeight: number | null
}

export interface ExerciseProgress {
  exerciseId: string
  name: string
  type: DayType
  unit: Unit
  weightMode?: WeightMode
  sessions: ExerciseSession[]
}

export interface WeeklyActivity {
  weekStart: string
  label: string
  strength: number
  cardio: number
  recovery: number
  total: number
}

export function bodyWeightEntries(
  bodyWeights: Record<string, number> | undefined,
): BodyWeightEntry[] {
  if (!bodyWeights) return []
  return Object.entries(bodyWeights)
    .filter(
      ([date, weight]) =>
        isValidISODate(date) &&
        typeof weight === 'number' &&
        Number.isFinite(weight) &&
        weight > 0,
    )
    .map(([date, weight]) => ({ date, weight }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

function sessionFromResult(date: string, result: WorkoutLog['sections'][number]['results'][number]): ExerciseSession | null {
  let sets = 0
  let total = 0
  let topWeight: number | null = null

  result.values.forEach((value, index) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return
    sets += 1
    total += value
    const weight = result.weights?.[index]
    if (typeof weight === 'number' && Number.isFinite(weight) && weight > 0) {
      topWeight = topWeight === null ? weight : Math.max(topWeight, weight)
    }
  })

  if (sets === 0) return null
  return { date, sets, total, topWeight }
}

export function exerciseProgress(
  logs: Record<string, WorkoutLog> | undefined,
): ExerciseProgress[] {
  if (!logs) return []
  const byExercise = new Map<string, ExerciseProgress>()

  for (const date of Object.keys(logs).sort()) {
    if (!isValidISODate(date)) continue
    const log = logs[date]
    for (const section of log.sections) {
      for (const result of section.results) {
        const definition = getExercise(result.exerciseId)
        const existing = byExercise.get(result.exerciseId)
        const entry: ExerciseProgress =
          existing ??
          {
            exerciseId: result.exerciseId,
            name: definition?.name ?? result.exerciseName,
            type: section.type,
            unit: definition?.unit ?? result.unit,
            ...(definition?.weightMode ? { weightMode: definition.weightMode } : {}),
            sessions: [],
          }
        if (!existing) byExercise.set(result.exerciseId, entry)

        const session = sessionFromResult(date, result)
        if (!session) continue

        const last = entry.sessions[entry.sessions.length - 1]
        if (last && last.date === date) {
          last.sets += session.sets
          last.total += session.total
          if (session.topWeight !== null) {
            last.topWeight =
              last.topWeight === null ? session.topWeight : Math.max(last.topWeight, session.topWeight)
          }
        } else {
          entry.sessions.push(session)
        }
      }
    }
  }

  return [...byExercise.values()].sort((a, b) => {
    const typeDiff = DAY_TYPES.indexOf(a.type) - DAY_TYPES.indexOf(b.type)
    return typeDiff !== 0 ? typeDiff : a.name.localeCompare(b.name)
  })
}

export function weeklyActivity(
  logs: Record<string, WorkoutLog> | undefined,
  referenceDate: Date = new Date(),
  weeks = 8,
): WeeklyActivity[] {
  const count = Math.max(1, weeks)
  const currentWeekStart = startOfWeek(referenceDate)
  const entries: WeeklyActivity[] = []

  for (let offset = count - 1; offset >= 0; offset -= 1) {
    const weekDate = addDays(currentWeekStart, -offset * 7)
    entries.push({
      weekStart: toISO(weekDate),
      label: formatMonthDay(weekDate),
      strength: 0,
      cardio: 0,
      recovery: 0,
      total: 0,
    })
  }

  const byWeek = new Map(entries.map((entry) => [entry.weekStart, entry]))
  if (logs) {
    for (const [date, log] of Object.entries(logs)) {
      const parsed = parseISODate(date)
      if (!parsed) continue
      const entry = byWeek.get(toISO(startOfWeek(parsed)))
      if (!entry) continue
      for (const section of log.sections) {
        entry[section.type] += 1
        entry.total += 1
      }
    }
  }

  return entries
}
