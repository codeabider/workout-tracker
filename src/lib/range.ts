import { addDays, startOfWeek, toISO, isValidISODate } from './date'

export type RangeUnit = 'days' | 'weeks' | 'months' | 'years'

export interface HistoryRange {
  unit: RangeUnit
  amount: number
}

export const RANGE_UNITS: RangeUnit[] = ['days', 'weeks', 'months', 'years']

export const RANGE_UNIT_LABEL: Record<RangeUnit, { singular: string; plural: string; short: string }> = {
  days: { singular: 'day', plural: 'days', short: 'D' },
  weeks: { singular: 'week', plural: 'weeks', short: 'W' },
  months: { singular: 'month', plural: 'months', short: 'M' },
  years: { singular: 'year', plural: 'years', short: 'Y' },
}

export const DEFAULT_RANGE_AMOUNT: Record<RangeUnit, number> = {
  days: 30,
  weeks: 12,
  months: 6,
  years: 1,
}

export const DEFAULT_HISTORY_RANGE: HistoryRange = { unit: 'months', amount: 6 }

function dayStart(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function amountFor(range: HistoryRange): number {
  if (!Number.isFinite(range.amount)) return DEFAULT_RANGE_AMOUNT[range.unit]
  return Math.min(10000, Math.max(1, Math.round(range.amount)))
}

/** Inclusive start date of the selected history window (calendar-aligned for weeks/months/years). */
export function startOfHistoryRange(range: HistoryRange, reference: Date = new Date()): Date {
  const base = dayStart(reference)
  const amount = amountFor(range)
  if (range.unit === 'days') return addDays(base, -(amount - 1))
  if (range.unit === 'weeks') return addDays(startOfWeek(base), -7 * (amount - 1))
  if (range.unit === 'months') return new Date(base.getFullYear(), base.getMonth() - (amount - 1), 1)
  return new Date(base.getFullYear() - (amount - 1), 0, 1)
}

export interface HistoryRangeBounds {
  start: Date
  end: Date
  startIso: string
  endIso: string
  days: number
}

/** Inclusive ISO date bounds, plus the number of calendar days in the window. */
export function historyRangeBounds(
  range: HistoryRange,
  reference: Date = new Date(),
): HistoryRangeBounds {
  const end = dayStart(reference)
  const start = startOfHistoryRange(range, reference)
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1)
  return { start, end, startIso: toISO(start), endIso: toISO(end), days }
}

export function isDateInHistoryRange(
  iso: string,
  range: HistoryRange,
  reference: Date = new Date(),
): boolean {
  if (!isValidISODate(iso)) return false
  const { startIso, endIso } = historyRangeBounds(range, reference)
  return iso >= startIso && iso <= endIso
}

export function filterByHistoryRange<T extends { date: string }>(
  entries: T[],
  range: HistoryRange,
  reference: Date = new Date(),
): T[] {
  const { startIso, endIso } = historyRangeBounds(range, reference)
  return entries.filter((entry) => entry.date >= startIso && entry.date <= endIso)
}

export function formatHistoryRangeLabel(range: HistoryRange): string {
  const amount = amountFor(range)
  const unit = RANGE_UNIT_LABEL[range.unit]
  return `Last ${amount} ${amount === 1 ? unit.singular : unit.plural}`
}

export function formatHistoryRangeShort(range: HistoryRange): string {
  return `${amountFor(range)}${RANGE_UNIT_LABEL[range.unit].short}`
}

export function rangeUnitStepLabel(unit: RangeUnit): string {
  if (unit === 'days') return 'by day'
  if (unit === 'weeks') return 'by week'
  if (unit === 'months') return 'by month'
  return 'by year'
}

export function defaultRangeForUnit(unit: RangeUnit): HistoryRange {
  return { unit, amount: DEFAULT_RANGE_AMOUNT[unit] }
}
