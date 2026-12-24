import { useState, type ReactNode } from 'react'
import { Activity, Scale, TrendingUp, Trophy } from 'lucide-react'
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
import { personalRecords } from '../lib/progression'
import { TYPE_META } from '../lib/typeMeta'
import type { WorkoutLog } from '../types'
import { BodyWeightInput } from './BodyWeightInput'
import { LineTrendChart, WeeklyActivityChart, type TrendPoint } from './ProgressCharts'

interface ProgressViewProps {
  bodyWeights: Record<string, number>
  logs: Record<string, WorkoutLog>
  onSaveBodyWeight: (iso: string, weight: number | null) => void
}

const CARD_CLASS =
  'min-w-0 rounded-[28px] border border-line/70 bg-surface p-5 shadow-card sm:p-6'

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
    <p className="mt-5 rounded-[20px] border border-dashed border-line-strong px-4 py-8 text-center text-[13px] leading-relaxed text-ink-3">
      {children}
    </p>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-[18px] bg-surface-2 px-3.5 py-3">
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ink-3">{label}</p>
      <p className="mt-1 text-[22px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
        {value}
      </p>
      {hint && <p className="mt-1 text-[10px] font-medium text-ink-3">{hint}</p>}
    </div>
  )
}

export function ProgressView({ bodyWeights, logs, onSaveBodyWeight }: ProgressViewProps) {
  const [today] = useState(() => new Date())
  const todayIso = toISO(today)
  const entries = bodyWeightEntries(bodyWeights)
  const exercises = exerciseProgress(logs)
  const weeks = weeklyActivity(logs, today, 8)
  const records = personalRecords(logs)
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
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
      <section className={CARD_CLASS} aria-labelledby="progress-body-weight-title">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-white shadow-[0_10px_20px_-10px_rgba(255,90,31,0.75)]">
              <Scale className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-body-weight-title"
                className="text-[17px] font-bold tracking-[-0.02em] text-ink"
              >
                Body weight
              </h2>
              <p className="text-xs text-ink-3">Daily check-in in kilograms</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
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
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                  Latest
                </p>
                <p
                  className="mt-1.5 flex items-baseline gap-1.5 text-[40px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink sm:text-[44px]"
                  data-testid="latest-body-weight"
                >
                  {formatMetric(latestWeight.weight)}
                  <span className="text-[15px] font-semibold tracking-normal text-ink-3">kg</span>
                </p>
                <p className="mt-2 text-xs font-medium text-ink-3">
                  {(() => {
                    const date = parseISODate(latestWeight.date)
                    return date ? formatMonthDay(date) : latestWeight.date
                  })()}
                </p>
              </div>
              {entries.length > 1 && (
                <p
                  className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold tabular-nums text-ink-2"
                  data-testid="body-weight-change"
                >
                  {latestDelta === 0
                    ? `No change since ${firstWeightDate ? formatMonthDay(firstWeightDate) : firstWeight.date}`
                    : `${latestDelta > 0 ? '+' : ''}${formatMetric(latestDelta)} kg since ${firstWeightDate ? formatMonthDay(firstWeightDate) : firstWeight.date}`}
                </p>
              )}
            </div>
            <div className="mt-5">
              <LineTrendChart
                points={bodyPoints}
                colorClass="text-[#ff375f] dark:text-[#ff6b8a]"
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
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400">
            <TrendingUp className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h2
              id="progress-exercise-title"
              className="text-[17px] font-bold tracking-[-0.02em] text-ink"
            >
              Exercise progress
            </h2>
            <p className="text-xs text-ink-3">Reps, sets, and top set weight</p>
          </div>
        </div>

        {selected ? (
          <>
            <label className="mt-4 flex w-full items-center gap-2.5">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                Exercise
              </span>
              <select
                value={selected.exerciseId}
                onChange={(event) => setSelectedId(event.target.value)}
                aria-label="Progress exercise"
                className="min-w-0 flex-1 truncate rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ink outline-none transition focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5"
              >
                {exercises.map((exercise) => (
                  <option key={exercise.exerciseId} value={exercise.exerciseId}>
                    {exercise.name}
                  </option>
                ))}
              </select>
            </label>

            <div
              className={`mt-4 grid grid-cols-2 gap-2.5 ${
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
              <div className="mt-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink-2">{chartTitle}</p>
                  {selected.weightMode && !usesWeight && (
                    <p className="text-[11px] text-ink-3">No weights recorded yet</p>
                  )}
                </div>
                <div className="mt-2">
                  <LineTrendChart
                    points={chartPoints}
                    colorClass={
                      usesWeight
                        ? 'text-[#ff9500] dark:text-[#ffb340]'
                        : 'text-[#0a84ff] dark:text-[#4da3ff]'
                    }
                    ariaLabel={chartAriaLabel}
                  />
                </div>
              </div>
            ) : (
              <EmptyState>No completed sets logged for this exercise yet.</EmptyState>
            )}

            {selectedSessions.length > 0 && (
              <div className="mt-5">
                <h3 className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                  Recent sessions
                </h3>
                <ul className="mt-2.5 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface-2/50 ring-1 ring-line/60">
                  {selectedSessions
                    .slice(-4)
                    .reverse()
                    .map((session) => {
                      const date = parseISODate(session.date)
                      return (
                        <li
                          key={session.date}
                          className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-semibold text-ink">
                            {date ? formatMonthDay(date) : session.date}
                          </span>
                          <span className="text-right tabular-nums text-ink-2">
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
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-400">
              <Activity className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-weekly-title"
                className="text-[17px] font-bold tracking-[-0.02em] text-ink"
              >
                Weekly activity
              </h2>
              <p className="text-xs text-ink-3">
                Logged workout sessions by type · last 8 weeks
              </p>
            </div>
          </div>
          {currentWeek && (
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                This week
              </p>
              <p className="mt-1.5 text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
                <span data-testid="weekly-total">{currentWeek.total}</span>{' '}
                <span className="text-xs font-semibold tracking-normal text-ink-3">
                  session{currentWeek.total === 1 ? '' : 's'}
                </span>
              </p>
            </div>
          )}
        </div>

        {hasAnyActivity ? (
          <div className="mt-5">
            <WeeklyActivityChart weeks={weeks} />
          </div>
        ) : (
          <EmptyState>
            Log a workout or recovery session to see your weekly activity bars.
          </EmptyState>
        )}
      </section>

      <section className={`${CARD_CLASS} lg:col-span-2`} aria-labelledby="progress-records-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400">
              <Trophy className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-records-title"
                className="text-[17px] font-bold tracking-[-0.02em] text-ink"
              >
                Personal records
              </h2>
              <p className="text-xs text-ink-3">
                Best top weight or reps per exercise · newest first
              </p>
            </div>
          </div>
          {records.length > 0 && (
            <p className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold tabular-nums text-ink-2">
              {records.length} record{records.length === 1 ? '' : 's'}
            </p>
          )}
        </div>

        {records.length > 0 ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {records.map((record) => {
              const date = parseISODate(record.date)
              const meta = TYPE_META[record.type]
              return (
                <li
                  key={record.exerciseId}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-surface-2/60 px-3.5 py-3 ring-1 ring-line/60"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold text-ink">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                      {record.exerciseName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] font-medium text-ink-3">
                      {meta.label} · {record.prDates.length} PR
                      {record.prDates.length === 1 ? '' : 's'} ·{' '}
                      {date ? formatMonthDay(date) : record.date}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="text-[15px] font-bold leading-none tabular-nums tracking-[-0.02em] text-ink">
                      {record.kind === 'weight'
                        ? `${formatMetric(record.value)} kg`
                        : `${formatMetric(record.value)} reps`}
                    </p>
                    <p className="mt-1 text-[10px] font-semibold text-ink-3">
                      {record.kind === 'weight'
                        ? [
                            record.reps !== null ? `${record.reps} reps` : null,
                            record.weightMode
                              ? weightModeLabel(record.weightMode).replace('kg ', '')
                              : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : 'best set'}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        ) : (
          <EmptyState>
            Log a weighted or rep-based exercise to set your first personal record.
          </EmptyState>
        )}
      </section>
    </div>
  )
}
