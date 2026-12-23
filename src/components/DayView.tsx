import { CalendarDays, Check, ListChecks, Pencil, Scale } from 'lucide-react'
import { getExercise, getExerciseName } from '../data/exercises'
import { WEEKDAY_LONG, isToday } from '../lib/date'
import { formatResult, formatSets, unitLabel, weightModeLabel } from '../lib/format'
import { buildDaySections, type EffectiveSection } from '../lib/plans'
import { TYPE_META } from '../lib/typeMeta'
import { primaryBtn, primaryBtnSm, secondaryBtnSm } from '../lib/ui'
import type { DayPlan, DayTab, WorkoutLog } from '../types'
import { BodyWeightInput } from './BodyWeightInput'
import { TypeBadge } from './TypeBadge'

interface DayViewProps {
  date: Date
  isWorkoutDay: boolean
  plans?: DayPlan[]
  log?: WorkoutLog
  bodyWeight?: number
  onSaveBodyWeight: (weight: number | null) => void
  onOpenDay: (date: Date, initialTab?: DayTab) => void
}

export function DayView({
  date,
  isWorkoutDay,
  plans,
  log,
  bodyWeight,
  onSaveBodyWeight,
  onOpenDay,
}: DayViewProps) {
  const sections = buildDaySections(plans, log)
  const today = isToday(date)
  const bodyWeightCard = (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
      <div className="flex min-w-0 items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
          <Scale className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
            Body weight
          </p>
          <p className="truncate text-[11px] text-slate-400">
            Optional daily check-in · kg
          </p>
        </div>
      </div>
      <BodyWeightInput
        value={bodyWeight}
        onSave={onSaveBodyWeight}
        ariaLabel="Body weight for this day (kg)"
      />
    </div>
  )

  if (!isWorkoutDay && sections.length === 0) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        {bodyWeightCard}
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900/60">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500">
            <CalendarDays className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-lg font-bold text-slate-900 dark:text-white">Rest day</h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500 dark:text-slate-400">
            No workout is scheduled for {WEEKDAY_LONG[date.getDay()]}. Update your schedule from
            “Edit schedule” whenever your routine changes.
          </p>
        </div>
      </div>
    )
  }

  const headerMeta = sections.length === 1 ? TYPE_META[sections[0].type] : undefined
  const loggedCount = sections.filter((section) => section.logSection).length
  const total = sections.length
  const allLogged = total > 0 && loggedCount === total
  const anyTrackable = sections.some((section) => section.items.length > 0)
  const unloggedTrackable = sections.some(
    (section) => section.items.length > 0 && !section.logSection,
  )
  const hasAnyPlanItems = sections.some((section) => section.plannedItems.length > 0)
  const showLogButton = anyTrackable || loggedCount > 0
  const editLog = allLogged || !unloggedTrackable

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {bodyWeightCard}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20">
        <div
        className={`flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800 sm:px-7 ${
          headerMeta ? headerMeta.softBg : 'bg-white dark:bg-slate-900'
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {sections.map((section) => (
            <TypeBadge key={section.type} type={section.type} size="md" />
          ))}
          {today && (
            <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white dark:bg-indigo-500">
              Today
            </span>
          )}
          {allLogged && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Check className="h-4 w-4" strokeWidth={3} /> Logged
            </span>
          )}
          {!allLogged && loggedCount > 0 && (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Check className="h-4 w-4" strokeWidth={3} /> {loggedCount}/{total} logged
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showLogButton && (
            <button type="button" onClick={() => onOpenDay(date, 'track')} className={primaryBtnSm}>
              {editLog ? <Pencil className="h-4 w-4" /> : <ListChecks className="h-4 w-4" />}
              {editLog ? 'Edit log' : 'Log workout'}
            </button>
          )}
          <button type="button" onClick={() => onOpenDay(date, 'plan')} className={secondaryBtnSm}>
            <Pencil className="h-4 w-4" /> {hasAnyPlanItems ? 'Edit plan' : 'Plan workout'}
          </button>
        </div>
      </div>

        <div className="space-y-4 px-5 py-5 sm:px-7 sm:py-6">
          {sections.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                No workout types planned yet
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Add a workout type and choose the exercises you want to do.
              </p>
              <button
                type="button"
                onClick={() => onOpenDay(date, 'plan')}
                className={`${primaryBtn} mt-4`}
              >
                <Pencil className="h-4 w-4" /> Build plan
              </button>
            </div>
          ) : (
            sections.map((section) => (
              <DaySectionCard
                key={section.type}
                section={section}
                onOpenPlan={() => onOpenDay(date, 'plan')}
              />
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function DaySectionCard({
  section,
  onOpenPlan,
}: {
  section: EffectiveSection
  onOpenPlan: () => void
}) {
  const meta = TYPE_META[section.type]
  const logSection = section.logSection
  const hasPlanned = section.plannedItems.length > 0
  const isEmpty = !logSection && !hasPlanned

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-700/80 dark:bg-slate-900">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800 ${meta.softBg}`}
      >
        <div className="flex items-center gap-2.5">
          <TypeBadge type={section.type} />
          {logSection ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" strokeWidth={3} /> Logged
            </span>
          ) : (
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Not logged yet
            </span>
          )}
        </div>
      </div>

      <div className="space-y-5 px-4 py-4 sm:px-5">
        {logSection && (
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Completed
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700/80">
              {logSection.results.map((result) => {
                const weightMode = getExercise(result.exerciseId)?.weightMode
                return (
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
                        {weightMode ? ` · ${weightModeLabel(weightMode)}` : ''}
                      </span>
                    </span>
                    <span className="text-right text-sm font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                      {formatResult(result)}
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}

        {hasPlanned && (
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
              Planned
            </h3>
            <ul className="mt-2.5 divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700/80">
              {section.plannedItems.map((item) => (
                <li
                  key={item.exerciseId}
                  className="flex items-center justify-between gap-3 px-4 py-2.5"
                >
                  <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {getExerciseName(item.exerciseId)}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {formatSets(item.sets)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isEmpty && (
          <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center dark:border-slate-700">
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No exercises planned yet
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Add exercises and choose how many sets you plan to do.
            </p>
            <button type="button" onClick={onOpenPlan} className={`${primaryBtn} mt-4`}>
              <Pencil className="h-4 w-4" /> Build plan
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
