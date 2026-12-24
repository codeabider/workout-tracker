import { getExercise } from '../data/exercises'
import type {
  DayType,
  ExerciseDef,
  ExerciseResult,
  PlanItem,
  Unit,
  WeightMode,
  WorkoutLog,
} from '../types'

export const DEFAULT_REP_MIN = 8
export const DEFAULT_REP_MAX = 12
export const DEFAULT_PER_HAND_INCREMENT = 2
export const DEFAULT_TOTAL_INCREMENT = 2.5

const MIN_REP_TARGET = 1
const MAX_REP_TARGET = 30
const MIN_INCREMENT = 0.5
const MAX_INCREMENT = 20

export interface ExerciseTarget {
  repMin: number
  repMax: number
  increment: number | null
}

export interface PreviousSession {
  date: string
  result: ExerciseResult
}

export interface ProgressionAdvice {
  repMin: number
  repMax: number
  increment: number | null
  weighted: boolean
  lastWeight: number | null
  nextStepWeight: number | null
  suggestedWeight: number | null
  ready: boolean
}

export interface NewPr {
  exerciseId: string
  exerciseName: string
  kind: 'weight' | 'reps'
  value: number
  unit: Unit
  weightMode?: WeightMode
}

export interface ExerciseRecord {
  exerciseId: string
  exerciseName: string
  type: DayType
  unit: Unit
  weightMode?: WeightMode
  kind: 'weight' | 'reps'
  value: number
  reps: number | null
  date: string
  prDates: string[]
}

interface WorkingSet {
  reps: number
  weight: number | null
}

function roundToHundredth(value: number): number {
  return Math.round(value * 100) / 100
}

export function defaultIncrement(mode: WeightMode): number {
  return mode === 'per-hand' ? DEFAULT_PER_HAND_INCREMENT : DEFAULT_TOTAL_INCREMENT
}

export function clampRepTarget(value: number): number {
  return Math.min(MAX_REP_TARGET, Math.max(MIN_REP_TARGET, Math.round(value)))
}

export function clampIncrement(value: number): number {
  return roundToHundredth(Math.min(MAX_INCREMENT, Math.max(MIN_INCREMENT, value)))
}

/** Resolve the rep target and weight step for a planned exercise, or null for non-rep exercises. */
export function resolveExerciseTarget(item: PlanItem): ExerciseTarget | null {
  const definition: ExerciseDef | undefined = getExercise(item.exerciseId)
  if (!definition || definition.unit !== 'reps') return null
  const repMin = clampRepTarget(item.repMin ?? DEFAULT_REP_MIN)
  const repMax = Math.max(repMin, clampRepTarget(item.repMax ?? DEFAULT_REP_MAX))
  return {
    repMin,
    repMax,
    increment: definition.weightMode
      ? clampIncrement(item.increment ?? defaultIncrement(definition.weightMode))
      : null,
  }
}

/** Latest logged result for an exercise strictly before the day being viewed. */
export function findPreviousSession(
  logs: Record<string, WorkoutLog> | undefined,
  exerciseId: string,
  beforeIso: string,
): PreviousSession | null {
  if (!logs) return null
  const dates = Object.keys(logs)
    .filter((date) => date < beforeIso)
    .sort()
    .reverse()
  for (const date of dates) {
    const log = logs[date]
    for (const section of log.sections) {
      const result = section.results.find((entry) => entry.exerciseId === exerciseId)
      if (result) return { date, result }
    }
  }
  return null
}

export function workingSets(result: ExerciseResult): WorkingSet[] {
  const sets: WorkingSet[] = []
  result.values.forEach((value, index) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return
    const rawWeight = result.weights?.[index]
    const weight =
      typeof rawWeight === 'number' && Number.isFinite(rawWeight) && rawWeight > 0
        ? rawWeight
        : null
    sets.push({ reps: value, weight })
  })
  return sets
}

/** Double-progression advice based on the previous session: bump weight after hitting repMax on every set. */
export function progressionAdvice(
  item: PlanItem,
  previous: PreviousSession,
): ProgressionAdvice | null {
  const definition = getExercise(item.exerciseId)
  const target = resolveExerciseTarget(item)
  if (!definition || !target) return null

  const weighted = Boolean(definition.weightMode)
  const sets = workingSets(previous.result)
  const weights = sets
    .map((set) => set.weight)
    .filter((weight): weight is number => weight !== null)
  const lastWeight = weighted && weights.length > 0 ? Math.max(...weights) : null
  const increment = weighted ? target.increment : null
  const nextStepWeight =
    lastWeight !== null && increment !== null ? roundToHundredth(lastWeight + increment) : null
  const ready =
    weighted &&
    sets.length > 0 &&
    sets.every((set) => set.weight !== null && set.reps >= target.repMax) &&
    nextStepWeight !== null
  const suggestedWeight = ready ? nextStepWeight : null

  return {
    repMin: target.repMin,
    repMax: target.repMax,
    increment,
    weighted,
    lastWeight,
    nextStepWeight,
    suggestedWeight,
    ready,
  }
}

function bestTopWeight(result: ExerciseResult): number | null {
  let best: number | null = null
  result.values.forEach((value, index) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return
    const weight = result.weights?.[index]
    if (typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0) return
    best = best === null ? weight : Math.max(best, weight)
  })
  return best
}

function bestSetReps(result: ExerciseResult): number | null {
  let best: number | null = null
  for (const value of result.values) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) continue
    best = best === null ? value : Math.max(best, value)
  }
  return best
}

