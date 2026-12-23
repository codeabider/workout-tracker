import { useState } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { EXERCISES, getExercise } from '../data/exercises'
import { formatSets, unitTitle } from '../lib/format'
import { primaryBtn } from '../lib/ui'
import type { DayType, PlanItem } from '../types'

const MIN_SETS = 1
const MAX_SETS = 10
const DEFAULT_REP_SETS = 3
const DEFAULT_TIMED_SETS = 1

function defaultSetsFor(exerciseId: string): number {
  return getExercise(exerciseId)?.unit === 'reps' ? DEFAULT_REP_SETS : DEFAULT_TIMED_SETS
}

function initialDraft(items: PlanItem[]): Record<string, number> {
  const draft: Record<string, number> = {}
  for (const item of items) {
    draft[item.exerciseId] = item.sets
  }
  return draft
}

interface PlanEditorProps {
  type: DayType
  items: PlanItem[]
  onSave: (items: PlanItem[]) => void
}

export function PlanEditor({ type, items: savedItems, onSave }: PlanEditorProps) {
  const [draft, setDraft] = useState<Record<string, number>>(() => initialDraft(savedItems))
  const exercises = EXERCISES[type]

  function toggle(exerciseId: string) {
    setDraft((prev) => {
      const next = { ...prev }
      if (exerciseId in next) delete next[exerciseId]
      else next[exerciseId] = defaultSetsFor(exerciseId)
      return next
    })
  }

  function changeSets(exerciseId: string, delta: number) {
    setDraft((prev) => {
      const current = prev[exerciseId]
      if (current === undefined) return prev
      const next = Math.min(MAX_SETS, Math.max(MIN_SETS, current + delta))
      return { ...prev, [exerciseId]: next }
    })
  }

  const items = exercises
    .filter((exercise) => exercise.id in draft)
    .map((exercise) => ({ exerciseId: exercise.id, sets: draft[exercise.id] }))
  const totalSets = items.reduce((sum, item) => sum + item.sets, 0)

  function save() {
    if (items.length === 0) return
    onSave(items)
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Exercises</p>
        <p className="text-xs text-slate-400">Select exercises, then adjust sets</p>
      </div>

      <div className="mt-2 space-y-2">
        {exercises.map((exercise) => {
          const selected = exercise.id in draft
          const sets = draft[exercise.id] ?? defaultSetsFor(exercise.id)
          return (
            <div
              key={exercise.id}
              className={`flex items-center justify-between gap-3 rounded-xl border-2 px-3 py-2.5 transition ${
                selected
                  ? 'border-indigo-500 bg-indigo-50/50 dark:border-indigo-400 dark:bg-indigo-500/10'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600'
              }`}
            >
              <button
                type="button"
                onClick={() => toggle(exercise.id)}
                aria-pressed={selected}
                className="flex min-w-0 flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${
                    selected
                      ? 'border-indigo-600 bg-indigo-600 text-white dark:border-indigo-500 dark:bg-indigo-500'
                      : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {exercise.name}
                  </span>
                  <span className="block text-[11px] text-slate-400">
                    {unitTitle(exercise.unit)}
                  </span>
                </span>
              </button>

              {selected && (
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => changeSets(exercise.id, -1)}
                    disabled={sets <= MIN_SETS}
                    aria-label={`Remove a set from ${exercise.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-14 text-center text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                    {formatSets(sets)}
                  </span>
                  <button
                    type="button"
                    onClick={() => changeSets(exercise.id, 1)}
                    disabled={sets >= MAX_SETS}
                    aria-label={`Add a set to ${exercise.name}`}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {items.length === 0
            ? 'Select at least one exercise'
            : `${items.length} exercise${items.length === 1 ? '' : 's'} · ${formatSets(totalSets)}`}
        </p>
        <button type="button" onClick={save} disabled={items.length === 0} className={primaryBtn}>
          Save plan
        </button>
      </div>
    </div>
  )
}
