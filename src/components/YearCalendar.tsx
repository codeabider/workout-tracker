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

/** Annual overview: twelve mini month grids with planned and logged activity dots, Apple Calendar style. */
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

  return (
    <div className="rounded-[28px] border border-line/70 bg-surface p-2.5 shadow-card sm:p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
              className="rounded-[22px] border border-line/60 bg-surface-2/35 p-2.5 sm:p-3"
            >
              <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
                {onOpenMonth ? (
                  <button
                    type="button"
                    onClick={() => onOpenMonth(monthDate)}
                    aria-label={`Open ${formatMonthShort(monthDate)} ${year} in month view`}
                    className="rounded text-[11px] font-bold uppercase tracking-[0.16em] text-ink-2 transition hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    {formatMonthShort(monthDate)}
                  </button>
                ) : (
                  <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-ink-2">
                    {formatMonthShort(monthDate)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-7 text-center">
                {MON_FIRST.map((day) => (
                  <span
                    key={day}
                    aria-hidden="true"
                    className="pb-1 text-[9px] font-bold uppercase tracking-[0.08em] text-ink-4"
                  >
                    {WEEKDAY_SHORT[day].slice(0, 1)}
                  </span>
                ))}

                {Array.from({ length: totalCells }, (_, index) => {
                  const dayNumber = index - leading + 1
                  if (dayNumber < 1 || dayNumber > daysInMonth) {
                    return <span key={`blank-${index}`} className="h-8 sm:h-9" />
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
                      className={`group flex h-8 flex-col items-center justify-center gap-0.5 rounded-lg transition duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:h-9 ${
                        today
                          ? 'bg-[#ff6a1f]/10 dark:bg-[#ff8164]/15'
                          : 'hover:bg-surface-3/70'
                      }`}
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold leading-none tabular-nums sm:h-[22px] sm:w-[22px] sm:text-[12px] ${
                          today
                            ? 'brand-gradient font-bold text-white shadow-[0_5px_12px_-5px_rgba(255,90,31,0.85)]'
                            : anyLogged || hasBody
                              ? 'font-bold text-ink'
                              : hasWorkout
                                ? 'text-ink-2'
                                : 'text-ink-4'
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
                                section.logSection ? 'opacity-100' : 'opacity-35'
                              }`}
                            />
                          )
                        })}
                        {hasBody && <span className="h-1 w-1 rounded-full bg-teal-500 opacity-100 dark:bg-teal-400" />}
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

      <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-line/60 px-2 pt-3.5 text-[11px] font-semibold text-ink-3">
        {DAY_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className={`h-1.5 w-1.5 rounded-full ${TYPE_META[type].dot}`} />
            {TYPE_META[type].label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-teal-500 dark:bg-teal-400" />
          Body check-in
        </span>
        <span className="inline-flex items-center gap-1.5 text-ink-4">
          <span className="h-1.5 w-1.5 rounded-full bg-ink-3 opacity-35" />
          Planned
        </span>
        <span className="inline-flex items-center gap-1.5 text-ink-4">
          <span className="h-1.5 w-1.5 rounded-full bg-ink-3" />
          Logged
        </span>
      </div>
    </div>
  )
}
