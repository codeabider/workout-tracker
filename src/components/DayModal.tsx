import { useEffect, useState } from 'react'
import { Check, ListChecks, Pencil, Trash2, X } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { formatDateLong, toISO } from '../lib/date'
import { unitLabel } from '../lib/format'
import { dangerBtn, primaryBtn } from '../lib/ui'
import type { DayPlan, DayTab, ExerciseResult, WorkoutLog } from '../types'
import { PlanEditor } from './PlanEditor'
import { TypeBadge } from './TypeBadge'

interface DayModalProps {
  date: Date
  initialTab?: DayTab
  plan?: DayPlan
  log?: WorkoutLog
  onSavePlan: (plan: DayPlan) => void
  onSaveLog: (log: WorkoutLog) => void
  onDeleteLog: () => void
  onClose: () => void
}

export function DayModal({
  date,
  initialTab = 'auto',
  plan,
  log,
  onSavePlan,
  onSaveLog,
  onDeleteLog,
  onClose,
}: DayModalProps) {
  const hasPlanItems = Boolean(plan && plan.items.length > 0)
  const [tab, setTab] = useState<'track' | 'plan'>(() => {
    if (!hasPlanItems) return 'plan'
    return initialTab === 'plan' ? 'plan' : 'track'
  })

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [])

  const showTrack = hasPlanItems && tab === 'track' && plan

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-sm dark:bg-black/70"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Workout for ${formatDateLong(date)}`}
        className="relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/50 sm:max-h-[85vh] sm:max-w-2xl sm:rounded-3xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 pb-4 pt-5 dark:border-slate-800 sm:px-6">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
              Workout day
            </p>
            <h2 className="mt-0.5 truncate text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
              {formatDateLong(date)}
            </h2>
            {plan && (
              <div className="mt-1.5 flex items-center gap-2.5">
                <TypeBadge type={plan.type} />
                {log && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    <Check className="h-3.5 w-3.5" strokeWidth={3} /> Logged
                  </span>
                )}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {hasPlanItems && (
          <div className="px-5 pt-4 sm:px-6">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setTab('track')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  tab === 'track'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <ListChecks className="h-4 w-4" /> Track
              </button>
              <button
                type="button"
                onClick={() => setTab('plan')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
                  tab === 'plan'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Pencil className="h-4 w-4" /> Edit plan
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {showTrack ? (
            <TrackPanel
              key={JSON.stringify(plan)}
              date={date}
              plan={plan}
              log={log}
              onSaveLog={onSaveLog}
              onDeleteLog={onDeleteLog}
            />
          ) : (
            <>
              {!hasPlanItems && (
                <p className="mb-4 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                  Pick the exercises and sets you plan to do for this day. You can start logging right after.
                </p>
              )}
              <PlanEditor
                plan={plan}
                onSave={(nextPlan) => {
                  onSavePlan(nextPlan)
                  setTab('track')
                }}
              />
            </>
          )}
        </div>
      </div>
    </div>
  )
}

interface TrackPanelProps {
  date: Date
  plan: DayPlan
  log?: WorkoutLog
  onSaveLog: (log: WorkoutLog) => void
  onDeleteLog: () => void
}

function buildInitialValues(plan: DayPlan, log?: WorkoutLog): Record<string, string[]> {
  const values: Record<string, string[]> = {}
  for (const item of plan.items) {
    const saved = log?.results.find((result) => result.exerciseId === item.exerciseId)
    const cells: string[] = []
    for (let index = 0; index < item.sets; index += 1) {
      const value = saved?.values[index]
      cells.push(value === null || value === undefined ? '' : String(value))
    }
    values[item.exerciseId] = cells
  }
  return values
}

function TrackPanel({ date, plan, log, onSaveLog, onDeleteLog }: TrackPanelProps) {
  const [values, setValues] = useState<Record<string, string[]>>(() => buildInitialValues(plan, log))
  const maxSets = Math.max(1, ...plan.items.map((item) => item.sets))
  const setColumns = Array.from({ length: maxSets }, (_, index) => index)
  const hasAnyValue = Object.values(values).some((cells) => cells.some((cell) => cell !== ''))

  function updateValue(exerciseId: string, setIndex: number, raw: string) {
    const digits = raw.replace(/\D/g, '').slice(0, 4)
    setValues((prev) => {
      const nextCells = [...(prev[exerciseId] ?? [])]
      nextCells[setIndex] = digits
      return { ...prev, [exerciseId]: nextCells }
    })
  }

  function save() {
    const results: ExerciseResult[] = plan.items.map((item) => {
      const definition = getExercise(item.exerciseId)
      const cells = values[item.exerciseId] ?? []
      const parsed: (number | null)[] = Array.from({ length: item.sets }, (_, index) => {
        const raw = cells[index]
        if (raw === undefined || raw === '') return null
        const parsedNumber = Number(raw)
        return Number.isFinite(parsedNumber) ? parsedNumber : null
      })
      return {
        exerciseId: item.exerciseId,
        exerciseName: definition?.name ?? item.exerciseId,
        unit: definition?.unit ?? 'reps',
        values: parsed,
      }
    })
    onSaveLog({
      date: toISO(date),
      dayType: plan.type,
      results,
      savedAt: new Date().toISOString(),
    })
  }

  return (
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Enter what you completed for each set. Leave any set blank to skip it.
      </p>

      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700/80">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <th className="whitespace-nowrap px-3 py-2.5 text-left sm:px-4">Exercise</th>
              {setColumns.map((column) => (
                <th key={column} className="min-w-[68px] px-2 py-2.5 text-center">
                  Set {column + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {plan.items.map((item) => {
              const definition = getExercise(item.exerciseId)
              const name = definition?.name ?? item.exerciseId
              const unit = definition?.unit ?? 'reps'
              const cells = values[item.exerciseId] ?? []
              return (
                <tr key={item.exerciseId} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-3 py-2.5 sm:px-4">
                    <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {name}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {unitLabel(unit)}
                    </span>
                  </td>
                  {setColumns.map((column) => (
                    <td key={column} className="px-1.5 py-2 text-center sm:px-2">
                      {column < item.sets ? (
                        <input
                          value={cells[column] ?? ''}
                          onChange={(event) => updateValue(item.exerciseId, column, event.target.value)}
                          inputMode="numeric"
                          autoComplete="off"
                          placeholder="–"
                          aria-label={`${name} set ${column + 1}`}
                          className="mx-auto block h-9 w-14 rounded-xl border border-slate-200 bg-white text-center text-sm font-semibold text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20"
                        />
                      ) : (
                        <span className="text-slate-200 dark:text-slate-700">—</span>
                      )}
                    </td>
                  ))}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          {log && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Delete this log?')) onDeleteLog()
              }}
              className={dangerBtn}
            >
              <Trash2 className="h-4 w-4" /> Delete log
            </button>
          )}
        </div>
        <button type="button" onClick={save} disabled={!hasAnyValue} className={primaryBtn}>
          <Check className="h-4 w-4" strokeWidth={3} /> Save log
        </button>
      </div>
    </div>
  )
}
