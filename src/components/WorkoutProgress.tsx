import { useMemo, useState, type ReactNode } from 'react'
import { Activity, TrendingUp, Trophy } from 'lucide-react'
import { formatMonthDay, formatPointDate, parseISODate } from '../lib/date'
import {
  formatMetric,
  formatSets,
  unitLabel,
  weightModeLabel,
} from '../lib/format'
import {
  activityHistory,
  exerciseProgress,
  workoutRangeSummary,
  type ExerciseProgress,
} from '../lib/progress'
import { personalRecords } from '../lib/progression'
import {
  filterByHistoryRange,
  formatHistoryRangeLabel,
  rangeUnitStepLabel,
  type HistoryRange,
} from '../lib/range'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import type { DayType, WorkoutLog } from '../types'
import {
  ActivityBarsChart,
  DonutChart,
  LineTrendChart,
  WeekdayActivityChart,
  type DonutSegment,
  type TrendPoint,
} from './ProgressCharts'

interface WorkoutProgressProps {
  logs: Record<string, WorkoutLog>
  range: HistoryRange
}

const CARD_CLASS =
  'min-w-0 rounded-[28px] border border-line/70 bg-surface p-5 shadow-card sm:p-6'

const TYPE_CHART_COLOR: Record<DayType, { stroke: string; dot: string }> = {
  strength: { stroke: 'stroke-chart-strength', dot: 'bg-chart-strength' },
  cardio: { stroke: 'stroke-chart-cardio', dot: 'bg-chart-cardio' },
  recovery: { stroke: 'stroke-chart-recovery', dot: 'bg-chart-recovery' },
}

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
    <div className="min-w-0">
      <dt className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">{label}</dt>
      <dd className="mt-1 font-stat text-[26px] font-bold leading-none tracking-[-0.005em] tabular-nums text-ink">
        {value}
      </dd>
      {hint && <dd className="mt-1 text-[11px] font-medium text-ink-3">{hint}</dd>}
    </div>
  )
}

