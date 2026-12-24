import { CalendarDays, Check, ListChecks, Pencil, Scale, Sparkles } from 'lucide-react'
import { getExercise, getExerciseName } from '../data/exercises'
import { WEEKDAY_LONG, isToday } from '../lib/date'
import { formatResult, formatSets, unitLabel, weightModeLabel } from '../lib/format'
import { buildDaySections, type EffectiveSection } from '../lib/plans'
import { TYPE_META } from '../lib/typeMeta'
import { eyebrow, primaryBtn, primaryBtnSm, secondaryBtnSm } from '../lib/ui'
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
    <div className="flex items-center justify-between gap-3 rounded-[24px] border border-line/70 bg-surface px-4 py-3 shadow-card sm:px-5 sm:py-3.5">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ff6a1f]/10 text-[#d63a1f] dark:bg-[#ff8164]/10 dark:text-[#ff9a80]">
          <Scale className="h-[18px] w-[18px]" strokeWidth={2.2} />
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold tracking-[-0.01em] text-ink">Body weight</p>
          <p className="truncate text-[11px] text-ink-3">Optional daily check-in · kg</p>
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
      <div className="mx-auto max-w-3xl space-y-3.5">
        {bodyWeightCard}
        <div className="rounded-[28px] border border-line/70 bg-surface px-6 py-14 text-center shadow-card">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] bg-surface-2 text-ink-3">
            <CalendarDays className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-xl font-bold tracking-[-0.02em] text-ink">Rest day</h3>
          <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-ink-2">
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
    <div className="mx-auto max-w-3xl space-y-3.5">
      {bodyWeightCard}
      <div className="overflow-hidden rounded-[28px] border border-line/70 bg-surface shadow-card">
        <div
          className={`flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-4 py-4 sm:px-6 ${
            headerMeta ? headerMeta.softBg : ''
          }`}
        >
          <div className="flex flex-wrap items-center gap-2">
            {sections.map((section) => (
              <TypeBadge key={section.type} type={section.type} size="md" />
            ))}
            {today && (
              <span className="brand-gradient rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]">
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
              <Pencil className="h-3.5 w-3.5" /> {hasAnyPlanItems ? 'Edit plan' : 'Plan workout'}
            </button>
          </div>
        </div>

        <div className="space-y-4 px-4 py-5 sm:px-6 sm:py-6">
          {sections.length === 0 ? (
            <div className="rounded-[22px] border border-dashed border-line-strong px-4 py-10 text-center">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-surface-2 text-ink-3">
                <Sparkles className="h-5 w-5" />
              </span>
              <p className="mt-3 text-[15px] font-semibold text-ink">No workout types planned yet</p>
              <p className="mt-1 text-sm text-ink-2">
                Add a workout type and choose the exercises you want to do.
              </p>
              <button
                type="button"
                onClick={() => onOpenDay(date, 'plan')}
                className={`${primaryBtn} mt-5`}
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
  const logSection = section.logSection
  const hasPlanned = section.plannedItems.length > 0
  const isEmpty = !logSection && !hasPlanned

  return (
    <section className="overflow-hidden rounded-[22px] border border-line/70 bg-surface-2/40">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line/60 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <TypeBadge type={section.type} />
          {logSection ? (
            <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" strokeWidth={3} /> Logged
            </span>
          ) : (
            <span className="text-xs font-medium text-ink-3">Not logged yet</span>
          )}
        </div>
      </div>

      <div className="space-y-5 px-3.5 py-4 sm:px-5">
        {logSection && (
          <div>
            <h3 className={eyebrow}>Completed</h3>
            <ul className="mt-2.5 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface ring-1 ring-line/60">
              {logSection.results.map((result) => {
                const weightMode = getExercise(result.exerciseId)?.weightMode
                return (
                  <li
                    key={result.exerciseId}
                    className="flex items-start justify-between gap-3 px-4 py-3"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold tracking-[-0.01em] text-ink">
                        {result.exerciseName}
                      </span>
                      <span className="mt-0.5 block text-[11px] text-ink-3">
                        {unitLabel(result.unit)}
                        {weightMode ? ` · ${weightModeLabel(weightMode)}` : ''}
                      </span>
                    </span>
                    <span className="max-w-[56%] text-right text-[13px] font-semibold leading-snug tabular-nums text-ink-2">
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
            <h3 className={eyebrow}>Planned</h3>
            <ul className="mt-2.5 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface ring-1 ring-line/60">
              {section.plannedItems.map((item) => (
                <li
                  key={item.exerciseId}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="truncate text-sm font-medium text-ink">
                    {getExerciseName(item.exerciseId)}
                  </span>
                  <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-[11px] font-semibold tabular-nums text-ink-2">
                    {formatSets(item.sets)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {isEmpty && (
          <div className="rounded-[18px] border border-dashed border-line-strong px-4 py-7 text-center">
            <p className="text-sm font-semibold text-ink">No exercises planned yet</p>
            <p className="mt-1 text-[13px] text-ink-2">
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
