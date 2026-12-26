import { getExercise, getExerciseName } from '../data/exercises'
import type {
  AppState,
  BodyMeasurements,
  BodyProfile,
  DayPlan,
  DayType,
  ExerciseResult,
  LogSection,
  MeasurementKey,
  MeasurementUnit,
  PlanItem,
  Sex,
  Unit,
  WorkoutLog,
} from '../types'
import { MEASUREMENT_FIELDS } from './measurements'
import { MON_FIRST, isValidISODate } from './date'
import { isDayType } from './dayTypes'
import { sortLogSections, sortPlans } from './plans'
import {
  DEFAULT_REP_MAX,
  DEFAULT_REP_MIN,
  clampIncrement,
  clampRepTarget,
} from './progression'

const STORAGE_KEY = 'workout-tracker:v1'
const UPDATED_AT_KEY = 'workout-tracker:v1:updatedAt'

const MIN_SETS = 1
const MAX_SETS = 10
const UNITS: Unit[] = ['reps', 'mins', 'secs']

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function normalizeSets(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null
  return Math.min(MAX_SETS, Math.max(MIN_SETS, Math.round(value)))
}

function normalizeRepTarget(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  return clampRepTarget(value)
}

function normalizeIncrement(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  return clampIncrement(value)
}

function normalizePlanItem(raw: unknown): PlanItem | null {
  if (!isRecord(raw)) return null
  const exerciseId = typeof raw.exerciseId === 'string' ? raw.exerciseId.trim() : ''
  const sets = normalizeSets(raw.sets)
  if (!exerciseId || sets === null) return null
  const item: PlanItem = { exerciseId, sets }

  let repMin = normalizeRepTarget(raw.repMin)
  let repMax = normalizeRepTarget(raw.repMax)
  if (repMin !== undefined && repMax === undefined && repMin > DEFAULT_REP_MAX) {
    repMax = repMin
  } else if (repMax !== undefined && repMin === undefined && repMax < DEFAULT_REP_MIN) {
    repMin = repMax
  }
  if (repMin !== undefined && repMax !== undefined && repMax < repMin) {
    repMax = repMin
  }
  if (repMin !== undefined) item.repMin = repMin
  if (repMax !== undefined) item.repMax = repMax
  const increment = normalizeIncrement(raw.increment)
  if (increment !== undefined) item.increment = increment
  return item
}

function normalizePlanItems(raw: unknown): PlanItem[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const items: PlanItem[] = []
  for (const entry of raw) {
    const item = normalizePlanItem(entry)
    if (!item || seen.has(item.exerciseId)) continue
    seen.add(item.exerciseId)
    items.push(item)
  }
  return items
}

function normalizePlanSections(raw: unknown): DayPlan[] {
  const rawSections = Array.isArray(raw) ? raw : isRecord(raw) ? [raw] : []
  const byType = new Map<DayType, DayPlan>()
  for (const entry of rawSections) {
    if (!isRecord(entry) || !isDayType(entry.type)) continue
    if (byType.has(entry.type)) continue
    byType.set(entry.type, { type: entry.type, items: normalizePlanItems(entry.items) })
  }
  return sortPlans([...byType.values()])
}

function normalizePlans(raw: unknown): Record<number, DayPlan[]> {
  if (!isRecord(raw)) return {}
  const plans: Record<number, DayPlan[]> = {}
  for (const [key, value] of Object.entries(raw)) {
    const day = Number(key)
    if (!Number.isInteger(day) || day < 0 || day > 6) continue
    const sections = normalizePlanSections(value)
    if (sections.length === 0) continue
    plans[day] = sections
  }
  return plans
}

function normalizeDatePlans(raw: unknown): Record<string, DayPlan[]> {
  if (!isRecord(raw)) return {}
  const datePlans: Record<string, DayPlan[]> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!isValidISODate(key)) continue
    const sections = normalizePlanSections(value)
    if (sections.length === 0) continue
    datePlans[key] = sections
  }
  return datePlans
}

function normalizeUnit(value: unknown, fallback: Unit): Unit {
  return UNITS.includes(value as Unit) ? (value as Unit) : fallback
}

function normalizeResult(raw: unknown): ExerciseResult | null {
  if (!isRecord(raw)) return null
  const exerciseId = typeof raw.exerciseId === 'string' ? raw.exerciseId.trim() : ''
  if (!exerciseId) return null
  const rawValues = Array.isArray(raw.values) ? raw.values : []
  if (rawValues.length === 0) return null

  const definition = getExercise(exerciseId)
  const exerciseName =
    typeof raw.exerciseName === 'string' && raw.exerciseName.trim()
      ? raw.exerciseName
      : (definition?.name ?? getExerciseName(exerciseId))
  const unit = normalizeUnit(raw.unit, definition?.unit ?? 'reps')
  const values = rawValues.map((value) =>
    typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null,
  )
  let weights: (number | null)[] | undefined
  if (definition?.weightMode && Array.isArray(raw.weights)) {
    const rawWeights = raw.weights
    const normalizedWeights = values.map((value, index) => {
      const weight = rawWeights[index]
      return value !== null && typeof weight === 'number' && Number.isFinite(weight) && weight > 0
        ? Math.round(weight * 100) / 100
        : null
    })
    if (normalizedWeights.some((weight) => weight !== null)) {
      weights = normalizedWeights
    }
  }
  const result: ExerciseResult = { exerciseId, exerciseName, unit, values }
  if (weights) result.weights = weights
  return result
}

