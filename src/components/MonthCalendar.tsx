import { Check } from 'lucide-react'
import { WEEKDAY_SHORT, isToday, toISO } from '../lib/date'
import { TYPE_META } from '../lib/typeMeta'
import type { DayPlan, DayTab, WorkoutLog } from '../types'

interface MonthCalendarProps {
  anchorDate: Date
  workoutDays: number[]
  plans: Record<number, DayPlan>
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
    <div className="rounded-3xl border border-slate-200 bg-white p-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-5">
      <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
        {WEEK_HEADERS.map((day) => (
          <div
            key={day}
            className="pb-1 text-center text-[11px] font-bold uppercase tracking-widest text-slate-400"
          >
            {WEEKDAY_SHORT[day]}
          </div>
        ))}

        {Array.from({ length: totalCells }, (_, index) => {
          const dayNumber = index - leading + 1
          if (dayNumber < 1 || dayNumber > daysInMonth) {
            return <div key={`blank-${index}`} className="min-h-[76px] sm:min-h-[108px]" />
          }

          const date = new Date(year, month, dayNumber)
          const weekday = date.getDay()
          const iso = toISO(date)
          const plan = plans[weekday]
          const log = logs[iso]
          const isWorkoutDay = workoutDays.includes(weekday)
          const activeType = plan?.type ?? log?.dayType
          const meta = activeType ? TYPE_META[activeType] : undefined
          const clickable = isWorkoutDay || Boolean(log)
          const today = isToday(date)

          const classes = [
            'flex min-h-[76px] flex-col rounded-2xl border p-1.5 text-left transition sm:min-h-[108px] sm:p-2',
            clickable
              ? 'cursor-pointer hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-900/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:shadow-black/30'
              : 'cursor-default',
            meta
              ? `${meta.cellTint} ${meta.border}`
              : 'border-slate-100 bg-slate-50/60 dark:border-slate-800/70 dark:bg-slate-950/40',
            today ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-indigo-400 dark:ring-offset-slate-900' : '',
          ].join(' ')

          const content = (
            <>
              <div className="flex w-full items-start justify-between gap-1">
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                    today
                      ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                      : clickable
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-slate-400'
                  }`}
                >
                  {dayNumber}
                </span>
                {log && (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-sm">
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                )}
              </div>

              <div className="mt-auto w-full pt-1.5">
                {meta && (
                  <span
                    className={`flex items-center gap-1 text-[10px] font-bold sm:text-[11px] ${meta.text}`}
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                    <span className="hidden truncate sm:inline">{meta.label}</span>
                  </span>
                )}
                {log && (
                  <span className="mt-0.5 hidden text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 sm:block">
                    Logged
                  </span>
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
              aria-label={`Open ${date.toDateString()}`}
              className={classes}
            >
              {content}
            </button>
          )
        })}
      </div>
    </div>
  )
}
