import { isValidISODate } from './date'
import { formatMetric, parsePositiveDecimal } from './format'
import type { BodyMeasurements, BodyProfile, MeasurementKey, MeasurementUnit, Sex } from '../types'

export const CM_PER_INCH = 2.54

export interface MeasurementFieldDef {
  key: MeasurementKey
  label: string
  shortLabel: string
  group: 'torso' | 'biceps'
  /** Plausible range in cm, used to reject typos on commit. */
  minCm: number
  maxCm: number
}

export const MEASUREMENT_FIELDS: MeasurementFieldDef[] = [
  { key: 'chest', label: 'Chest', shortLabel: 'Chest', group: 'torso', minCm: 50, maxCm: 200 },
  { key: 'waist', label: 'Waist', shortLabel: 'Waist', group: 'torso', minCm: 40, maxCm: 200 },
  { key: 'neck', label: 'Neck', shortLabel: 'Neck', group: 'torso', minCm: 25, maxCm: 70 },
  { key: 'bicepLeft', label: 'Left bicep', shortLabel: 'L relaxed', group: 'biceps', minCm: 15, maxCm: 70 },
  { key: 'bicepLeftFlexed', label: 'Left bicep flexed', shortLabel: 'L flexed', group: 'biceps', minCm: 15, maxCm: 70 },
  { key: 'bicepRight', label: 'Right bicep', shortLabel: 'R relaxed', group: 'biceps', minCm: 15, maxCm: 70 },
  { key: 'bicepRightFlexed', label: 'Right bicep flexed', shortLabel: 'R flexed', group: 'biceps', minCm: 15, maxCm: 70 },
]

export function measurementField(key: MeasurementKey): MeasurementFieldDef {
  return MEASUREMENT_FIELDS.find((field) => field.key === key) ?? MEASUREMENT_FIELDS[0]
}

export function unitLabel(unit: MeasurementUnit): string {
  return unit === 'in' ? 'in' : 'cm'
}

/** cm -> display unit, rounded to 0.1. */
export function toDisplay(cm: number, unit: MeasurementUnit): number {
  return Math.round((unit === 'in' ? cm / CM_PER_INCH : cm) * 10) / 10
}

/** Display-unit value -> canonical cm, rounded to 0.1 cm. */
export function fromDisplay(value: number, unit: MeasurementUnit): number {
  return Math.round((unit === 'in' ? value * CM_PER_INCH : value) * 10) / 10
}

export function formatMeasurement(cm: number, unit: MeasurementUnit): string {
  return formatMetric(toDisplay(cm, unit))
}

export function formatMeasurementWithUnit(cm: number, unit: MeasurementUnit): string {
  return `${formatMeasurement(cm, unit)} ${unitLabel(unit)}`
}

/** Parse a typed display-unit string into canonical cm, or null if blank/out of range. */
export function parseMeasurementInput(
  raw: string,
  unit: MeasurementUnit,
  field: MeasurementFieldDef,
): number | null {
  const parsed = parsePositiveDecimal(raw)
  if (parsed === null) return null
  const cm = fromDisplay(parsed, unit)
  if (cm < field.minCm || cm > field.maxCm) return null
  return cm
}

export function isEmptyMeasurements(
  measurements: BodyMeasurements | undefined | null,
): boolean {
  return !measurements || MEASUREMENT_FIELDS.every((field) => measurements[field.key] === undefined)
}

export interface MeasurementEntry {
  date: string
  measurements: BodyMeasurements
}

