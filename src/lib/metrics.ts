import { getExercise } from '../data/exercises'
import type {
  BodyMeasurements,
  DayPlan,
  DayType,
  ExerciseResult,
  WorkoutLog,
} from '../types'
import { addDays, parseISODate, startOfWeek, toISO } from './date'
import { DAY_TYPES } from './dayTypes'
import { isEmptyMeasurements } from './measurements'
import { mergeDayPlans } from './plans'
import { historyRangeBounds, type HistoryRange } from './range'

export type MuscleArea = 'back' | 'chest' | 'shoulders' | 'arms' | 'core' | 'legs' | 'full-body'

export const MUSCLE_AREAS: MuscleArea[] = [
  'chest',
  'back',
  'shoulders',
  'arms',
  'core',
  'legs',
  'full-body',
]

export const MUSCLE_AREA_LABEL: Record<MuscleArea, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  arms: 'Arms',
  core: 'Core',
  legs: 'Legs',
  'full-body': 'Full body',
}

/** Primary muscle area for every strength exercise in the catalog. */
export const EXERCISE_MUSCLE_AREA: Record<string, MuscleArea> = {
  'pull-ups': 'back',
  'dumbbell-floor-press': 'chest',
  'decline-push-ups': 'chest',
  'single-arm-dumbbell-row': 'back',
  'ez-bar-romanian-deadlift': 'legs',
  'dumbbell-lateral-raise': 'shoulders',
  'ab-rollout': 'core',
  'ez-bar-squat': 'legs',
  'ez-bar-row': 'back',
  'ez-bar-glute-bridge': 'legs',
  'resistance-band-hamstring-curl': 'legs',
  'dumbbell-standing-calf-raise': 'legs',
  'ez-bar-curl': 'arms',
  'ez-bar-overhead-triceps-extension': 'arms',
  'dumbbell-weighted-crunch': 'core',
  'side-plank': 'core',
  'ez-bar-kneeling-shoulder-press': 'shoulders',
  'dumbbell-fly': 'chest',
  'resistance-band-face-pull': 'shoulders',
  'dumbbell-hammer-curl': 'arms',
  'dumbbell-farmer-carry': 'full-body',
}

/** Single-arm / single-weight movements: the logged per-hand weight is the whole load. */
const UNILATERAL_EXERCISES = new Set(['single-arm-dumbbell-row', 'dumbbell-weighted-crunch'])

export function muscleAreaFor(exerciseId: string): MuscleArea | null {
  return EXERCISE_MUSCLE_AREA[exerciseId] ?? null
}

function isValidNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

/** A working set is a finite value strictly greater than zero. */
export function isWorkingSetValue(value: unknown): value is number {
  return isValidNumber(value) && value > 0
}

/**
 * How many hands/loads the logged weight represents. Dumbbell exercises are
 * logged per hand, so both hands count (×2) except single-weight movements.
 * EZ-bar weights are already totals.
 */
export function loadFactor(exerciseId: string, weightMode?: 'per-hand' | 'total'): number {
  if (weightMode !== 'per-hand') return 1
  return UNILATERAL_EXERCISES.has(exerciseId) ? 1 : 2
}

/**
 * Epley estimated one-rep max: weight × (1 + reps / 30). Only meaningful for
 * weighted rep sets in the 1–15 rep range; higher-rep sets are too unreliable.
 */
export function estimate1RM(weight: number, reps: number): number | null {
  if (!isValidNumber(weight) || weight <= 0) return null
  if (!isValidNumber(reps) || reps < 1 || reps > 15) return null
  return Math.round(weight * (1 + reps / 30) * 10) / 10
}

export interface ResultMetrics {
  /** Number of working sets (values > 0). */
  sets: number
  /** Sum of working-set values (reps, minutes or seconds by exercise unit). */
  total: number
  /** Volume load in kg: weight × load factor × reps for weighted rep sets. */
  volume: number
  /** Heaviest logged weight on a working set, as entered (per hand or total). */
  topWeight: number | null
  /** Best Epley estimated 1RM across working weighted rep sets. */
  best1RM: number | null
  /** Working reps (for rep exercises only). */
  reps: number
  /** Working time in minutes (mins as entered; seconds converted). */
  timedMinutes: number
}

