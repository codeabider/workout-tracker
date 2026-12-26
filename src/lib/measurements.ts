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

/** Sex + height set (hip only matters for women, when estimating body fat). */
export function profileNeedsSetup(profile: BodyProfile | undefined): boolean {
  return !profile?.sex || profile.heightCm === undefined
}

// --- Body fat (US Navy circumference method) ---------------------------------
// Men:   495 / (1.0324 - 0.19077*log10(waist - neck) + 0.15456*log10(height)) - 450
// Women: 495 / (1.29579 - 0.35004*log10(waist + hip - neck) + 0.22100*log10(height)) - 450
// All inputs in cm. Waist is used as the Navy "abdomen" (at the navel).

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
  measurements: BodyMeasurements
}

export function bodyFatEntries(
  measurements: Record<string, BodyMeasurements> | undefined,
  profile: BodyProfile | undefined,
): BodyFatEntry[] {
  if (!profile?.sex || !profile.heightCm) return []
  const entries: BodyFatEntry[] = []
  for (const entry of measurementEntries(measurements)) {
    const pct = bodyFatEstimate(entry.measurements, profile)
    if (pct !== null) entries.push({ date: entry.date, pct, measurements: entry.measurements })
  }
  return entries
}