export function measurementEntries(
  measurements: Record<string, BodyMeasurements> | undefined,
): MeasurementEntry[] {
  if (!measurements) return []
  return Object.entries(measurements)
    .filter(
      ([date, value]) =>
        isValidISODate(date) && value !== null && typeof value === 'object' && !Array.isArray(value) && !isEmptyMeasurements(value),
    )
    .map(([date, measurements]) => ({ date, measurements }))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Most recent entry strictly before `date` (ghost values / "last measured" hints). */
export function previousMeasurementEntry(
  measurements: Record<string, BodyMeasurements> | undefined,
  date: string,
): MeasurementEntry | null {
  const entries = measurementEntries(measurements).filter((entry) => entry.date < date)
  return entries[entries.length - 1] ?? null
}

/** Flexed minus relaxed for one arm, in display unit; null when either is missing. */
export function flexGain(
  measurements: BodyMeasurements,
  side: 'left' | 'right',
  unit: MeasurementUnit,
): number | null {
  const relaxed = side === 'left' ? measurements.bicepLeft : measurements.bicepRight
  const flexed = side === 'left' ? measurements.bicepLeftFlexed : measurements.bicepRightFlexed
  if (relaxed === undefined || flexed === undefined) return null
  return Math.round((toDisplay(flexed, unit) - toDisplay(relaxed, unit)) * 10) / 10
}

const MIN_AGE = 13
const MAX_AGE = 100

function validAge(age: unknown): age is number {
  return typeof age === 'number' && Number.isFinite(age) && age >= MIN_AGE && age <= MAX_AGE
}

/** Sex, age and height are the one-time demographic inputs used for body-fat estimates. */
export function profileNeedsSetup(profile: BodyProfile | undefined): boolean {
  return !profile?.sex || !validAge(profile.age) || profile.heightCm === undefined
}

/** Show the profile prompt only while required fields are missing and the user has not skipped it. */
export function profileNeedsPrompt(profile: BodyProfile | undefined): boolean {
  return profileNeedsSetup(profile) && !profile?.promptDismissed
}

/** Clamp/validate an age input; returns null outside the plausible range. */
export function parseAge(raw: string | number): number | null {
  const age = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(age) || !Number.isInteger(age)) return null
  return validAge(age) ? age : null
}

// --- Body fat ---------------------------------------------------------------
// US Navy circumference method (no age):
// Men:   495 / (1.0324 - 0.19077*log10(waist - neck) + 0.15456*log10(height)) - 450
// Women: 495 / (1.29579 - 0.35004*log10(waist + hip - neck) + 0.22100*log10(height)) - 450
// All inputs in cm. Waist is used as the Navy "abdomen" (at the navel).
// Age-adjusted BMI fallback (Deurenberg):
// BF% = 1.20 * BMI + 0.23 * age - 10.8 * sex - 5.4  (sex: male = 1, female = 0)

export type BodyFatMethod = 'navy' | 'bmi'

export interface BodyFatResult {
  pct: number
  method: BodyFatMethod
}

export function bodyFatEstimate(
  measurements: BodyMeasurements,
  profile: BodyProfile | undefined,
): number | null {
  if (!profile?.sex || !profile.heightCm) return null
  const { waist, neck } = measurements
  if (waist === undefined || neck === undefined) return null

  let pct: number
  if (profile.sex === 'male') {
    if (waist - neck <= 0) return null
    const density =
      1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(profile.heightCm)
    if (density <= 0) return null
    pct = 495 / density - 450
  } else {
    if (!profile.hipCm || waist + profile.hipCm - neck <= 0) return null
    const density =
      1.29579 - 0.35004 * Math.log10(waist + profile.hipCm - neck) + 0.221 * Math.log10(profile.heightCm)
    if (density <= 0) return null
    pct = 495 / density - 450
  }
  if (!Number.isFinite(pct) || pct < 2 || pct > 60) return null
  return Math.round(pct * 10) / 10
}

/** Age-, sex- and height-based BMI estimate; useful before circumference measurements exist. */
export function bmiBodyFatEstimate(
  weightKg: number | undefined,
  profile: BodyProfile | undefined,
): number | null {
  if (!profile?.sex || !validAge(profile.age) || !profile.heightCm) return null
  if (weightKg === undefined || !Number.isFinite(weightKg) || weightKg <= 0) return null
  const heightM = profile.heightCm / 100
  if (heightM <= 0) return null
  const bmi = weightKg / (heightM * heightM)
  const sexFactor = profile.sex === 'male' ? 1 : 0
  const pct = 1.2 * bmi + 0.23 * profile.age - 10.8 * sexFactor - 5.4
  if (!Number.isFinite(pct) || pct < 2 || pct > 60) return null
  return Math.round(pct * 10) / 10
}

/** Best available estimate for one day: Navy circumference first, then BMI-based fallback. */
export function estimateBodyFat(
  measurements: BodyMeasurements | undefined,
  weightKg: number | undefined,
  profile: BodyProfile | undefined,
): BodyFatResult | null {
  if (measurements) {
    const navy = bodyFatEstimate(measurements, profile)
    if (navy !== null) return { pct: navy, method: 'navy' }
  }
  const bmi = bmiBodyFatEstimate(weightKg, profile)
  if (bmi !== null) return { pct: bmi, method: 'bmi' }
  return null
}