const EMPTY_METRICS: ResultMetrics = {
  sets: 0,
  total: 0,
  volume: 0,
  topWeight: null,
  best1RM: null,
  reps: 0,
  timedMinutes: 0,
}

export function resultMetrics(result: ExerciseResult): ResultMetrics {
  const definition = getExercise(result.exerciseId)
  const unit = definition?.unit ?? result.unit
  const weightMode = definition?.weightMode
  const factor = loadFactor(result.exerciseId, weightMode)

  let sets = 0
  let total = 0
  let volume = 0
  let topWeight: number | null = null
  let best1RM: number | null = null
  let reps = 0
  let timedMinutes = 0

  result.values.forEach((value, index) => {
    if (!isWorkingSetValue(value)) return
    sets += 1
    total += value
    if (unit === 'reps') reps += value
    else if (unit === 'mins') timedMinutes += value
    else if (unit === 'secs') timedMinutes += value / 60

    if (!weightMode) return
    const rawWeight = result.weights?.[index]
    if (!isValidNumber(rawWeight) || rawWeight <= 0) return
    topWeight = topWeight === null ? rawWeight : Math.max(topWeight, rawWeight)
    if (unit !== 'reps') return
    volume += rawWeight * factor * value
    const estimate = estimate1RM(rawWeight, value)
    if (estimate !== null) {
      best1RM = best1RM === null ? estimate : Math.max(best1RM, estimate)
    }
  })

  if (sets === 0) return EMPTY_METRICS
  return { sets, total, volume, topWeight, best1RM, reps, timedMinutes }
}

export interface LogMetrics {
  sessions: number
  exercises: number
  sets: number
  volume: number
  topWeight: number | null
  best1RM: number | null
  reps: number
  timedMinutes: number
  byType: Record<DayType, number>
}

export function logMetrics(log: WorkoutLog | undefined): LogMetrics {
  const byType: Record<DayType, number> = { strength: 0, cardio: 0, recovery: 0 }
  const metrics: LogMetrics = {
    sessions: 0,
    exercises: 0,
    sets: 0,
    volume: 0,
    topWeight: null,
    best1RM: null,
    reps: 0,
    timedMinutes: 0,
    byType,
  }
  if (!log) return metrics
  for (const section of log.sections) {
    metrics.sessions += 1
    byType[section.type] += 1
    for (const result of section.results) {
      const resultStat = resultMetrics(result)
      if (resultStat.sets === 0) continue
      metrics.exercises += 1
      metrics.sets += resultStat.sets
      metrics.volume += resultStat.volume
      metrics.reps += resultStat.reps
      metrics.timedMinutes += resultStat.timedMinutes
      if (resultStat.topWeight !== null) {
        metrics.topWeight =
          metrics.topWeight === null
            ? resultStat.topWeight
            : Math.max(metrics.topWeight, resultStat.topWeight)
      }
      if (resultStat.best1RM !== null) {
        metrics.best1RM =
          metrics.best1RM === null ? resultStat.best1RM : Math.max(metrics.best1RM, resultStat.best1RM)
      }
    }
  }
  return metrics
}

export interface RangeMetrics {
  sessions: number
  activeDays: number
  sets: number
  volume: number
  reps: number
  timedMinutes: number
  best1RM: number | null
  byType: Record<DayType, number>
}

export function rangeMetrics(
  logs: Record<string, WorkoutLog> | undefined,
  range: HistoryRange,
  referenceDate: Date = new Date(),
): RangeMetrics {
  const bounds = historyRangeBounds(range, referenceDate)
  const byType: Record<DayType, number> = { strength: 0, cardio: 0, recovery: 0 }
  const active = new Set<string>()
  let sessions = 0
  let sets = 0
  let volume = 0
  let reps = 0
  let timedMinutes = 0
  let best1RM: number | null = null

  for (const [date, log] of Object.entries(logs ?? {})) {
    const parsed = parseISODate(date)
    if (!parsed) continue
    const iso = toISO(parsed)
    if (iso < bounds.startIso || iso > bounds.endIso) continue
    const metrics = logMetrics(log)
    if (metrics.sessions === 0) continue
    active.add(iso)
    sessions += metrics.sessions
    sets += metrics.sets
    volume += metrics.volume
    reps += metrics.reps
    timedMinutes += metrics.timedMinutes
    if (metrics.best1RM !== null) {
      best1RM = best1RM === null ? metrics.best1RM : Math.max(best1RM, metrics.best1RM)
    }
    for (const type of DAY_TYPES) byType[type] += metrics.byType[type]
  }

  return {
    sessions,
    activeDays: active.size,
    sets,
    volume,
    reps,
    timedMinutes,
    best1RM,
    byType,
  }
}

