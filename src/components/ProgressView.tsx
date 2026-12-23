import { useState, type ReactNode } from 'react'
import { Activity, Scale, TrendingUp } from 'lucide-react'
import { formatMonthDay, parseISODate, toISO } from '../lib/date'
import {
  formatMetric,
  formatSets,
  unitLabel,
  weightModeLabel,
} from '../lib/format'
import {
  bodyWeightEntries,
  exerciseProgress,
  weeklyActivity,
  type ExerciseProgress,
} from '../lib/progress'
import type { WorkoutLog } from '../types'
import { BodyWeightInput } from './BodyWeightInput'
import { LineTrendChart, WeeklyActivityChart, type TrendPoint } from './ProgressCharts'

interface ProgressViewProps {
  bodyWeights: Record<string, number>
  logs: Record<string, WorkoutLog>
  onSaveBodyWeight: (iso: string, weight: number | null) => void
}

const CARD_CLASS =
  'min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/20 sm:p-5'

function defaultExerciseId(exercises: ExerciseProgress[]): string {
  const preferred =
    exercises.find(
      (exercise) =>
        exercise.weightMode && exercise.sessions.some((session) => session.topWeight !== null),
    ) ??
    exercises.find((exercise) => exercise.weightMode) ??
    exercises.find((exercise) => exercise.type === 'strength') ??
    exercises[0]
  return preferred?.exerciseId ?? ''
}

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 rounded-2xl border border-dashed border-slate-200 px-4 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
      {children}
    </p>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-slate-800/60">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p>
      <p className="mt-0.5 text-lg font-bold tabular-nums text-slate-900 dark:text-white">
        {value}
      </p>
      {hint && <p className="text-[10px] font-medium text-slate-400">{hint}</p>}
    </div>
  )
}

