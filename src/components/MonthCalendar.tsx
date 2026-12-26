import { Check, Scale } from 'lucide-react'
import { WEEKDAY_SHORT, isToday, toISO } from '../lib/date'
import { formatMetric } from '../lib/format'
import {
  MEASUREMENT_FIELDS,
  estimateBodyFat,
  type BodyFatMethod,
  formatMeasurement,
  isEmptyMeasurements,
  unitLabel,
} from '../lib/measurements'
import { buildDaySections, mergeDayPlans } from '../lib/plans'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import type {
  BodyMeasurements,
  BodyProfile,
  DayPlan,
  DayTab,
  MeasurementUnit,
  WorkoutLog,
} from '../types'

interface MonthCalendarProps {
  anchorDate: Date
  workoutDays: number[]
  plans: Record<number, DayPlan[]>
  datePlans: Record<string, DayPlan[]>
  logs: Record<string, WorkoutLog>
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  bodyFatMethod?: BodyFatMethod
  onOpenDay: (date: Date, initialTab?: DayTab) => void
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

/** Unified month calendar: workout types/logs and body weight, body fat and measurements per day. */
export function MonthCalendar({
  anchorDate,
  workoutDays,
  plans,
  datePlans,
  logs,
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  bodyFatMethod = 'navy',
  onOpenDay,
}: MonthCalendarProps) {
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
            return <div key={`blank-${index}`} className="min-h-[76px] sm:min-h-[112px]" />
          }

          const date = new Date(year, month, dayNumber)
          const weekday = date.getDay()
          const iso = toISO(date)
          const dayPlans = mergeDayPlans(plans[weekday] ?? [], datePlans[iso] ?? [])
          const log = logs[iso]
          const sections = buildDaySections(dayPlans, log)
          const isWorkoutDay = workoutDays.includes(weekday)
          const hasWorkout = isWorkoutDay || sections.length > 0
          const weight = bodyWeights[iso]
          const measurements = bodyMeasurements[iso]
          const hasMeasurements = !isEmptyMeasurements(measurements)
          const hasBody = weight !== undefined || hasMeasurements
          const today = isToday(date)
          const loggedCount = sections.filter((section) => section.logSection).length
          const allLogged = sections.length > 0 && loggedCount === sections.length
          const partial = loggedCount > 0 && !allLogged
          const meta = sections.length === 1 ? TYPE_META[sections[0].type] : undefined
          const estimate = estimateBodyFat(measurements, weight, profile, bodyFatMethod)
          const keyed = keyMeasurement(measurements)
          const initialTab: DayTab | undefined = hasBody && !hasWorkout ? 'body' : undefined

          const statusParts = [
            hasWorkout
              ? sections
                  .map(
                    (section) =>
                      `${TYPE_META[section.type].label} ${section.logSection ? 'logged' : 'planned'}`,
                  )
                  .join(', ') || 'workout day'
              : 'rest day',
            weight !== undefined ? `weight ${formatMetric(weight)} kg` : null,
            estimate ? `body fat ${formatMetric(estimate.pct)} percent` : null,
            hasMeasurements ? 'measurements logged' : null,
          ].filter(Boolean)

          const classes = [
            'flex min-h-[76px] flex-col rounded-2xl border p-1.5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[112px] sm:p-2.5',
            meta
              ? `${meta.cellTint} ${meta.border}`
              : hasBody
                ? 'border-line/70 bg-surface hover:border-line-strong'
                : 'border-line/40 bg-surface-2/40 hover:border-line-strong',
            today
              ? 'border-transparent ring-2 ring-[#ff6a1f]/80 dark:ring-[#ff8164]/70'
              : '',
          ].join(' ')

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpenDay(date, initialTab)}
              aria-label={`Open ${date.toDateString()}: ${statusParts.join(', ')}`}
              className={classes}
            >
              <div className="flex w-full items-start justify-between gap-1">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold tabular-nums sm:h-7 sm:w-7 sm:text-[13px] ${
                    today
                      ? 'brand-gradient text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]'
                      : hasWorkout || hasBody
                        ? 'text-ink'
                        : 'text-ink-4'
                  }`}
                >
                  {dayNumber}
                </span>
                {allLogged ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white dark:bg-emerald-400 dark:text-emerald-950">
                    <Check className="h-3 w-3" strokeWidth={3.5} />
                  </span>
                ) : partial ? (
                  <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
                    {loggedCount}/{sections.length}
                  </span>
                ) : null}
              </div>

              <div className="mt-auto w-full space-y-0.5 pt-1.5">
                {sections.map((section) => {
                  const sectionMeta = TYPE_META[section.type]
                  const logged = Boolean(section.logSection)
                  return (
                    <span
                      key={section.type}
                      className={`flex items-center gap-1.5 text-[10px] font-bold sm:text-[11px] ${sectionMeta.text}`}
                    >
                      {logged ? (
                        <Check className="h-3 w-3 shrink-0" strokeWidth={3.5} />
                      ) : (
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sectionMeta.dot}`} />
                      )}
                      <span className="hidden min-w-0 truncate sm:inline">
                        {sectionMeta.label}
                      </span>
                    </span>
                  )
                })}

                {allLogged && sections.length === 1 && !hasBody && (
                  <span className="hidden text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 sm:block">
                    Logged
                  </span>
                )}

                {weight !== undefined && (
                  <p className="flex items-center gap-1 truncate text-[10px] font-bold tabular-nums leading-tight text-ink sm:text-[11px]">
                    <Scale
                      className="hidden h-3 w-3 shrink-0 text-[#d63a1f] dark:text-[#ff9a80] sm:block"
                      strokeWidth={2.4}
                    />
                    {formatMetric(weight)}
                    <span className="hidden text-[9px] font-semibold text-ink-3 sm:inline">kg</span>
                  </p>
                )}

                {estimate && (
                  <p className="truncate text-[9px] font-semibold tabular-nums leading-tight text-purple-600 dark:text-purple-400 sm:text-[10px]">
                    {formatMetric(estimate.pct)}%
                    <span className="hidden sm:inline"> BF</span>
                  </p>
                )}

                {keyed &&
                  (estimate ? (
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

                {!hasWorkout && !hasBody && (
                  <p className="hidden text-[10px] font-medium text-ink-4 sm:block">Rest</p>
                )}
              </div>
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-line/60 px-2 pt-3 text-[11px] font-semibold text-ink-3 sm:hidden">
        {DAY_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${TYPE_META[type].dot}`} />
            {TYPE_META[type].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" strokeWidth={3.5} />
          Logged
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Scale className="h-3 w-3 text-[#d63a1f] dark:text-[#ff9a80]" strokeWidth={2.4} />
          Weight
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
          Body fat
        </span>
      </div>
    </div>
  )
}
