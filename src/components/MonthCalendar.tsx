import { Check, ChevronRight, Scale } from 'lucide-react'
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

  const monthDays = Array.from({ length: daysInMonth }, (_, index) => {
    const date = new Date(year, month, index + 1)
    const weekday = date.getDay()
    const iso = toISO(date)
    const dayPlans = mergeDayPlans(plans[weekday] ?? [], datePlans[iso] ?? [])
    return {
      date,
      iso,
      weekday,
      dayPlans,
      log: logs[iso],
      sections: buildDaySections(dayPlans, logs[iso]),
    }
  })

  return (
    <div className="rounded-[28px] border border-line/70 bg-surface p-2.5 shadow-card sm:p-5">
      <div className="grid grid-cols-7 gap-1 sm:gap-2">
        {WEEK_HEADERS.map((day) => (
          <div
            key={day}
            className="pb-1.5 text-center text-[11px] font-bold uppercase tracking-[0.16em] text-ink-3 sm:pb-2 sm:text-xs"
          >
            {WEEKDAY_SHORT[day]}
          </div>
        ))}

        {Array.from({ length: totalCells }, (_, index) => {
          const dayNumber = index - leading + 1
          if (dayNumber < 1 || dayNumber > daysInMonth) {
            return <div key={`blank-${index}`} className="min-h-[64px] sm:min-h-[112px]" />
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
            'flex min-h-[64px] flex-col rounded-2xl border p-1.5 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[112px] sm:p-2.5',
            meta
              ? `${meta.cellTint} ${meta.border}`
              : hasBody
                ? 'border-line/70 bg-surface hover:border-line-strong'
                : 'border-line/40 bg-surface-2/40 hover:border-line-strong',
            today ? 'border-transparent ring-2 ring-accent/80' : '',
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
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-[12px] font-bold tabular-nums sm:text-[13px] ${
                    today
                      ? 'brand-gradient text-on-brand'
                      : hasWorkout || hasBody
                        ? 'text-ink'
                        : 'text-ink-3'
                  }`}
                >
                  {dayNumber}
                </span>
                {allLogged ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white dark:bg-emerald-400 dark:text-emerald-950">
                    <Check className="h-3 w-3" strokeWidth={3.5} />
                  </span>
                ) : partial ? (
                  <span className="hidden items-center rounded-full bg-emerald-500/10 px-1.5 py-0.5 text-[11px] font-bold tabular-nums text-emerald-700 sm:inline-flex dark:bg-emerald-400/15 dark:text-emerald-300">
                    {loggedCount}/{sections.length}
                  </span>
                ) : null}
              </div>

              {/* Mobile: compact activity marks; full metrics live in the agenda below. */}
              <div className="mt-auto flex w-full flex-wrap items-center gap-1.5 pt-1.5 sm:hidden">
                {sections.map((section) => {
                  const sectionMeta = TYPE_META[section.type]
                  return section.logSection ? (
                    <Check
                      key={section.type}
                      className={`h-3.5 w-3.5 ${sectionMeta.text}`}
                      strokeWidth={3.5}
                      aria-hidden="true"
                    />
                  ) : (
                    <span
                      key={section.type}
                      className={`h-2 w-2 rounded-full ${sectionMeta.dot}`}
                      aria-hidden="true"
                    />
                  )
                })}
                {hasBody && (
                  <span className="h-2 w-2 rounded-full bg-data-measure" aria-hidden="true" />
                )}
              </div>

              <div className="mt-auto hidden w-full space-y-1 pt-1.5 sm:block">
                {sections.map((section) => {
                  const sectionMeta = TYPE_META[section.type]
                  const logged = Boolean(section.logSection)
                  return (
                    <span
                      key={section.type}
                      className={`flex items-center gap-1.5 text-[11px] font-bold ${sectionMeta.text}`}
                    >
                      {logged ? (
                        <Check className="h-3 w-3 shrink-0" strokeWidth={3.5} />
                      ) : (
                        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${sectionMeta.dot}`} />
                      )}
                      <span className="min-w-0 truncate">{sectionMeta.label}</span>
                    </span>
                  )
                })}

                {allLogged && sections.length === 1 && !hasBody && (
                  <span className="block text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    Logged
                  </span>
                )}

                {weight !== undefined && (
                  <p className="flex items-center gap-1 truncate text-[11px] font-bold tabular-nums leading-tight text-ink">
                    <Scale className="h-3 w-3 shrink-0 text-accent" strokeWidth={2.4} />
                    {formatMetric(weight)}
                    <span className="text-[11px] font-semibold text-ink-3">kg</span>
                  </p>
                )}

                {estimate && (
                  <p className="truncate text-[11px] font-semibold tabular-nums leading-tight text-data-bodyfat">
                    {formatMetric(estimate.pct)}%<span> BF</span>
                  </p>
                )}

                {keyed &&
                  (estimate ? (
                    <p className="truncate text-[11px] font-semibold leading-tight text-data-measure">
                      {MEASUREMENT_FIELDS.find((field) => field.key === keyed.key)?.shortLabel}{' '}
                      {formatMeasurement(keyed.value, measurementUnit)} {unit}
                    </p>
                  ) : (
                    <p className="truncate text-[11px] font-semibold leading-tight text-data-measure">
                      <span>
                        {MEASUREMENT_FIELDS.find((field) => field.key === keyed.key)?.shortLabel}{' '}
                      </span>
                      {formatMeasurement(keyed.value, measurementUnit)}
                      <span> {unit}</span>
                    </p>
                  ))}

                {!hasWorkout && !hasBody && (
                  <p className="text-[11px] font-medium text-ink-4">Rest</p>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* Mobile agenda: readable per-day metrics revealed below the dot grid. */}
      <div className="mt-4 border-t border-line/60 px-1 pt-3.5 sm:hidden">
        <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">
          This month&rsquo;s log
        </p>
        {monthDays.some(
          (day) =>
            day.sections.length > 0 ||
            bodyWeights[day.iso] !== undefined ||
            !isEmptyMeasurements(bodyMeasurements[day.iso]),
        ) ? (
          <ul className="mt-1 divide-y divide-line/60">
            {monthDays.map(({ date, iso, sections }) => {
              const weight = bodyWeights[iso]
              const measurements = bodyMeasurements[iso]
              const hasMeasurements = !isEmptyMeasurements(measurements)
              if (sections.length === 0 && weight === undefined && !hasMeasurements) return null
              const estimate = estimateBodyFat(measurements, weight, profile, bodyFatMethod)
              const keyed = keyMeasurement(measurements)
              const both = sections.length > 0 && (weight !== undefined || hasMeasurements)
              const initialTab: DayTab | undefined = both ? undefined : hasMeasurements || weight !== undefined ? 'body' : undefined
              return (
                <li key={iso}>
                  <button
                    type="button"
                    onClick={() => onOpenDay(date, initialTab)}
                    className="flex min-h-11 w-full items-center justify-between gap-3 py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-lg"
                  >
                    <span className="min-w-0">
                      <span className="block text-[13px] font-bold text-ink">
                        {WEEKDAY_SHORT[date.getDay()]} {date.getDate()}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-ink-2">
                        {sections.map((section) => {
                          const meta = TYPE_META[section.type]
                          return (
                            <span key={section.type} className="inline-flex items-center gap-1">
                              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                              {meta.label} {section.logSection ? 'logged' : 'planned'}
                            </span>
                          )
                        })}
                        {weight !== undefined && <span>{formatMetric(weight)} kg</span>}
                        {estimate && <span>{formatMetric(estimate.pct)}% BF</span>}
                        {keyed && !estimate && hasMeasurements && (
                          <span>measurements</span>
                        )}
                      </span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-ink-3">
            Nothing logged or planned this month yet.
          </p>
        )}
      </div>

      <div className="mt-3 hidden flex-wrap items-center justify-center gap-x-4 gap-y-1.5 border-t border-line/60 px-2 pt-3 text-xs font-semibold text-ink-3 sm:flex">
        {DAY_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${TYPE_META[type].dot}`} />
            {TYPE_META[type].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1">
          <Check className="h-3 w-3 text-emerald-700 dark:text-emerald-400" strokeWidth={3.5} />
          Logged
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Scale className="h-3 w-3 text-accent" strokeWidth={2.4} />
          Weight
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-data-bodyfat" />
          Body fat
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-data-measure" />
          Body check-in
        </span>
      </div>
    </div>
  )
}