export function bodyFatCategory(sex: Sex, pct: number): string {
  if (sex === 'male') {
    if (pct < 6) return 'Essential fat'
    if (pct <= 14) return 'Athletic'
    if (pct <= 20) return 'Fit'
    if (pct <= 25) return 'Average'
    return 'Above average'
  }
  if (pct < 14) return 'Essential fat'
  if (pct <= 20) return 'Athletic'
  if (pct <= 24) return 'Fit'
  if (pct <= 30) return 'Average'
  return 'Above average'
}

export interface BodyFatEntry {
  date: string
  pct: number
  method: BodyFatMethod
  measurements?: BodyMeasurements
}

/** Navy circumference estimates for every entry that has the needed measurements. */
export function bodyFatEntries(
  measurements: Record<string, BodyMeasurements> | undefined,
  profile: BodyProfile | undefined,
): BodyFatEntry[] {
  if (!profile?.sex || !profile.heightCm) return []
  const entries: BodyFatEntry[] = []
  for (const entry of measurementEntries(measurements)) {
    const pct = bodyFatEstimate(entry.measurements, profile)
    if (pct !== null) {
      entries.push({ date: entry.date, pct, method: 'navy', measurements: entry.measurements })
    }
  }
  return entries
}

/**
 * Consistent body-fat series across weigh-ins and measurement days: uses the
 * Navy circumference estimate for measured days whenever any Navy entry
 * exists, otherwise falls back to age-adjusted BMI for weigh-in days.
 */
export function bodyFatHistory(
  measurements: Record<string, BodyMeasurements> | undefined,
  weights: Record<string, number> | undefined,
  profile: BodyProfile | undefined,
): BodyFatEntry[] {
  if (!profile?.sex || !profile.heightCm) return []
  if (!validAge(profile.age)) return bodyFatEntries(measurements, profile)
  const measurementMap = new Map(measurementEntries(measurements).map((entry) => [entry.date, entry.measurements]))
  const weightMap = new Map(
    Object.entries(weights ?? {}).filter(
      ([date, weight]) => isValidISODate(date) && typeof weight === 'number' && Number.isFinite(weight) && weight > 0,
    ),
  )
  const dates = [...new Set([...measurementMap.keys(), ...weightMap.keys()])].sort()
  const entries: BodyFatEntry[] = []
  for (const date of dates) {
    const dayMeasurements = measurementMap.get(date)
    const result = estimateBodyFat(dayMeasurements, weightMap.get(date), profile)
    if (result) {
      entries.push({
        date,
        pct: result.pct,
        method: result.method,
        ...(dayMeasurements ? { measurements: dayMeasurements } : {}),
      })
    }
  }
  // Keep the series consistent: mixing Navy and BMI estimates in one trend
  // creates misleading jumps, so use Navy whenever any circumference estimate exists.
  return entries.some((entry) => entry.method === 'navy')
    ? entries.filter((entry) => entry.method === 'navy')
    : entries
}

// --- BMI & waist-to-height ------------------------------------------------
export interface BmiEntry {
  date: string
  bmi: number
}

/** BMI from each logged body weight using profile height; null when height is missing. */
export function bmiHistory(
  weights: Record<string, number> | undefined,
  profile: BodyProfile | undefined,
): BmiEntry[] {
  const heightM = profile?.heightCm ? profile.heightCm / 100 : 0
  if (!heightM || !weights) return []
  const entries: BmiEntry[] = []
  for (const [date, weight] of Object.entries(weights)) {
    if (!isValidISODate(date) || typeof weight !== 'number' || !Number.isFinite(weight) || weight <= 0) continue
    entries.push({ date, bmi: Math.round((weight / (heightM * heightM)) * 10) / 10 })
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date))
}

export function bmiCategory(bmi: number): string {
  if (bmi < 18.5) return 'Below range'
  if (bmi < 25) return 'Healthy range'
  if (bmi < 30) return 'Above range'
  return 'High range'
}

export interface WaistHeightEntry {
  date: string
  ratio: number
}

/** Waist-to-height ratio from waist measurements using profile height. */
export function waistToHeightHistory(
  measurements: Record<string, BodyMeasurements> | undefined,
  profile: BodyProfile | undefined,
): WaistHeightEntry[] {
  if (!profile?.heightCm) return []
  const entries: WaistHeightEntry[] = []
  for (const entry of measurementEntries(measurements)) {
    const waist = entry.measurements.waist
    if (waist === undefined) continue
    entries.push({ date: entry.date, ratio: Math.round((waist / profile.heightCm) * 100) / 100 })
  }
  return entries
}

export function waistToHeightCategory(ratio: number): string {
  if (ratio < 0.5) return 'Below 0.5'
  if (ratio < 0.6) return '0.5–0.59'
  return '0.6+'
}
