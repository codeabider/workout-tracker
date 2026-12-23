import type { ExerciseResult, Unit, WeightMode } from '../types'

export function formatValues(values: (number | null)[]): string {
  if (values.length === 0) return '—'
  if (values.every((value) => value === null)) return 'Skipped'
  return values.map((value) => (value === null ? '–' : String(value))).join(' · ')
}

export function formatMetric(value: number): string {
  return String(Math.round(value * 100) / 100)
}

export function formatResult(result: ExerciseResult): string {
  const weights = result.weights
  if (!weights || !weights.some((weight) => weight !== null && weight !== undefined)) {
    return formatValues(result.values)
  }
  return result.values
    .map((value, index) => {
      const base = value === null ? '–' : String(value)
      const weight = weights[index]
      return weight === null || weight === undefined
        ? base
        : `${base} @ ${formatMetric(weight)} kg`
    })
    .join(' · ')
}

export function unitLabel(unit: Unit): string {
  if (unit === 'reps') return 'reps'
  if (unit === 'secs') return 'secs'
  return 'mins'
}

export function formatSets(count: number): string {
  return `${count} set${count === 1 ? '' : 's'}`
}

export function unitTitle(unit: Unit): string {
  if (unit === 'reps') return 'Reps'
  if (unit === 'secs') return 'Seconds'
  return 'Minutes'
}

export function weightModeLabel(mode: WeightMode): string {
  return mode === 'per-hand' ? 'kg per hand' : 'kg total'
}

export function sanitizeDecimalInput(raw: string): string {
  const cleaned = raw.replace(',', '.').replace(/[^\d.]/g, '')
  const dotIndex = cleaned.indexOf('.')
  const wholeRaw = dotIndex === -1 ? cleaned : cleaned.slice(0, dotIndex)
  const fractionRaw =
    dotIndex === -1 ? null : cleaned.slice(dotIndex + 1).replace(/\./g, '')
  const whole = wholeRaw.replace(/^0+(?=\d)/, '').slice(0, 3)
  if (fractionRaw === null) return whole
  return `${whole}.${fractionRaw.slice(0, 2)}`
}

export function parsePositiveDecimal(raw: string): number | null {
  if (!raw.trim()) return null
  const parsed = Number(raw)
  if (!Number.isFinite(parsed) || parsed <= 0) return null
  return Math.round(parsed * 100) / 100
}
