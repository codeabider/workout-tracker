import { Check } from 'lucide-react'
import { getExerciseName } from '../data/exercises'
import { WEEKDAY_SHORT, addDays, isToday, toISO } from '../lib/date'
import { formatSets, formatValues } from '../lib/format'
import { buildDaySections } from '../lib/plans'
import type { DayPlan, DayTab, WorkoutLog } from '../types'
import { TypeBadge } from './TypeBadge'

interface WeekCalendarProps {
  weekStart: Date
  workoutDays: number[]
  plans: Record<number, DayPlan[]>
  logs: Record<string, WorkoutLog>
  onOpenDay: (date: Date, initialTab?: DayTab) => void
}

export function WeekCalendar({ weekStart, workoutDays, plans, logs, onOpenDay }: WeekCalendarProps) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index)).filter(
    (date) => workoutDays.includes(date.getDay()) || Boolean(logs[toISO(date)]),
  )

  return (
    <div className="overflow-x-auto pb-2">
      <div
        className="grid gap-3"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(144px, 1fr))` }}
      >
        {days.map((date) => {
          const iso = toISO(date)
          return (
            <DayColumn
              key={iso}
              date={date}
              plans={plans[date.getDay()] ?? []}
              log={logs[iso]}
              onOpen={() => onOpenDay(date)}
            />
          )
        })}
      </div>
    </div>
  )
}

interface DayColumnProps {
  date: Date
  plans: DayPlan[]
  log?: WorkoutLog
  onOpen: () => void
}

function DayColumn({ date, plans, log, onOpen }: DayColumnProps) {
  const today = isToday(date)
  const sections = buildDaySections(plans, log)
  const loggedCount = sections.filter((section) => section.logSection).length
  const allLogged = sections.length > 0 && loggedCount === sections.length
  const hasUnloggedTrackable = sections.some(
    (section) => section.items.length > 0 && !section.logSection,
  )
  const hint = allLogged ? 'Edit log' : hasUnloggedTrackable ? 'Log workout' : 'Plan workout'

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group flex min-h-[240px] flex-col rounded-2xl border bg-white p-3.5 text-left transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:bg-slate-900 dark:hover:shadow-black/30 sm:p-4 ${
        today
          ? 'border-indigo-500 shadow-md shadow-indigo-600/10 ring-2 ring-indigo-500/15 dark:border-indigo-400 dark:shadow-indigo-500/10 dark:ring-indigo-400/20'
          : 'border-slate-200 shadow-sm dark:border-slate-800 dark:hover:border-slate-700'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p
            className={`text-[11px] font-bold uppercase tracking-widest ${
              today ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
            }`}
          >
            {WEEKDAY_SHORT[date.getDay()]}
          </p>
          <p className="text-2xl font-bold leading-tight tracking-tight text-slate-900 dark:text-white">
            {date.getDate()}
          </p>
        </div>
        {allLogged ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
            <Check className="h-3 w-3" strokeWidth={3} /> Logged
          </span>
        ) : loggedCount > 0 ? (
          <span
            title={`${loggedCount} of ${sections.length} sections logged`}
            className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
          >
            <Check className="h-3 w-3" strokeWidth={3} /> {loggedCount}/{sections.length}
          </span>
        ) : today ? (
          <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white dark:bg-indigo-500">
            Today
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex-1 space-y-2.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
        {sections.length === 0 ? (
          <p className="text-xs leading-relaxed text-slate-400">
            No exercises yet. Open to build this day's plan.
          </p>
        ) : (
          sections.map((section) => (
            <div key={section.type}>
              <div className="flex items-center justify-between gap-2">
                <TypeBadge type={section.type} />
                {section.logSection && (
                  <span
                    title="Logged"
                    className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white"
                  >
                    <Check className="h-2.5 w-2.5" strokeWidth={4} />
                  </span>
                )}
              </div>
              <div className="mt-1.5">
                {section.logSection ? (
                  <ul className="space-y-1.5">
                    {section.logSection.results.map((result) => (
                      <li key={result.exerciseId}>
                        <span className="block truncate text-xs font-semibold text-slate-700 dark:text-slate-200">
                          {result.exerciseName}
                        </span>
                        <span className="block truncate text-xs tabular-nums text-slate-500 dark:text-slate-400">
                          {formatValues(result.values)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : section.plannedItems.length > 0 ? (
                  <ul className="space-y-1.5">
                    {section.plannedItems.map((item) => (
                      <li
                        key={item.exerciseId}
                        className="flex items-baseline justify-between gap-2"
                      >
                        <span className="truncate text-xs font-medium text-slate-600 dark:text-slate-300">
                          {getExerciseName(item.exerciseId)}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-slate-400">
                          {formatSets(item.sets)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[11px] leading-relaxed text-slate-400">No exercises yet</p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
        {hint}{' '}
        <span aria-hidden="true" className="transition group-hover:translate-x-0.5">
          →
        </span>
      </p>
    </button>
  )
}
