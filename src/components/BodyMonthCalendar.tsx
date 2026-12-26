import { Scale } from 'lucide-react'
import { WEEKDAY_SHORT, isToday, toISO } from '../lib/date'
import { formatMetric } from '../lib/format'
import {
  MEASUREMENT_FIELDS,
  estimateBodyFat,
  formatMeasurement,
  isEmptyMeasurements,
  unitLabel,
} from '../lib/measurements'
import type { BodyMeasurements, BodyProfile, MeasurementUnit } from '../types'

interface BodyMonthCalendarProps {
  anchorDate: Date
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  onOpenDay: (date: Date) => void
}

const WEEK_HEADERS = [1, 2, 3, 4, 5, 6, 0]

function keyMeasurement(measurements?: BodyMeasurements) {
  if (!measurements) return null
  for (const key of ['waist', 'chest', 'neck', 'bicepLeft', 'bicepRight'] as const) {
    const value = measurements[key]
    if (value !== undefined) return { key, value }
  }
  const first = MEASUREMENT_FIELDS.find((field) => measurements[field.key] !== undefined)
  return first ? { key: first.key, value: measurements[first.key] as number } : null
}

/** Body tracker, Month page: every day shows its weight / body-fat / measurement summary. */
export function BodyMonthCalendar({
  anchorDate,
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  onOpenDay,
}: BodyMonthCalendarProps) {
  const year = anchorDate.getFullYear()
  const month = anchorDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const leading = (firstDay.getDay() + 6) % 7
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7
  const unit = unitLabel(measurementUnit)

  return (
    <div className="rounded-[28px] border border-line/70 bg-surface p-2.5 shadow-card sm:p-5">
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {WEEK_HEADERS.map((day) => (
          <div
            key={day}
            className="pb-1.5 text-center text-[10px] font-bold uppercase tracking-[0.16em] text-ink-3 sm:pb-2 sm:text-[11px]"
          >
            {WEEKDAY_SHORT[day]}
          </div>
        ))}

        {Array.from({ length: totalCells }, (_, index) => {
          const dayNumber = index - leading + 1
          if (dayNumber < 1 || dayNumber > daysInMonth) {
            return <div key={`blank-${index}`} className="min-h-[72px] sm:min-h-[108px]" />
          }

          const date = new Date(year, month, dayNumber)
          const iso = toISO(date)
          const weight = bodyWeights[iso]
          const measurements = bodyMeasurements[iso]
          const hasMeasurements = !isEmptyMeasurements(measurements)
          const hasBody = weight !== undefined || hasMeasurements
          const today = isToday(date)
          const estimate = estimateBodyFat(measurements, weight, profile)
          const keyed = keyMeasurement(measurements)
          const status = hasBody
            ? [
                weight !== undefined ? `weight ${formatMetric(weight)} kg` : null,
                estimate ? `body fat ${formatMetric(estimate.pct)} percent` : null,
                hasMeasurements ? 'measurements logged' : null,
              ]
                .filter(Boolean)
                .join(', ')
            : 'no check-in'

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpenDay(date)}
              aria-label={`Open body check-in for ${date.toDateString()}${status ? `, ${status}` : ''}`}
              className={`flex min-h-[72px] flex-col rounded-2xl border p-1.5 text-left transition duration-200 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[108px] sm:p-2.5 ${
                hasBody
                  ? 'border-line/70 bg-surface'
                  : 'border-line/40 bg-surface-2/40'
              } ${
                today
                  ? 'border-transparent ring-2 ring-[#ff6a1f]/80 dark:ring-[#ff8164]/70'
                  : ''
              }`}
            >
              <div className="flex w-full items-start justify-between gap-1">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold tabular-nums sm:h-7 sm:w-7 sm:text-[13px] ${
                    today
                      ? 'brand-gradient text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]'
                      : hasBody
                        ? 'text-ink'
                        : 'text-ink-4'
                  }`}
                >
                  {dayNumber}
                </span>
                {hasBody && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#ff6a1f]/10 text-[#d63a1f] dark:bg-[#ff8164]/15 dark:text-[#ff9a80]">
                    <Scale className="h-3 w-3" strokeWidth={2.4} />
                  </span>
                )}
              </div>

              <div className="mt-auto w-full min-w-0 pt-1.5">
                {hasBody ? (
                  <div className="space-y-0.5">
                    {weight !== undefined && (
                      <p className="truncate text-[10px] font-bold tabular-nums leading-tight text-ink sm:text-[12px]">
                        {formatMetric(weight)}
                        <span className="ml-0.5 hidden text-[9px] font-semibold text-ink-3 sm:inline">
                          kg
                        </span>
                      </p>
                    )}
                    {estimate && (
                      <p className="truncate text-[9px] font-semibold tabular-nums leading-tight text-purple-600 dark:text-purple-400 sm:text-[10px]">
                        {formatMetric(estimate.pct)}%
                        <span className="hidden sm:inline"> BF</span>
                      </p>
                    )}
                    {keyed && (estimate ? (
                      <p className="hidden truncate text-[10px] font-semibold leading-tight text-teal-600 dark:text-teal-400 sm:block">
                        {MEASUREMENT_FIELDS.find((field) => field.key === keyed.key)?.shortLabel}{' '}
                        {formatMeasurement(keyed.value, measurementUnit)} {unit}
                      </p>
                    ) : (
                      <p className="truncate text-[9px] font-semibold leading-tight text-teal-600 dark:text-teal-400 sm:text-[10px]">
                        <span className="hidden sm:inline">
                          {MEASUREMENT_FIELDS.find((field) => field.key === keyed.key)?.shortLabel}{' '}
                        </span>
                        {formatMeasurement(keyed.value, measurementUnit)}
                        <span className="hidden sm:inline"> {unit}</span>
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="hidden text-[10px] font-medium text-ink-4 sm:block">No check-in</p>
                )}
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-line/60 px-2 pt-3 text-[11px] font-semibold text-ink-3">
        <span className="inline-flex items-center gap-1.5">
          <Scale className="h-3 w-3 text-[#d63a1f] dark:text-[#ff9a80]" strokeWidth={2.4} />
          Weight
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
          Body fat estimate
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
          Measurement
        </span>
      </div>
    </div>
  )
}
