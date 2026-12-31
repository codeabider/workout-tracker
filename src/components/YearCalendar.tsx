import { ChevronRight } from 'lucide-react'
import { MON_FIRST, WEEKDAY_SHORT, formatDateLong, formatMonthShort, isToday, toISO } from '../lib/date'
import { formatMetric } from '../lib/format'
import { isEmptyMeasurements } from '../lib/measurements'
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

interface YearCalendarProps {
  anchorDate: Date
  workoutDays: number[]
  plans: Record<number, DayPlan[]>
  datePlans: Record<string, DayPlan[]>
  logs: Record<string, WorkoutLog>
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  onOpenDay: (date: Date, initialTab?: DayTab) => void
  onOpenMonth?: (date: Date) => void
}

const MONTHS = Array.from({ length: 12 }, (_, month) => month)

/** Annual overview: twelve mini month grids (a month index on phones) with activity dots. */
export function YearCalendar({
  anchorDate,
  workoutDays,
  plans,
  datePlans,
  logs,
  bodyWeights,
  bodyMeasurements,
  onOpenDay,
  onOpenMonth,
}: YearCalendarProps) {
  const year = anchorDate.getFullYear()

  const monthSummaries = MONTHS.map((month) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    let workoutSessions = 0
    let bodyDays = 0
    for (let dayNumber = 1; dayNumber <= daysInMonth; dayNumber += 1) {
      const date = new Date(year, month, dayNumber)
      const iso = toISO(date)
      const sections = buildDaySections(
        mergeDayPlans(plans[date.getDay()] ?? [], datePlans[iso] ?? []),
        logs[iso],
      )
      if (sections.some((section) => section.logSection)) workoutSessions += 1
      if (bodyWeights[iso] !== undefined || !isEmptyMeasurements(bodyMeasurements[iso])) {
        bodyDays += 1
      }
    }
    return { month, monthDate: new Date(year, month, 1), workoutSessions, bodyDays }
  })

  return (
    <div className="rounded-[28px] border border-line/70 bg-surface p-2.5 shadow-card sm:p-5">
      {/* Phones: compact month index instead of a twelve-month wall. */}
      <div className="grid grid-cols-3 gap-1 sm:hidden">
        {monthSummaries.map(({ month, monthDate, workoutSessions, bodyDays }) => {
          const label = formatMonthShort(monthDate)
          const summary =
            workoutSessions + bodyDays > 0
              ? [
                  workoutSessions > 0
                    ? `${workoutSessions} workout${workoutSessions === 1 ? '' : 's'}`
                    : null,
                  bodyDays > 0 ? `${bodyDays} check-in${bodyDays === 1 ? '' : 's'}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')
              : 'No activity yet'
          const content = (
            <>
              <span className="flex w-full items-center justify-between gap-1 font-stat text-[17px] font-bold tracking-[0em] text-ink">
                {label}
                {onOpenMonth && (
                  <ChevronRight className="h-4 w-4 text-ink-3" aria-hidden="true" />
                )}
              </span>
              <span className="mt-1 block text-[11px] font-medium leading-snug text-ink-3">
                {summary}
              </span>
            </>
          )
          return onOpenMonth ? (
            <button
              key={month}
              type="button"
              onClick={() => onOpenMonth(monthDate)}
              aria-label={`Open ${label} ${year} in month view: ${summary}`}
              className="flex min-h-[76px] flex-col items-start justify-start rounded-2xl px-3 py-3 text-left transition duration-150 hover:bg-surface-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent active:bg-surface-2"
            >
              {content}
            </button>
          ) : (
            <div key={month} className="flex min-h-[76px] flex-col items-start px-3 py-3">
              {content}
            </div>
          )
        })}
      </div>

      {/* Tablet and up: twelve flat mini months separated by space, not nested cards. */}
      <div className="hidden gap-x-5 gap-y-6 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {MONTHS.map((month) => {
          const firstDay = new Date(year, month, 1)
          const daysInMonth = new Date(year, month + 1, 0).getDate()
          const leading = (firstDay.getDay() + 6) % 7
          const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7
          const monthDate = new Date(year, month, 1)

          return (
            <section
              key={month}
              aria-label={`${formatMonthShort(monthDate)} ${year}`}
              className="min-w-0"
            >
              <div className="mb-1 flex items-center px-0.5">
                {onOpenMonth ? (
                  <button
                    type="button"
                    onClick={() => onOpenMonth(monthDate)}
                    aria-label={`Open ${formatMonthShort(monthDate)} ${year} in month view`}
                    className="-ml-1.5 inline-flex min-h-7 items-center rounded-lg px-1.5 text-xs font-bold uppercase tracking-[0.14em] text-ink-2 transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {formatMonthShort(monthDate)}
                  </button>
                ) : (
                  <span className="text-xs font-bold uppercase tracking-[0.14em] text-ink-2">
                    {formatMonthShort(monthDate)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-7 text-center">
                {MON_FIRST.map((day) => (
                  <span
                    key={day}
                    aria-hidden="true"
                    className="pb-1 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3"
                  >
                    {WEEKDAY_SHORT[day].slice(0, 1)}
                  </span>
                ))}

                {Array.from({ length: totalCells }, (_, index) => {
                  const dayNumber = index - leading + 1
                  if (dayNumber < 1 || dayNumber > daysInMonth) {
                    return <span key={`blank-${index}`} className="h-9" />
                  }

                  const date = new Date(year, month, dayNumber)
                  const weekday = date.getDay()
                  const iso = toISO(date)
                  const dayPlans = mergeDayPlans(plans[weekday] ?? [], datePlans[iso] ?? [])
                  const log = logs[iso]
                  const sections = buildDaySections(dayPlans, log)
                  const hasWorkout = workoutDays.includes(weekday) || sections.length > 0
                  const weight = bodyWeights[iso]
                  const hasMeasurements = !isEmptyMeasurements(bodyMeasurements[iso])
                  const hasBody = weight !== undefined || hasMeasurements
                  const today = isToday(date)
                  const initialTab: DayTab | undefined = hasBody && !hasWorkout ? 'body' : undefined
                  const anyLogged = sections.some((section) => section.logSection)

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
                    hasMeasurements ? 'measurements logged' : null,
                  ].filter(Boolean)

                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => onOpenDay(date, initialTab)}
                      aria-label={`Open ${formatDateLong(date)}: ${statusParts.join(', ')}`}
                      className={`group flex h-9 flex-col items-center justify-center gap-0.5 rounded-lg transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        today ? 'bg-accent/10' : 'hover:bg-surface-2'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-semibold leading-none tabular-nums ${
                          today
                            ? 'brand-gradient font-bold text-on-brand'
                            : anyLogged || hasBody
                              ? 'font-bold text-ink'
                              : hasWorkout
                                ? 'text-ink-2'
                                : 'text-ink-3'
                        }`}
                      >
                        {dayNumber}
                      </span>
                      <span className="flex h-1 items-center justify-center gap-[2px]" aria-hidden="true">
                        {sections.map((section) => {
                          const meta = TYPE_META[section.type]
                          return (
                            <span
                              key={section.type}
                              className={`h-1 w-1 rounded-full ${meta.dot} ${
                                section.logSection ? 'opacity-100' : 'opacity-40'
                              }`}
                            />
                          )
                        })}
                        {hasBody && <span className="h-1 w-1 rounded-full bg-chart-measure" />}
                        {!hasWorkout && !hasBody && <span className="h-1 w-1 rounded-full bg-transparent" />}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      <div className="mt-4 hidden flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-line/60 px-2 pt-3.5 text-xs font-semibold text-ink-3 sm:flex">
        {DAY_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${TYPE_META[type].dot}`} />
            {TYPE_META[type].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-chart-measure" />
          Body check-in
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ink-3 opacity-40" />
          Planned
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />
          Logged
        </span>
      </div>
    </div>
  )
}
