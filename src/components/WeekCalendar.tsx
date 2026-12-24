import type { CSSProperties } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { getExerciseName } from '../data/exercises'
import { WEEKDAY_SHORT, addDays, isToday, toISO } from '../lib/date'
import { formatResult, formatSets } from '../lib/format'
import { buildDaySections } from '../lib/plans'
import { TYPE_META } from '../lib/typeMeta'
import type { DayPlan, DayTab, WorkoutLog } from '../types'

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
    <div
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(var(--week-cols),minmax(0,1fr))]"
      style={{ '--week-cols': days.length } as CSSProperties}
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
  const partial = loggedCount > 0 && !allLogged
  const hasUnloggedTrackable = sections.some(
    (section) => section.items.length > 0 && !section.logSection,
  )
  const hint = allLogged ? 'Edit log' : hasUnloggedTrackable ? 'Log workout' : 'Plan workout'

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`group relative flex w-full flex-col rounded-[26px] border bg-surface p-4 text-left transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[252px] sm:p-5 lg:p-4 xl:p-5 ${
        today
          ? 'border-transparent bg-[linear-gradient(180deg,rgba(255,106,31,0.10),rgba(255,106,31,0)_46%)] shadow-[0_22px_44px_-24px_rgba(255,90,31,0.6)] ring-2 ring-[#ff6a1f]/70 dark:bg-[linear-gradient(180deg,rgba(255,129,100,0.12),rgba(255,129,100,0)_46%)] dark:ring-[#ff8164]/60'
          : 'border-line/70 shadow-card hover:-translate-y-0.5 hover:border-line-strong/60 hover:shadow-lift'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-baseline gap-2 sm:flex-col sm:items-start sm:gap-1">
          <span
            className={`text-[10px] font-bold uppercase tracking-[0.16em] sm:text-[11px] ${
              today ? 'text-[#d63a1f] dark:text-[#ff8164]' : 'text-ink-3'
            }`}
          >
            {WEEKDAY_SHORT[date.getDay()]}
          </span>
          <span className="text-[24px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[32px]">
            {date.getDate()}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {allLogged && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <Check className="h-3 w-3" strokeWidth={3.5} /> Logged
            </span>
          )}
          {partial && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <Check className="h-3 w-3" strokeWidth={3.5} />
              {loggedCount}/{sections.length}
            </span>
          )}
          {today && (
            <span className="brand-gradient rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]">
              Today
            </span>
          )}
        </div>
      </div>

      <div className="mt-3.5 flex-1 space-y-3 sm:mt-4 sm:space-y-3.5">
        {sections.length === 0 ? (
          <p className="text-[13px] leading-relaxed text-ink-3">
            No exercises yet.
            <span className="block text-[12px]">Open to build this day&rsquo;s plan.</span>
          </p>
        ) : (
          sections.map((section) => {
            const meta = TYPE_META[section.type]
            const logSection = section.logSection
            return (
              <div key={section.type}>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] ${meta.text}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                    {meta.label}
                  </span>
                  {logSection && (
                    <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white dark:bg-emerald-400 dark:text-emerald-950">
                      <Check className="h-2.5 w-2.5" strokeWidth={4} />
                    </span>
                  )}
                </div>

                {logSection ? (
                  <ul className="mt-1.5 space-y-1.5">
                    {logSection.results.map((result) => (
                      <li key={result.exerciseId} className="leading-tight">
                        <span className="block text-[12.5px] font-semibold text-ink">
                          {result.exerciseName}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] tabular-nums text-ink-2">
                          {formatResult(result)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : section.plannedItems.length > 0 ? (
                  <ul className="mt-1.5 space-y-1">
                    {section.plannedItems.map((item) => (
                      <li
                        key={item.exerciseId}
                        className="flex items-baseline justify-between gap-2 leading-tight"
                      >
                        <span className="min-w-0 truncate text-[12.5px] font-medium text-ink-2">
                          {getExerciseName(item.exerciseId)}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold tabular-nums text-ink-3">
                          {formatSets(item.sets)}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[11.5px] text-ink-3">No exercises yet</p>
                )}
              </div>
            )
          })
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
        <span className="min-w-0 text-[13px] font-semibold leading-tight tracking-[-0.01em] text-ink transition-colors group-hover:text-accent">
          {hint}
        </span>
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition duration-200 group-hover:bg-ink group-hover:text-canvas">
          <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
        </span>
      </div>
    </button>
  )
}
