import { CalendarDays, Check, ListChecks, Pencil } from 'lucide-react'
import { getExerciseName } from '../data/exercises'
import { WEEKDAY_LONG, isToday } from '../lib/date'
import { formatValues, unitLabel } from '../lib/format'
import { planFromLog } from '../lib/logs'
import { TYPE_META } from '../lib/typeMeta'
import { primaryBtn, primaryBtnSm, secondaryBtnSm } from '../lib/ui'
import type { DayPlan, DayTab, WorkoutLog } from '../types'
import { TypeBadge } from './TypeBadge'

interface DayViewProps {
  date: Date
  isWorkoutDay: boolean
  plan?: DayPlan
  log?: WorkoutLog
  onOpenDay: (date: Date, initialTab?: DayTab) => void
}

export function DayView({ date, isWorkoutDay, plan, log, onOpenDay }: DayViewProps) {
  const effectivePlan = plan ?? (log ? planFromLog(log) : undefined)
  const activeType = effectivePlan?.type ?? log?.dayType
  const meta = activeType ? TYPE_META[activeType] : undefined
  const hasPlanItems = Boolean(effectivePlan && effectivePlan.items.length > 0)
  const today = isToday(date)

  if (!isWorkoutDay && !plan && !log) {
    return (
      <div className="mx-auto max-w-3xl rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/60">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
          <CalendarDays className="h-6 w-6" />
        </span>
        <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Rest day</h3>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
          No workout is scheduled for {WEEKDAY_LONG[date.getDay()]}. Update your schedule from “Edit
          schedule” whenever your routine changes.
        </p>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-7 ${
          meta ? meta.softBg : 'bg-white dark:bg-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {activeType && <TypeBadge type={activeType} size="md" />}
          {today && (
            <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white dark:bg-indigo-500">
              Today
            </span>
          )}
          {log && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Check className="h-4 w-4" strokeWidth={3} /> Logged
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {hasPlanItems && (
            <button type="button" onClick={() => onOpenDay(date, 'track')} className={primaryBtnSm}>
              {log ? <Pencil className="h-4 w-4" /> : <ListChecks className="h-4 w-4" />}
              {log ? 'Edit log' : 'Log workout'}
            </button>
          )}
          <button type="button" onClick={() => onOpenDay(date, 'plan')} className={secondaryBtnSm}>
            <Pencil className="h-4 w-4" /> {hasPlanItems ? 'Edit plan' : 'Plan workout'}
          </button>
        </div>
      </div>

      <div className="space-y-6 px-5 py-5 sm:px-7 sm:py-6">
        {log && (
          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Completed
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700/80">
              {log.results.map((result) => (
                <li
                  key={result.exerciseId}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {result.exerciseName}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {unitLabel(result.unit)}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                    {formatValues(result.values)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {effectivePlan && hasPlanItems && (
          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Planned
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700/80">
              {effectivePlan.items.map((item) => (
                <li
                  key={item.exerciseId}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {getExerciseName(item.exerciseId)}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {item.sets} sets
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!hasPlanItems && (
          <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No exercises planned yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Add exercises and choose how many sets you plan to do.
            </p>
            <button
              type="button"
              onClick={() => onOpenDay(date, 'plan')}
              className={`${primaryBtn} mt-4`}
            >
              <Pencil className="h-4 w-4" /> Build plan
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
