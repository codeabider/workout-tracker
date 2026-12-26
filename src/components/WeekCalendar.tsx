import { useState } from 'react'
import { ArrowRight, Check, Percent } from 'lucide-react'
import { getExerciseName } from '../data/exercises'
import { WEEKDAY_SHORT, addDays, isToday, toISO } from '../lib/date'
import { formatMetric, formatResult, formatSets } from '../lib/format'
import {
  MEASUREMENT_FIELDS,
  estimateBodyFat,
  type BodyFatMethod,
  formatMeasurement,
  isEmptyMeasurements,
  unitLabel as measurementUnitLabel,
} from '../lib/measurements'
import { buildDaySections, mergeDayPlans } from '../lib/plans'
import { TYPE_META } from '../lib/typeMeta'
import type {
  BodyMeasurements,
  BodyProfile,
  DayPlan,
  DayTab,
  MeasurementUnit,
  WorkoutLog,
} from '../types'
import { SectionTabs, type TrackerSection } from './SectionTabs'

interface WeekCalendarProps {
  weekStart: Date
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

/** Unified week: all 7 days, each card showing workout and/or body tabs when both exist. */
export function WeekCalendar({
  weekStart,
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
}: WeekCalendarProps) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 xl:gap-2.5">
      {days.map((date) => {
        const iso = toISO(date)
        return (
          <DayColumn
            key={iso}
            date={date}
            isScheduled={workoutDays.includes(date.getDay())}
            plans={mergeDayPlans(plans[date.getDay()] ?? [], datePlans[iso] ?? [])}
            log={logs[iso]}
            bodyWeight={bodyWeights[iso]}
            measurements={bodyMeasurements[iso]}
            profile={profile}
            measurementUnit={measurementUnit}
            bodyFatMethod={bodyFatMethod}
            onOpen={(initialTab) => onOpenDay(date, initialTab)}
          />
        )
      })}
    </div>
  )
}

interface DayColumnProps {
  date: Date
  isScheduled: boolean
  plans: DayPlan[]
  log?: WorkoutLog
  bodyWeight?: number
  measurements?: BodyMeasurements
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  bodyFatMethod?: BodyFatMethod
  onOpen: (initialTab?: DayTab) => void
}