export interface VolumeBucket {
  key: string
  label: string
  fullLabel: string
  volume: number
  sets: number
}

function rangeBucketKey(iso: string, range: HistoryRange): string {
  const parsed = parseISODate(iso)
  if (!parsed) return iso
  if (range.unit === 'days') return iso
  if (range.unit === 'weeks') return toISO(startOfWeek(parsed))
  if (range.unit === 'months') return iso.slice(0, 7)
  return String(parsed.getFullYear())
}

/** Volume load and weighted set counts grouped by the range's calendar unit. */
export function volumeHistory(
  logs: Record<string, WorkoutLog> | undefined,
  range: HistoryRange,
  referenceDate: Date = new Date(),
): VolumeBucket[] {
  const bounds = historyRangeBounds(range, referenceDate)
  const base = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate())
  const amount = Math.max(1, Math.round(range.amount))
  const buckets: VolumeBucket[] = []

  if (range.unit === 'days') {
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const date = addDays(base, -offset)
      buckets.push({
        key: toISO(date),
        label: `${date.getMonth() + 1}/${date.getDate()}`,
        fullLabel: `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`,
        volume: 0,
        sets: 0,
      })
    }
  } else if (range.unit === 'weeks') {
    const weekStart = startOfWeek(base)
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const date = addDays(weekStart, -offset * 7)
      buckets.push({
        key: toISO(date),
        label: `${date.getMonth() + 1}/${date.getDate()}`,
        fullLabel: `Week of ${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`,
        volume: 0,
        sets: 0,
      })
    }
  } else if (range.unit === 'months') {
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const date = new Date(base.getFullYear(), base.getMonth() - offset, 1)
      buckets.push({
        key: toISO(date).slice(0, 7),
        label: `${date.getMonth() + 1}/${date.getFullYear() % 100}`.replace(/^0/, ''),
        fullLabel: `${date.toLocaleString('en-US', { month: 'long' })} ${date.getFullYear()}`,
        volume: 0,
        sets: 0,
      })
    }
  } else {
    for (let offset = amount - 1; offset >= 0; offset -= 1) {
      const year = base.getFullYear() - offset
      buckets.push({
        key: String(year),
        label: String(year),
        fullLabel: String(year),
        volume: 0,
        sets: 0,
      })
    }
  }

  const byKey = new Map(buckets.map((bucket) => [bucket.key, bucket]))
  for (const [date, log] of Object.entries(logs ?? {})) {
    const parsed = parseISODate(date)
    if (!parsed) continue
    const iso = toISO(parsed)
    if (iso < bounds.startIso || iso > bounds.endIso) continue
    const bucket = byKey.get(rangeBucketKey(iso, range))
    if (!bucket) continue
    for (const section of log.sections) {
      for (const result of section.results) {
        const metrics = resultMetrics(result)
        if (metrics.volume > 0) {
          bucket.volume += metrics.volume
          bucket.sets += metrics.sets
        }
      }
    }
  }

  return buckets
}

export interface AreaSetCount {
  area: MuscleArea
  label: string
  sets: number
}

/** Working strength sets in the range grouped by primary muscle area. */
export function strengthAreaSets(
  logs: Record<string, WorkoutLog> | undefined,
  range: HistoryRange,
  referenceDate: Date = new Date(),
): AreaSetCount[] {
  const bounds = historyRangeBounds(range, referenceDate)
  const counts: Record<MuscleArea, number> = {
    chest: 0,
    back: 0,
    shoulders: 0,
    arms: 0,
    core: 0,
    legs: 0,
    'full-body': 0,
  }
  for (const [date, log] of Object.entries(logs ?? {})) {
    const parsed = parseISODate(date)
    if (!parsed) continue
    const iso = toISO(parsed)
    if (iso < bounds.startIso || iso > bounds.endIso) continue
    for (const section of log.sections) {
      if (section.type !== 'strength') continue
      for (const result of section.results) {
        const area = muscleAreaFor(result.exerciseId)
        if (!area) continue
        counts[area] += resultMetrics(result).sets
      }
    }
  }
  return MUSCLE_AREAS.map((area) => ({
    area,
    label: MUSCLE_AREA_LABEL[area],
    sets: counts[area],
  }))
}

