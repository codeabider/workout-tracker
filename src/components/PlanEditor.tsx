import { useState } from 'react'
import { Check, Minus, Plus } from 'lucide-react'
import { EXERCISES } from '../data/exercises'
import { unitTitle } from '../lib/format'
import { primaryBtn } from '../lib/ui'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import type { DayPlan, DayType } from '../types'

type Drafts = Record<DayType, Record<string, number>>

const MIN_SETS = 1
const MAX_SETS = 10
const DEFAULT_SETS = 3

function initialDrafts(plan?: DayPlan): Drafts {
  const drafts: Drafts = { strength: {}, cardio: {}, recovery: {} }
  if (plan) {
    for (const item of plan.items) {
      drafts[plan.type][item.exerciseId] = item.sets
    }
  }
  return drafts
}

interface PlanEditorProps {
  plan?: DayPlan
  onSave: (plan: DayPlan) => void
}

export function PlanEditor({ plan, onSave }: PlanEditorProps) {
  const [type, setType] = useState<DayType>(plan?.type ?? 'strength')
  const [drafts, setDrafts] = useState<Drafts>(() => initialDrafts(plan))

  const draft = drafts[type]
  const exercises = EXERCISES[type]

  function toggle(exerciseId: string) {
    setDrafts((prev) => {
      const nextType = { ...prev[type] }
      if (exerciseId in nextType) delete nextType[exerciseId]
      else nextType[exerciseId] = DEFAULT_SETS
      return { ...prev, [type]: nextType }
    })
  }

  function changeSets(exerciseId: string, delta: number) {
    setDrafts((prev) => {
      const current = prev[type][exerciseId]
      if (current === undefined) return prev
      const next = Math.min(MAX_SETS, Math.max(MIN_SETS, current + delta))
      return { ...prev, [type]: { ...prev[type], [exerciseId]: next } }
    })
  }

  const items = exercises
    .filter((exercise) => exercise.id in draft)
    .map((exercise) => ({ exerciseId: exercise.id, sets: draft[exercise.id] }))
  const totalSets = items.reduce((sum, item) => sum + item.sets, 0)

  function save() {
    if (items.length === 0) return
    onSave({ type, items })
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Workout type</p>
      <div className="mt-2 grid grid-cols-3 gap-2">
        {DAY_TYPES.map((option) => {
          const meta = TYPE_META[option]
          const Icon = meta.Icon
          const active = option === type
          return (
            <button
              key={option}
              type="button"
              aria-pressed={active}
              onClick={() => setType(option)}
              className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 px-2 py-2.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 sm:flex-row sm:gap-2 sm:text-sm ${
                active
                  ? meta.active
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {meta.label}
            </button>
          )
        })}
      </div>

      <div className="mt-5 flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Exercises</p>
        <p className="text-xs text-slate-400">Select exercises, then adjust sets</p>
      </div>

      <div className="mt-2 space-y-2">
        {exercises.map((exercise) => {
          const selected = exercise.id in draft
          const sets = draft[exercise.id] ?? DEFAULT_SETS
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
                    {sets} sets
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
            : `${items.length} exercise${items.length === 1 ? '' : 's'} · ${totalSets} sets`}
        </p>
        <button type="button" onClick={save} disabled={items.length === 0} className={primaryBtn}>
          Save plan
        </button>
      </div>
    </div>
  )
}
