import { Check } from 'lucide-react'
import { WEEKDAY_SHORT, isToday, toISO } from '../lib/date'
import { buildDaySections } from '../lib/plans'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import type { DayPlan, DayTab, WorkoutLog } from '../types'

interface MonthCalendarProps {
  anchorDate: Date
  workoutDays: number[]
  plans: Record<number, DayPlan[]>
  logs: Record<string, WorkoutLog>
  onOpenDay: (date: Date, initialTab?: DayTab) => void
}

const WEEK_HEADERS = [1, 2, 3, 4, 5, 6, 0]

export function MonthCalendar({
  anchorDate,
  workoutDays,
  plans,
  logs,
  onOpenDay,
}: MonthCalendarProps) {
  const year = anchorDate.getFullYear()
  const month = anchorDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const leading = (firstDay.getDay() + 6) % 7
  const totalCells = Math.ceil((leading + daysInMonth) / 7) * 7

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
            return <div key={`blank-${index}`} className="min-h-[66px] sm:min-h-[108px]" />
          }

          const date = new Date(year, month, dayNumber)
          const weekday = date.getDay()
          const iso = toISO(date)
          const dayPlans = plans[weekday] ?? []
          const log = logs[iso]
          const sections = buildDaySections(dayPlans, log)
          const isWorkoutDay = workoutDays.includes(weekday)
          const clickable = isWorkoutDay || Boolean(log) || dayPlans.length > 0
          const today = isToday(date)
          const loggedCount = sections.filter((section) => section.logSection).length
          const allLogged = sections.length > 0 && loggedCount === sections.length
          const partial = loggedCount > 0 && !allLogged
          const meta = sections.length === 1 ? TYPE_META[sections[0].type] : undefined

          const classes = [
            'flex min-h-[66px] flex-col rounded-2xl border p-1.5 text-left transition duration-200 sm:min-h-[108px] sm:p-2.5',
            clickable
              ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-card focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'
              : 'cursor-default',
            meta
              ? `${meta.cellTint} ${meta.border}`
              : clickable
                ? 'border-line/70 bg-surface hover:border-line-strong'
                : 'border-line/40 bg-surface-2/40',
            today
              ? 'border-transparent ring-2 ring-[#ff6a1f]/80 dark:ring-[#ff8164]/70'
              : '',
          ].join(' ')

          const status = allLogged
            ? ', logged'
            : loggedCount > 0
              ? `, ${loggedCount} of ${sections.length} logged`
              : ''

          const content = (
            <>
              <div className="flex w-full items-start justify-between gap-1">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold tabular-nums sm:h-7 sm:w-7 sm:text-[13px] ${
                    today
                      ? 'brand-gradient text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]'
                      : clickable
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

              <div className="mt-auto w-full space-y-1 pt-1.5">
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
                {allLogged && sections.length === 1 && (
                  <span className="hidden text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 sm:block">
                    Logged
                  </span>
                )}
                {!clickable && sections.length === 0 && (
                  <span className="hidden text-[10px] font-medium text-ink-4 sm:block">Rest</span>
                )}
              </div>
            </>
          )

          if (!clickable) {
            return (
              <div key={iso} className={classes}>
                {content}
              </div>
            )
          }

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpenDay(date)}
              aria-label={`Open ${date.toDateString()}${status}`}
              className={classes}
            >
              {content}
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
      </div>
    </div>
  )
}
