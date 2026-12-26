import { getExercise } from '../data/exercises'
import type { DayType, Unit, WeightMode, WorkoutLog } from '../types'
import {
  MON_FIRST,
  WEEKDAY_SHORT,
  addDays,
  formatMonthDay,
  formatMonthShort,
  formatMonthYear,
  isValidISODate,
  parseISODate,
  startOfWeek,
  toISO,
} from './date'
import { DAY_TYPES } from './dayTypes'
import { historyRangeBounds, type HistoryRange } from './range'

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

export interface ActivityBucket {
  key: string
  label: string
  fullLabel: string
  strength: number
  cardio: number
  recovery: number
  total: number
}

export interface WeekdayActivity {
  weekday: number
  label: string
  count: number
}

export interface WorkoutRangeSummary {
  sessions: number
  activeDays: number
  sets: number
  currentStreak: number
  avgPerWeek: number | null
  byType: Record<DayType, number>
  byWeekday: WeekdayActivity[]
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

/**
 * Logged sessions grouped by the selected history unit: daily for a day range,
 * weekly for weeks, monthly for months, yearly for years.
 */
export function activityHistory(
  logs: Record<string, WorkoutLog> | undefined,
  referenceDate: Date = new Date(),
  range: HistoryRange = { unit: 'weeks', amount: 12 },
): ActivityBucket[] {
  const base = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
  const amount = Math.max(1, Math.round(range.amount))
  const entries: ActivityBucket[] = []

  if (range.unit === 'days') {
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const date = addDays(base, -offset)
      entries.push({
        key: toISO(date),
        label: `${date.getMonth() + 1}/${date.getDate()}`,
        fullLabel: `${WEEKDAY_SHORT[date.getDay()]}, ${formatMonthDay(date)}`,
        strength: 0,
        cardio: 0,
        recovery: 0,
        total: 0,
      })
    }
  } else if (range.unit === 'weeks') {
    const currentWeekStart = startOfWeek(base)
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const weekDate = addDays(currentWeekStart, -offset * 7)
      entries.push({
        key: toISO(weekDate),
        label: `${weekDate.getMonth() + 1}/${weekDate.getDate()}`,
        fullLabel: `Week of ${formatMonthDay(weekDate)}`,
        strength: 0,
        cardio: 0,
        recovery: 0,
        total: 0,
      })
    }
  } else if (range.unit === 'months') {
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const monthDate = new Date(base.getFullYear(), base.getMonth() - offset, 1)
      entries.push({
        key: toISO(monthDate).slice(0, 7),
        label: formatMonthShort(monthDate),
        fullLabel: formatMonthYear(monthDate),
        strength: 0,
        cardio: 0,
        recovery: 0,
        total: 0,
      })
    }
  } else {
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const year = base.getFullYear() - offset
      entries.push({
        key: String(year),
        label: String(year),
        fullLabel: String(year),
        strength: 0,
        cardio: 0,
        recovery: 0,
        total: 0,
      })
    }
  }

  const byKey = new Map(entries.map((entry) => [entry.key, entry]))
  if (logs) {
    for (const [date, log] of Object.entries(logs)) {
      const parsed = parseISODate(date)
      if (!parsed) continue
      const iso = toISO(parsed)
      const key =
        range.unit === 'days'
          ? iso
          : range.unit === 'weeks'
            ? toISO(startOfWeek(parsed))
            : range.unit === 'months'
              ? iso.slice(0, 7)
              : String(parsed.getFullYear())
      const entry = byKey.get(key)
      if (!entry) continue
      for (const section of log.sections) {
        entry[section.type] += 1
        entry.total += 1
      }
    }
  }

  return entries
}

/** Range-scoped training totals and breakdowns used by the progress overview charts. */
export function workoutRangeSummary(
  logs: Record<string, WorkoutLog> | undefined,
  referenceDate: Date = new Date(),
  range: HistoryRange = { unit: 'months', amount: 6 },
): WorkoutRangeSummary {
  const bounds = historyRangeBounds(range, referenceDate)
  const byType: Record<DayType, number> = { strength: 0, cardio: 0, recovery: 0 }
  const activeDates = new Set<string>()
  const allDatesWithLogs = new Set<string>()
  let sessions = 0
  let sets = 0

  if (logs) {
    for (const [date, log] of Object.entries(logs)) {
      const parsed = parseISODate(date)
      if (!parsed || log.sections.length === 0) continue
      const iso = toISO(parsed)
      allDatesWithLogs.add(iso)
      if (iso < bounds.startIso || iso > bounds.endIso) continue
      activeDates.add(iso)
      for (const section of log.sections) {
        sessions += 1
        byType[section.type] += 1
        for (const result of section.results) {
          for (const value of result.values) {
            if (typeof value === 'number' && Number.isFinite(value) && value > 0) sets += 1
          }
        }
      }
    }
  }

  const weekdayCounts: Record<number, number> = {}
  for (const iso of activeDates) {
    const parsed = parseISODate(iso)
    if (!parsed) continue
    const weekday = parsed.getDay()
    weekdayCounts[weekday] = (weekdayCounts[weekday] ?? 0) + 1
  }
  const byWeekday: WeekdayActivity[] = MON_FIRST.map((weekday) => ({
    weekday,
    label: WEEKDAY_SHORT[weekday],
    count: weekdayCounts[weekday] ?? 0,
  }))

  const base = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
  let cursor = base
  if (!allDatesWithLogs.has(toISO(cursor))) cursor = addDays(cursor, -1)
  let currentStreak = 0
  while (allDatesWithLogs.has(toISO(cursor))) {
    currentStreak += 1
    cursor = addDays(cursor, -1)
  }

  return {
    sessions,
    activeDays: activeDates.size,
    sets,
    currentStreak,
    avgPerWeek:
      bounds.days >= 7 ? Math.round((sessions / (bounds.days / 7)) * 10) / 10 : null,
    byType,
    byWeekday,
  }
}