export interface PlanCompletion {
  planned: number
  completed: number
  extra: number
  pct: number | null
}

function eachDayIso(start: Date, end: Date): string[] {
  const days: string[] = []
  const endIso = toISO(end)
  let cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  while (toISO(cursor) <= endIso) {
    days.push(toISO(cursor))
    cursor = addDays(cursor, 1)
  }
  return days
}

/**
 * Planned sessions (recurring merged with date one-offs) that were logged in
 * the window. Logged sessions without a matching plan count as extra, not in
 * the planned denominator.
 */
export function planCompletion(
  options: {
    logs?: Record<string, WorkoutLog>
    plans?: Record<number, DayPlan[]>
    datePlans?: Record<string, DayPlan[]>
  },
  start: Date,
  end: Date,
): PlanCompletion {
  let planned = 0
  let completed = 0
  let extra = 0
  for (const iso of eachDayIso(start, end)) {
    const date = parseISODate(iso)
    if (!date) continue
    const dayPlans = mergeDayPlans(
      options.plans?.[date.getDay()] ?? [],
      options.datePlans?.[iso] ?? [],
    )
    const plannedTypes = new Set(dayPlans.map((plan) => plan.type))
    const loggedTypes = new Set((options.logs?.[iso]?.sections ?? []).map((section) => section.type))
    for (const type of plannedTypes) {
      planned += 1
      if (loggedTypes.has(type)) completed += 1
    }
    for (const type of loggedTypes) {
      if (!plannedTypes.has(type)) extra += 1
    }
  }
  return {
    planned,
    completed,
    extra,
    pct: planned > 0 ? Math.round((completed / planned) * 100) : null,
  }
}

export interface PeriodSummary extends PlanCompletion {
  sessions: number
  activeDays: number
  sets: number
  volume: number
  reps: number
  timedMinutes: number
  bodyCheckIns: number
}

/** Aggregated workout + body totals for an inclusive date window (day/week/month/year). */
export function periodSummary(
  data: {
    logs?: Record<string, WorkoutLog>
    plans?: Record<number, DayPlan[]>
    datePlans?: Record<string, DayPlan[]>
    bodyWeights?: Record<string, number>
    bodyMeasurements?: Record<string, BodyMeasurements>
  },
  start: Date,
  end: Date,
): PeriodSummary {
  const days = eachDayIso(start, end)
  let sessions = 0
  let activeDays = 0
  let sets = 0
  let volume = 0
  let reps = 0
  let timedMinutes = 0
  let bodyCheckIns = 0
  for (const iso of days) {
    const metrics = logMetrics(data.logs?.[iso])
    if (metrics.sessions > 0) activeDays += 1
    sessions += metrics.sessions
    sets += metrics.sets
    volume += metrics.volume
    reps += metrics.reps
    timedMinutes += metrics.timedMinutes
    const weight = data.bodyWeights?.[iso]
    const hasWeight = isValidNumber(weight) && weight > 0
    const hasMeasurements = !isEmptyMeasurements(data.bodyMeasurements?.[iso])
    if (hasWeight || hasMeasurements) bodyCheckIns += 1
  }
  const completion = planCompletion(
    { logs: data.logs, plans: data.plans, datePlans: data.datePlans },
    start,
    end,
  )
  return {
    sessions,
    activeDays,
    sets,
    volume,
    reps,
    timedMinutes,
    bodyCheckIns,
    ...completion,
  }
}

/** Calendar-month bounds for a given date. */
export function monthBounds(date: Date): { start: Date; end: Date } {
  const year = date.getFullYear()
  const month = date.getMonth()
  return {
    start: new Date(year, month, 1),
    end: new Date(year, month + 1, 0),
  }
}

/** Calendar-year bounds for a given date. */
export function yearBounds(date: Date): { start: Date; end: Date } {
  const year = date.getFullYear()
  return {
    start: new Date(year, 0, 1),
    end: new Date(year, 11, 31),
  }
}