function DayColumn({
  date,
  isScheduled,
  plans,
  log,
  bodyWeight,
  measurements,
  profile,
  measurementUnit,
  bodyFatMethod = 'navy',
  onOpen,
}: DayColumnProps) {
  const today = isToday(date)
  const sections = buildDaySections(plans, log)
  const hasWorkout = isScheduled || sections.length > 0
  const hasMeasurements = !isEmptyMeasurements(measurements)
  const hasBody = bodyWeight !== undefined || hasMeasurements
  const hasBoth = hasWorkout && hasBody
  const [preferred, setPreferred] = useState<TrackerSection>('workout')
  const activeSection: TrackerSection = hasBoth ? preferred : hasBody ? 'body' : 'workout'
  const openTab: DayTab | undefined = activeSection === 'body' ? 'body' : undefined

  const loggedCount = sections.filter((section) => section.logSection).length
  const allLogged = sections.length > 0 && loggedCount === sections.length
  const partial = loggedCount > 0 && !allLogged
  const hasUnloggedTrackable = sections.some(
    (section) => section.items.length > 0 && !section.logSection,
  )
  const workoutHint = allLogged
    ? 'Edit log'
    : hasUnloggedTrackable
      ? 'Log workout'
      : hasWorkout
        ? 'Plan workout'
        : 'Log one-off'
  const hint =
    activeSection === 'body' ? (hasBody ? 'Edit check-in' : 'Add check-in') : workoutHint

  const weekday = WEEKDAY_SHORT[date.getDay()]

  return (
    <div
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('button')) return
        onOpen(openTab)
      }}
      className={`flex w-full cursor-pointer flex-col rounded-[26px] border bg-surface p-4 text-left transition duration-200 sm:min-h-[214px] xl:p-3.5 ${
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
            {weekday}
          </span>
          <span className="text-[24px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[30px]">
            {date.getDate()}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {allLogged && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <Check className="h-3 w-3" strokeWidth={3.5} /> Logged
            </span>
          )}
          {partial && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] font-bold tabular-nums text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300">
              <Check className="h-3 w-3" strokeWidth={3.5} />
              {loggedCount}/{sections.length}
            </span>
          )}
          {today && (
            <span className="brand-gradient rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]">
              Today
            </span>
          )}
        </div>
      </div>

      {hasBoth && (
        <SectionTabs
          size="xs"
          value={preferred}
          onChange={setPreferred}
          ariaLabel={`${weekday} sections`}
          className="mt-3 self-start"
        />
      )}

      <button
        type="button"
        onClick={() => onOpen(openTab)}
        className="group mt-3.5 flex flex-1 flex-col rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
      >
        <div className="flex-1">
          {activeSection === 'body' ? (
            <BodyColumnSummary
              weight={bodyWeight}
              measurements={measurements}
              profile={profile}
              unit={measurementUnit}
              bodyFatMethod={bodyFatMethod}
            />
          ) : hasWorkout ? (
            sections.length === 0 ? (
              <p className="text-[13px] leading-relaxed text-ink-3">
                No exercises yet.
                <span className="block text-[12px]">Open to build this day&rsquo;s plan.</span>
              </p>
            ) : (
              <div className="space-y-3">
                {sections.map((section) => {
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
                              <span className="min-w-0 text-[12.5px] font-medium leading-tight text-ink-2">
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
                })}
              </div>
            )
          ) : (
            <div>
              <p className="text-[13px] font-semibold text-ink">Rest day</p>
              <p className="mt-1 text-[12px] leading-relaxed text-ink-3">
                No workout planned. Open to log a one-off workout or a body check-in.
              </p>
            </div>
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
    </div>
  )
}

function BodyColumnSummary({
  weight,
  measurements,
  profile,
  unit,
  bodyFatMethod = 'navy',
}: {
  weight?: number
  measurements?: BodyMeasurements
  profile?: BodyProfile
  unit: MeasurementUnit
  bodyFatMethod?: BodyFatMethod
}) {
  const estimate = estimateBodyFat(measurements, weight, profile, bodyFatMethod)
  const filled = MEASUREMENT_FIELDS.filter((field) => measurements?.[field.key] !== undefined)

  return (
    <div className="space-y-2.5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-3">Weight</p>
        <p className="mt-0.5 text-[18px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
          {weight !== undefined ? (
            <>
              {formatMetric(weight)}
              <span className="ml-1 text-[11px] font-semibold tracking-normal text-ink-3">kg</span>
            </>
          ) : (
            <span className="text-[13px] font-semibold text-ink-3">Not logged</span>
          )}
        </p>
      </div>

      {estimate && (
        <p className="flex items-center gap-1.5 text-[11.5px] leading-none text-ink-2">
          <Percent className="h-3.5 w-3.5 shrink-0 text-purple-500" />
          <span className="min-w-0 truncate">
            <span className="font-bold text-ink">{formatMetric(estimate.pct)}%</span> BF{' '}
            <span className="text-[9px] font-bold uppercase tracking-wide text-ink-3">
              {estimate.method === 'navy' ? 'Navy' : 'BMI'}
            </span>
          </span>
        </p>
      )}

      {filled.length > 0 && (
        <ul className="space-y-1 border-t border-line/60 pt-2">
          {filled.map((field) => (
            <li key={field.key} className="flex items-baseline justify-between gap-2 leading-tight">
              <span className="min-w-0 truncate text-[11px] font-medium text-ink-2">
                {field.shortLabel}
              </span>
              <span className="shrink-0 text-[11px] font-semibold tabular-nums text-ink">
                {formatMeasurement(measurements?.[field.key] as number, unit)}{' '}
                {measurementUnitLabel(unit)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