export function WorkoutProgress({ logs, range }: WorkoutProgressProps) {
  const [today] = useState(() => new Date())
  const exercises = useMemo(() => exerciseProgress(logs), [logs])
  const records = useMemo(() => personalRecords(logs), [logs])
  const buckets = useMemo(() => activityHistory(logs, today, range), [logs, today, range])
  const summary = useMemo(() => workoutRangeSummary(logs, today, range), [logs, today, range])
  const thisWeek = useMemo(
    () => activityHistory(logs, today, { unit: 'weeks', amount: 1 })[0],
    [logs, today],
  )
  const [selectedId, setSelectedId] = useState(() => defaultExerciseId(exercises))

  const rangeLabel = formatHistoryRangeLabel(range)
  const rangeLower = rangeLabel.toLowerCase()
  const stepLabel = rangeUnitStepLabel(range.unit)
  const selected = exercises.find((exercise) => exercise.exerciseId === selectedId) ?? exercises[0]
  const allTimeSessions = selected?.sessions ?? []
  const selectedSessions = filterByHistoryRange(allTimeSessions, range, today)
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
            tooltip: `${date ? formatPointDate(date) : session.date}: top set ${formatMetric(weight)} kg · ${formatSets(session.sets)} · ${formatMetric(session.total)} ${unitLabel(selected.unit)}`,
          }
        })
      : selectedSessions.map((session) => {
          const date = parseISODate(session.date)
          return {
            date: session.date,
            value: session.total,
            tooltip: `${date ? formatPointDate(date) : session.date}: ${formatMetric(session.total)} ${unitLabel(selected.unit)} · ${formatSets(session.sets)}`,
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
    ? `${selected.name} ${usesWeight ? 'top set weight in kilograms' : `total ${unitLabel(selected.unit)}`} · ${rangeLower}: ${chartPoints.map((point) => `${point.date} ${formatMetric(point.value)}`).join(', ')}`
    : ''

  const mixSegments: DonutSegment[] = DAY_TYPES.map((type) => ({
    key: type,
    label: TYPE_META[type].label,
    value: summary.byType[type],
    strokeClass: TYPE_CHART_COLOR[type].stroke,
  }))
  const mixAriaLabel = `Workout mix for ${rangeLower}: ${DAY_TYPES.map(
    (type) => `${TYPE_META[type].label} ${summary.byType[type]}`,
  ).join(', ')}`
  const activitySummary = buckets
    .filter((bucket) => bucket.total > 0)
    .map((bucket) => `${bucket.fullLabel}: ${bucket.total} session${bucket.total === 1 ? '' : 's'}`)
    .join(', ')
  const hasAnyLogs = summary.sessions > 0 || Object.values(logs).some((log) => log.sections.length > 0)
  const peakWeekday = summary.byWeekday.reduce(
    (best, day) => (day.count > best.count ? day : best),
    summary.byWeekday[0],
  )

  return (
    <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
      <section className={CARD_CLASS} aria-labelledby="progress-exercise-title">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-data-strength/10 text-data-strength">
            <TrendingUp className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h2
              id="progress-exercise-title"
              className="font-stat text-[20px] font-bold leading-none tracking-[-0.005em] text-ink"
            >
              Exercise progress
            </h2>
            <p className="text-xs text-ink-3">
              Reps, sets, and top set weight · {rangeLower}
            </p>
          </div>
        </div>

        {selected ? (
          <>
            <label className="mt-4 flex w-full items-center gap-2.5">
              <span className="shrink-0 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                Exercise
              </span>
              <select
                value={selected.exerciseId}
                onChange={(event) => setSelectedId(event.target.value)}
                aria-label="Progress exercise"
                className="min-h-10 min-w-0 flex-1 truncate rounded-full border border-line bg-surface-2 px-3.5 py-2.5 text-[13px] font-semibold text-ink outline-none transition focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5"
              >
                {exercises.map((exercise) => (
                  <option key={exercise.exerciseId} value={exercise.exerciseId}>
                    {exercise.name}
                  </option>
                ))}
              </select>
            </label>

            {selectedSessions.length > 0 ? (
              <>
                <dl
                  className={`mt-4 grid grid-cols-2 gap-x-4 gap-y-3.5 rounded-[20px] bg-surface-2/60 px-4 py-3.5 ${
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
                </dl>

                {chartPoints.length > 0 ? (
                  <div className="mt-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-ink-2">{chartTitle}</p>
                      {selected.weightMode && !usesWeight && (
                        <p className="text-xs text-ink-3">No weights recorded yet</p>
                      )}
                    </div>
                    <div className="mt-2">
                      <LineTrendChart
                        points={chartPoints}
                        colorClass={usesWeight ? 'text-chart-strength' : 'text-chart-cardio'}
                        ariaLabel={chartAriaLabel}
                      />
                    </div>
                  </div>
                ) : null}

                <div className="mt-5">
                  <h3 className="text-xs font-bold uppercase tracking-[0.1em] text-ink-3">
                    Recent sessions
                  </h3>
                  <ul className="mt-1 divide-y divide-line/60 border-y border-line/60">
                    {selectedSessions
                      .slice(-4)
                      .reverse()
                      .map((session) => {
                        const date = parseISODate(session.date)
                        return (
                          <li
                            key={session.date}
                            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2.5 text-xs"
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
              </>
            ) : allTimeSessions.length > 0 ? (
              <EmptyState>
                No completed sets for {selected.name} in {rangeLower}. Choose a wider history range
                to see older sessions.
              </EmptyState>
            ) : (
              <EmptyState>No completed sets logged for this exercise yet.</EmptyState>
            )}
          </>
        ) : (
          <EmptyState>
            Log a strength, cardio, or recovery exercise to start tracking progress.
          </EmptyState>
        )}
      </section>

      <section className={CARD_CLASS} aria-labelledby="progress-mix-title">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-data-cardio/10 text-data-cardio">
            <Activity className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h2
              id="progress-mix-title"
              className="font-stat text-[20px] font-bold leading-none tracking-[-0.005em] text-ink"
            >
              Workout mix
            </h2>
            <p className="text-xs text-ink-3">
              Sessions by type · {rangeLabel}
              {summary.avgPerWeek !== null
                ? ` · ${formatMetric(summary.avgPerWeek)}/week`
                : ''}
            </p>
          </div>
        </div>

        {summary.sessions > 0 ? (
          <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-center sm:gap-6">
            <DonutChart
              segments={mixSegments}
              centerValue={formatMetric(summary.sessions)}
              centerLabel={summary.sessions === 1 ? 'session' : 'sessions'}
              ariaLabel={mixAriaLabel}
            />
            <div className="min-w-0 flex-1 space-y-4">
              <ul className="space-y-2.5">
                {DAY_TYPES.map((type) => {
                  const count = summary.byType[type]
                  const pct =
                    summary.sessions > 0 ? Math.round((count / summary.sessions) * 100) : 0
                  return (
                    <li
                      key={type}
                      className="flex items-center justify-between gap-3 text-xs"
                    >
                      <span className="inline-flex min-w-0 items-center gap-2 font-semibold text-ink">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${TYPE_CHART_COLOR[type].dot}`} />
                        {TYPE_META[type].label}
                      </span>
                      <span className="shrink-0 tabular-nums text-ink-2">
                        <span className="font-semibold text-ink">{formatMetric(count)}</span>{' '}
                        session{count === 1 ? '' : 's'} · {pct}%
                      </span>
                    </li>
                  )
                })}
              </ul>
              <div className="grid grid-cols-3 gap-3 border-t border-line/60 pt-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                    Active days
                  </p>
                  <p className="mt-1 text-lg font-bold leading-none tabular-nums text-ink">
                    {summary.activeDays}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                    Sets
                  </p>
                  <p className="mt-1 text-lg font-bold leading-none tabular-nums text-ink">
                    {formatMetric(summary.sets)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                    Streak
                  </p>
                  <p className="mt-1 text-lg font-bold leading-none tabular-nums text-ink">
                    {summary.currentStreak}d
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <EmptyState>
            {hasAnyLogs
              ? `No workout sessions in ${rangeLower}. Choose a wider history range.`
              : 'Log a workout or recovery session to see your workout mix.'}
          </EmptyState>
        )}
      </section>

      <section className={`${CARD_CLASS} lg:col-span-2`} aria-labelledby="progress-activity-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-data-recovery/10 text-data-recovery">
              <Activity className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-activity-title"
                className="font-stat text-[20px] font-bold leading-none tracking-[-0.005em] text-ink"
              >
                Activity over time
              </h2>
              <p className="text-xs text-ink-3">
                Logged workout sessions by type · {rangeLabel}, {stepLabel}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
              This week
            </p>
            <p className="mt-1.5 font-stat text-[30px] font-bold leading-none tracking-[-0.005em] tabular-nums text-ink">
              <span data-testid="weekly-total">{thisWeek?.total ?? 0}</span>{' '}
              <span className="text-xs font-semibold tracking-normal text-ink-3">
                session{(thisWeek?.total ?? 0) === 1 ? '' : 's'}
              </span>
            </p>
          </div>
        </div>

        {activitySummary ? (
          <div className="mt-5">
            <ActivityBarsChart buckets={buckets} />
          </div>
        ) : (
          <EmptyState>
            {hasAnyLogs
              ? `No workout sessions in ${rangeLower}. Choose a wider history range or another unit to see older activity.`
              : 'Log a workout or recovery session to see your activity chart.'}
          </EmptyState>
        )}
      </section>

      <section className={`${CARD_CLASS} lg:col-span-2`} aria-labelledby="progress-weekday-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-data-bodyfat/10 text-data-bodyfat">
              <Activity className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-weekday-title"
                className="font-stat text-[20px] font-bold leading-none tracking-[-0.005em] text-ink"
              >
                Training days by weekday
              </h2>
              <p className="text-xs text-ink-3">
                Active days per weekday · {rangeLabel}
              </p>
            </div>
          </div>
          {summary.activeDays > 0 && peakWeekday && peakWeekday.count > 0 && (
            <p className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold tabular-nums text-ink-2">
              Most active: {peakWeekday.label} · {peakWeekday.count}{' '}
              day{peakWeekday.count === 1 ? '' : 's'}
            </p>
          )}
        </div>

        {summary.activeDays > 0 ? (
          <div className="mt-5">
            <WeekdayActivityChart days={summary.byWeekday} />
          </div>
        ) : (
          <EmptyState>
            {hasAnyLogs
              ? `No active days in ${rangeLower}. Choose a wider range to compare weekdays.`
              : 'Log workouts on different days to see your weekday consistency.'}
          </EmptyState>
        )}
      </section>

      <section className={`${CARD_CLASS} lg:col-span-2`} aria-labelledby="progress-records-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-data-strength/10 text-data-strength">
              <Trophy className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-records-title"
                className="font-stat text-[20px] font-bold leading-none tracking-[-0.005em] text-ink"
              >
                Personal records
              </h2>
              <p className="text-xs text-ink-3">
                All-time best top weight or reps per exercise · newest first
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
          <ul className="mt-3 grid gap-0 sm:grid-cols-2 sm:gap-x-6">
            {records.map((record) => {
              const date = parseISODate(record.date)
              const meta = TYPE_META[record.type]
              return (
                <li
                  key={record.exerciseId}
                  className="flex items-center justify-between gap-3 border-b border-line/60 py-3"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold text-ink">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${meta.dot}`} />
                      {record.exerciseName}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-ink-3">
                      {meta.label} · {record.prDates.length} PR
                      {record.prDates.length === 1 ? '' : 's'} ·{' '}
                      {date ? formatMonthDay(date) : record.date}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-stat text-[17px] font-bold leading-none tabular-nums tracking-[-0.005em] text-ink">
                      {record.kind === 'weight'
                        ? `${formatMetric(record.value)} kg`
                        : `${formatMetric(record.value)} reps`}
                    </p>
                    <p className="mt-1 text-[11px] font-semibold text-ink-3">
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