function normalizeResults(raw: unknown): ExerciseResult[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const results: ExerciseResult[] = []
  for (const entry of raw) {
    const result = normalizeResult(entry)
    if (!result || seen.has(result.exerciseId)) continue
    seen.add(result.exerciseId)
    results.push(result)
  }
  return results
}

function normalizeLogSection(raw: unknown, fallbackDate: string): LogSection | null {
  if (!isRecord(raw) || !isDayType(raw.type)) return null
  const results = normalizeResults(raw.results)
  if (results.length === 0) return null
  const savedAt =
    typeof raw.savedAt === 'string' && raw.savedAt ? raw.savedAt : `${fallbackDate}T00:00:00.000Z`
  return { type: raw.type, results, savedAt }
}

function normalizeLog(key: string, raw: unknown): WorkoutLog | null {
  if (!isRecord(raw)) return null

  let rawSections: unknown[]
  if (Array.isArray(raw.sections)) {
    rawSections = raw.sections
  } else if (isDayType(raw.dayType) && Array.isArray(raw.results)) {
    rawSections = [
      { type: raw.dayType, results: raw.results, savedAt: raw.savedAt },
    ]
  } else {
    return null
  }

  const byType = new Map<DayType, LogSection>()
  for (const entry of rawSections) {
    const section = normalizeLogSection(entry, key)
    if (!section || byType.has(section.type)) continue
    byType.set(section.type, section)
  }
  const sections = sortLogSections([...byType.values()])
  if (sections.length === 0) return null
  return { date: key, sections }
}

function normalizeLogs(raw: unknown): Record<string, WorkoutLog> {
  if (!isRecord(raw)) return {}
  const logs: Record<string, WorkoutLog> = {}
  for (const [key, value] of Object.entries(raw)) {
    if (!key) continue
    const log = normalizeLog(key, value)
    if (log) logs[key] = log
  }
  return logs
}

function normalizeBodyWeights(raw: unknown): Record<string, number> {
  if (!isRecord(raw)) return {}
  const bodyWeights: Record<string, number> = {}
  for (const [date, value] of Object.entries(raw)) {
    if (!isValidISODate(date)) continue
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) continue
    bodyWeights[date] = Math.round(value * 100) / 100
  }
  return bodyWeights
}

function normalizeBodyMeasurements(raw: unknown): Record<string, BodyMeasurements> {
  if (!isRecord(raw)) return {}
  const out: Record<string, BodyMeasurements> = {}
  for (const [date, value] of Object.entries(raw)) {
    if (!isValidISODate(date) || !isRecord(value)) continue
    const entry: BodyMeasurements = {}
    for (const field of MEASUREMENT_FIELDS) {
      const rawValue = value[field.key as MeasurementKey]
      if (typeof rawValue !== 'number' || !Number.isFinite(rawValue)) continue
      const cm = Math.round(rawValue * 10) / 10
      if (cm >= field.minCm && cm <= field.maxCm) entry[field.key] = cm
    }
    if (Object.keys(entry).length > 0) out[date] = entry
  }
  return out
}

function normalizeBodyFatMethod(raw: unknown): 'navy' | 'bmi' | undefined {
  return raw === 'navy' || raw === 'bmi' ? raw : undefined
}

function normalizeMeasurementUnit(raw: unknown): MeasurementUnit {
  return raw === 'in' || raw === 'cm' ? raw : 'cm'
}

function normalizeProfile(raw: unknown): BodyProfile | undefined {
  if (!isRecord(raw)) return undefined
  const profile: BodyProfile = {}
  if (raw.sex === 'male' || raw.sex === 'female') profile.sex = raw.sex as Sex
  if (
    typeof raw.age === 'number' &&
    Number.isFinite(raw.age) &&
    Number.isInteger(raw.age) &&
    raw.age >= 13 &&
    raw.age <= 100
  ) {
    profile.age = raw.age
  }
  if (typeof raw.heightCm === 'number' && Number.isFinite(raw.heightCm) && raw.heightCm >= 100 && raw.heightCm <= 250) {
    profile.heightCm = Math.round(raw.heightCm * 10) / 10
  }
  if (typeof raw.hipCm === 'number' && Number.isFinite(raw.hipCm) && raw.hipCm >= 50 && raw.hipCm <= 200) {
    profile.hipCm = Math.round(raw.hipCm * 10) / 10
  }
  if (raw.promptDismissed === true) profile.promptDismissed = true
  return Object.keys(profile).length > 0 ? profile : undefined
}

export function normalizeState(raw: unknown): AppState | null {
  if (!isRecord(raw) || !Array.isArray(raw.workoutDays)) return null

  const selected = new Set(
    raw.workoutDays.filter(
      (day): day is number => typeof day === 'number' && Number.isInteger(day) && day >= 0 && day <= 6,
    ),
  )
  const workoutDays = MON_FIRST.filter((day) => selected.has(day))

  return {
    workoutDays,
    plans: normalizePlans(raw.plans),
    datePlans: normalizeDatePlans(raw.datePlans),
    logs: normalizeLogs(raw.logs),
    bodyWeights: normalizeBodyWeights(raw.bodyWeights),
    bodyMeasurements: normalizeBodyMeasurements(raw.bodyMeasurements),
    measurementUnit: normalizeMeasurementUnit(raw.measurementUnit),
    bodyFatMethod: normalizeBodyFatMethod(raw.bodyFatMethod),
    profile: normalizeProfile(raw.profile),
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
