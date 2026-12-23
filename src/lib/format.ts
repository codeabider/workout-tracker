import type { Unit } from '../types'

export function formatValues(values: (number | null)[]): string {
  if (values.length === 0) return '—'
  if (values.every((value) => value === null)) return 'Skipped'
  return values.map((value) => (value === null ? '–' : String(value))).join(' · ')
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