function baselineBest(
  logs: Record<string, WorkoutLog> | undefined,
  exerciseId: string,
  read: (result: ExerciseResult) => number | null,
): number | null {
  let baseline: number | null = null
  for (const log of Object.values(logs ?? {})) {
    for (const section of log.sections) {
      for (const result of section.results) {
        if (result.exerciseId !== exerciseId) continue
        const best = read(result)
        if (best !== null) baseline = baseline === null ? best : Math.max(baseline, best)
      }
    }
  }
  return baseline
}

/** Personal records beaten by a section that is about to be saved, compared with all existing logs. */
export function detectNewPrs(
  logs: Record<string, WorkoutLog> | undefined,
  section: { results: ExerciseResult[] },
): NewPr[] {
  const achievements: NewPr[] = []
  for (const result of section.results) {
    const definition = getExercise(result.exerciseId)
    const name = definition?.name ?? result.exerciseName
    const unit = definition?.unit ?? result.unit
    const weightMode = definition?.weightMode

    if (weightMode) {
      const candidate = bestTopWeight(result)
      if (candidate === null) continue
      const baseline = baselineBest(logs, result.exerciseId, bestTopWeight)
      if (baseline !== null && candidate > baseline) {
        achievements.push({
          exerciseId: result.exerciseId,
          exerciseName: name,
          kind: 'weight',
          value: candidate,
          unit,
          weightMode,
        })
      }
    } else if (unit === 'reps') {
      const candidate = bestSetReps(result)
      if (candidate === null) continue
      const baseline = baselineBest(logs, result.exerciseId, bestSetReps)
      if (baseline !== null && candidate > baseline) {
        achievements.push({
          exerciseId: result.exerciseId,
          exerciseName: name,
          kind: 'reps',
          value: candidate,
          unit,
        })
      }
    }
  }
  return achievements
}

/** All-time records and PR dates per exercise, derived chronologically from logs. */
export function personalRecords(logs: Record<string, WorkoutLog> | undefined): ExerciseRecord[] {
  if (!logs) return []

  interface Bucket {
    exerciseId: string
    exerciseName: string
    type: DayType
    unit: Unit
    weightMode?: WeightMode
    byDate: Map<string, WorkingSet[]>
  }

  const buckets = new Map<string, Bucket>()
  for (const date of Object.keys(logs).sort()) {
    const log = logs[date]
    for (const section of log.sections) {
      for (const result of section.results) {
        const sets = workingSets(result)
        if (sets.length === 0) continue
        const definition = getExercise(result.exerciseId)
        let bucket = buckets.get(result.exerciseId)
        if (!bucket) {
          bucket = {
            exerciseId: result.exerciseId,
            exerciseName: definition?.name ?? result.exerciseName,
            type: section.type,
            unit: definition?.unit ?? result.unit,
            ...(definition?.weightMode ? { weightMode: definition.weightMode } : {}),
            byDate: new Map(),
          }
          buckets.set(result.exerciseId, bucket)
        }
        const existing = bucket.byDate.get(date)
        if (existing) existing.push(...sets)
        else bucket.byDate.set(date, [...sets])
      }
    }
  }

  const records: ExerciseRecord[] = []
  for (const bucket of buckets.values()) {
    const dates = [...bucket.byDate.keys()].sort()

    if (bucket.weightMode) {
      let bestWeight: number | null = null
      let bestReps: number | null = null
      let prDate: string | null = null
      const prDates: string[] = []
      for (const date of dates) {
        const sets = bucket.byDate.get(date) ?? []
        let dayWeight: number | null = null
        let dayReps: number | null = null
        for (const set of sets) {
          if (set.weight === null) continue
          if (dayWeight === null || set.weight > dayWeight) {
            dayWeight = set.weight
            dayReps = set.reps
          } else if (set.weight === dayWeight) {
            dayReps = dayReps === null ? set.reps : Math.max(dayReps, set.reps)
          }
        }
        if (dayWeight === null) continue
        if (bestWeight === null || dayWeight > bestWeight) {
          bestWeight = dayWeight
          bestReps = dayReps
          prDate = date
          prDates.push(date)
        } else if (dayWeight === bestWeight && dayReps !== null && (bestReps === null || dayReps > bestReps)) {
          bestReps = dayReps
          prDate = date
          prDates.push(date)
        }
      }
      if (bestWeight === null) continue
      records.push({
        exerciseId: bucket.exerciseId,
        exerciseName: bucket.exerciseName,
        type: bucket.type,
        unit: bucket.unit,
        weightMode: bucket.weightMode,
        kind: 'weight',
        value: bestWeight,
        reps: bestReps,
        date: prDate ?? dates[dates.length - 1],
        prDates,
      })
    } else if (bucket.unit === 'reps') {
      let best: number | null = null
      let prDate: string | null = null
      const prDates: string[] = []
      for (const date of dates) {
        const sets = bucket.byDate.get(date) ?? []
        let dayBest: number | null = null
        for (const set of sets) {
          dayBest = dayBest === null ? set.reps : Math.max(dayBest, set.reps)
        }
        if (dayBest === null) continue
        if (best === null || dayBest > best) {
          best = dayBest
          prDate = date
          prDates.push(date)
        }
      }
      if (best === null) continue
      records.push({
        exerciseId: bucket.exerciseId,
        exerciseName: bucket.exerciseName,
        type: bucket.type,
        unit: bucket.unit,
        kind: 'reps',
        value: best,
        reps: best,
        date: prDate ?? dates[dates.length - 1],
        prDates,
      })
    }
  }

  return records.sort((a, b) => {
    const dateDiff = b.date.localeCompare(a.date)
    return dateDiff !== 0 ? dateDiff : a.exerciseName.localeCompare(b.exerciseName)
  })
}