export function ProgressView({ bodyWeights, logs, onSaveBodyWeight }: ProgressViewProps) {
  const [today] = useState(() => new Date())
  const todayIso = toISO(today)
  const entries = bodyWeightEntries(bodyWeights)
  const exercises = exerciseProgress(logs)
  const weeks = weeklyActivity(logs, today, 8)
  const [selectedId, setSelectedId] = useState(() => defaultExerciseId(exercises))

  const selected = exercises.find((exercise) => exercise.exerciseId === selectedId) ?? exercises[0]
  const latestWeight = entries[entries.length - 1]
  const firstWeight = entries[0]
  const latestDelta =
    latestWeight && firstWeight
      ? Math.round((latestWeight.weight - firstWeight.weight) * 100) / 100
      : 0
  const firstWeightDate = firstWeight ? parseISODate(firstWeight.date) : null
  const hasAnyActivity = weeks.some((week) => week.total > 0)
  const currentWeek = weeks[weeks.length - 1]

  const bodyPoints: TrendPoint[] = entries.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.weight,
      tooltip: `${date ? formatMonthDay(date) : entry.date}: ${formatMetric(entry.weight)} kg`,
    }
  })

  const selectedSessions = selected?.sessions ?? []
  const weightedSessions = selected?.weightMode
    ? selectedSessions.filter((session) => session.topWeight !== null)
    : []
  const usesWeight = weightedSessions.length > 0
  const chartPoints: TrendPoint[] = selected
    ? usesWeight
      ? weightedSessions.map((session) => {
          const date = parseISODate(session.date)
          const weight = session.topWeight ?? 0
          return {
            date: session.date,
            value: weight,
            tooltip: `${date ? formatMonthDay(date) : session.date}: top set ${formatMetric(weight)} kg · ${formatSets(session.sets)} · ${formatMetric(session.total)} ${unitLabel(selected.unit)}`,
          }
        })
      : selectedSessions.map((session) => {
          const date = parseISODate(session.date)
          return {
            date: session.date,
            value: session.total,
            tooltip: `${date ? formatMonthDay(date) : session.date}: ${formatMetric(session.total)} ${unitLabel(selected.unit)} · ${formatSets(session.sets)}`,
          }
        })
    : []
  const totalSets = selectedSessions.reduce((sum, session) => sum + session.sets, 0)
  const totalValue = selectedSessions.reduce((sum, session) => sum + session.total, 0)
  const topWeights = selectedSessions
    .map((session) => session.topWeight)
    .filter((weight): weight is number => weight !== null)
  const bestWeight = topWeights.length > 0 ? Math.max(...topWeights) : null
  const chartTitle = usesWeight
    ? `Top set weight (${selected?.weightMode ? weightModeLabel(selected.weightMode) : 'kg'})`
    : selected
      ? `Total ${unitLabel(selected.unit)} per session`
      : ''
  const chartAriaLabel = selected
    ? `${selected.name} ${usesWeight ? 'top set weight in kilograms' : `total ${unitLabel(selected.unit)}`}: ${chartPoints.map((point) => `${point.date} ${formatMetric(point.value)}`).join(', ')}`
    : ''

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <section className={CARD_CLASS} aria-labelledby="progress-body-weight-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
              <Scale className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="progress-body-weight-title"
                className="text-base font-bold tracking-tight text-slate-900 dark:text-white"
              >
                Body weight
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Daily check-in in kilograms
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Today
            </span>
            <BodyWeightInput
              value={bodyWeights[todayIso]}
              onSave={(weight) => onSaveBodyWeight(todayIso, weight)}
              ariaLabel="Today's body weight (kg)"
            />
          </div>
        </div>

        {latestWeight ? (
          <>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Latest
                </p>
                <p
                  className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
                  data-testid="latest-body-weight"
                >
                  {formatMetric(latestWeight.weight)}{' '}
                  <span className="text-sm font-semibold text-slate-400">kg</span>
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {(() => {
                    const date = parseISODate(latestWeight.date)
                    return date ? formatMonthDay(date) : latestWeight.date
                  })()}
                </p>
              </div>
              {entries.length > 1 && (
                <p
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  data-testid="body-weight-change"
                >
                  {latestDelta === 0
                    ? `No change since ${firstWeightDate ? formatMonthDay(firstWeightDate) : firstWeight.date}`
                    : `${latestDelta > 0 ? '+' : ''}${formatMetric(latestDelta)} kg since ${firstWeightDate ? formatMonthDay(firstWeightDate) : firstWeight.date}`}
                </p>
              )}
            </div>
            <div className="mt-3">
              <LineTrendChart
                points={bodyPoints}
                colorClass="text-indigo-500 dark:text-indigo-400"
                ariaLabel={`Body weight trend in kilograms: ${bodyPoints.map((point) => point.tooltip).join(', ')}`}
              />
            </div>
          </>
        ) : (
          <EmptyState>
            Log today's weight above or add it when saving a workout to start your trend.
          </EmptyState>
        )}
      </section>

      <section className={CARD_CLASS} aria-labelledby="progress-exercise-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300">
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="progress-exercise-title"
                className="text-base font-bold tracking-tight text-slate-900 dark:text-white"
              >
                Exercise progress
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Reps, sets, and top set weight
              </p>
            </div>
          </div>
          {selected && (
            <label className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Exercise
              <select
                value={selected.exerciseId}
                onChange={(event) => setSelectedId(event.target.value)}
                aria-label="Progress exercise"
                className="max-w-[190px] rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold normal-case tracking-normal text-slate-700 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20"
              >
                {exercises.map((exercise) => (
                  <option key={exercise.exerciseId} value={exercise.exerciseId}>
                    {exercise.name}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        {selected ? (
          <>
            <div
              className={`mt-5 grid grid-cols-2 gap-2 ${
                selected.weightMode ? 'sm:grid-cols-4' : 'sm:grid-cols-3'
              }`}
            >
              <Stat label="Sessions" value={formatMetric(selectedSessions.length)} />
              <Stat label="Sets" value={formatMetric(totalSets)} />
              <Stat
                label={`Total ${unitLabel(selected.unit)}`}
                value={formatMetric(totalValue)}
              />
              {selected.weightMode && (
                <Stat
                  label="Best top weight"
                  value={bestWeight === null ? '—' : `${formatMetric(bestWeight)} kg`}
                  hint={selected.weightMode === 'per-hand' ? 'per hand' : 'total'}
                />
              )}
            </div>

            {chartPoints.length > 0 ? (
              <div className="mt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {chartTitle}
                  </p>
                  {selected.weightMode && !usesWeight && (
                    <p className="text-[11px] text-slate-400">No weights recorded yet</p>
                  )}
                </div>
                <LineTrendChart
                  points={chartPoints}
                  colorClass="text-amber-500 dark:text-amber-400"
                  ariaLabel={chartAriaLabel}
                />
              </div>
            ) : (
              <EmptyState>No completed sets logged for this exercise yet.</EmptyState>
            )}

            {selectedSessions.length > 0 && (
              <div className="mt-4">
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                  Recent sessions
                </h3>
                <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700/80">
                  {selectedSessions
                    .slice(-4)
                    .reverse()
                    .map((session) => {
                      const date = parseISODate(session.date)
                      return (
                        <li
                          key={session.date}
                          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3 py-2 text-xs"
                        >
                          <span className="font-semibold text-slate-600 dark:text-slate-300">
                            {date ? formatMonthDay(date) : session.date}
                          </span>
                          <span className="text-right tabular-nums text-slate-500 dark:text-slate-400">
                            {formatSets(session.sets)} · {formatMetric(session.total)}{' '}
                            {unitLabel(selected.unit)}
                            {selected.weightMode && session.topWeight !== null
                              ? ` · ${formatMetric(session.topWeight)} kg`
                              : ''}
                          </span>
                        </li>
                      )
                    })}
                </ul>
              </div>
            )}
          </>
        ) : (
          <EmptyState>
            Log a strength, cardio, or recovery exercise to start tracking progress.
          </EmptyState>
        )}
      </section>

      <section className={`${CARD_CLASS} lg:col-span-2`} aria-labelledby="progress-weekly-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-300">
              <Activity className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="progress-weekly-title"
                className="text-base font-bold tracking-tight text-slate-900 dark:text-white"
              >
                Weekly activity
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Logged workout sessions by type · last 8 weeks
              </p>
            </div>
          </div>
          {currentWeek && (
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                This week
              </p>
              <p className="text-lg font-bold tabular-nums text-slate-900 dark:text-white">
                <span data-testid="weekly-total">{currentWeek.total}</span>{' '}
                <span className="text-xs font-semibold text-slate-400">
                  session{currentWeek.total === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          )}
        </div>

        {hasAnyActivity ? (
          <div className="mt-4">
            <WeeklyActivityChart weeks={weeks} />
          </div>
        ) : (
          <EmptyState>
            Log a workout or recovery session to see your weekly activity bars.
          </EmptyState>
        )}
      </section>
    </div>
  )
}
