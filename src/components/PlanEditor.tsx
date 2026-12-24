import { useState } from 'react'
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Check, GripVertical, Minus, Plus } from 'lucide-react'
import { EXERCISES, getExercise } from '../data/exercises'
import { formatSets, unitTitle } from '../lib/format'
import { primaryBtn } from '../lib/ui'
import type { DayType, ExerciseDef, PlanItem } from '../types'

const MIN_SETS = 1
const MAX_SETS = 10
const DEFAULT_REP_SETS = 3
const DEFAULT_TIMED_SETS = 1

function defaultSetsFor(exerciseId: string): number {
  return getExercise(exerciseId)?.unit === 'reps' ? DEFAULT_REP_SETS : DEFAULT_TIMED_SETS
}

function clampSets(sets: number): number {
  return Math.min(MAX_SETS, Math.max(MIN_SETS, sets))
}

function initialItems(type: DayType, savedItems: PlanItem[]): PlanItem[] {
  const validIds = new Set(EXERCISES[type].map((exercise) => exercise.id))
  const seen = new Set<string>()
  const items: PlanItem[] = []
  for (const item of savedItems) {
    if (!validIds.has(item.exerciseId) || seen.has(item.exerciseId)) continue
    seen.add(item.exerciseId)
    items.push({ exerciseId: item.exerciseId, sets: clampSets(item.sets) })
  }
  return items
}

const stepBtn =
  'flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:opacity-30 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'

interface ExerciseToggleProps {
  exercise: ExerciseDef
  selected: boolean
  onToggle: () => void
}

function ExerciseToggle({ exercise, selected, onToggle }: ExerciseToggleProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={selected}
      className="flex min-w-[100px] flex-1 items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900"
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
        <span className="block text-[11px] text-slate-400">{unitTitle(exercise.unit)}</span>
      </span>
    </button>
  )
}

interface SortablePlanRowProps {
  item: PlanItem
  onToggle: () => void
  onChangeSets: (delta: number) => void
}

function SortablePlanRow({ item, onToggle, onChangeSets }: SortablePlanRowProps) {
  const exercise = getExercise(item.exerciseId)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.exerciseId,
  })

  if (!exercise) return null

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`relative flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-indigo-500 bg-indigo-50/50 px-2.5 py-2.5 transition-shadow dark:border-indigo-400 dark:bg-indigo-500/10 ${
        isDragging ? 'z-10 shadow-lg shadow-indigo-600/20 dark:shadow-black/50' : ''
      }`}
    >
      <div className="flex min-w-0 flex-1 items-center gap-1.5">
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label={`Reorder ${exercise.name}`}
          className="flex h-8 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded-lg text-slate-400 transition hover:bg-white hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 active:cursor-grabbing dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <GripVertical className="h-4 w-4" />
        </button>
        <ExerciseToggle exercise={exercise} selected onToggle={onToggle} />
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onChangeSets(-1)}
          disabled={item.sets <= MIN_SETS}
          aria-label={`Remove a set from ${exercise.name}`}
          className={stepBtn}
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-14 text-center text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
          {formatSets(item.sets)}
        </span>
        <button
          type="button"
          onClick={() => onChangeSets(1)}
          disabled={item.sets >= MAX_SETS}
          aria-label={`Add a set to ${exercise.name}`}
          className={stepBtn}
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

interface PlanEditorProps {
  type: DayType
  items: PlanItem[]
  onSave: (items: PlanItem[]) => void
}

export function PlanEditor({ type, items: savedItems, onSave }: PlanEditorProps) {
  const [items, setItems] = useState<PlanItem[]>(() => initialItems(type, savedItems))
  const exercises = EXERCISES[type]
  const selectedIds = new Set(items.map((item) => item.exerciseId))
  const available = exercises.filter((exercise) => !selectedIds.has(exercise.id))

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function toggle(exerciseId: string) {
    setItems((prev) =>
      prev.some((item) => item.exerciseId === exerciseId)
        ? prev.filter((item) => item.exerciseId !== exerciseId)
        : [...prev, { exerciseId, sets: defaultSetsFor(exerciseId) }],
    )
  }

  function changeSets(exerciseId: string, delta: number) {
    setItems((prev) =>
      prev.map((item) =>
        item.exerciseId === exerciseId ? { ...item, sets: clampSets(item.sets + delta) } : item,
      ),
    )
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    setItems((prev) => {
      const oldIndex = prev.findIndex((item) => item.exerciseId === active.id)
      const newIndex = prev.findIndex((item) => item.exerciseId === over.id)
      if (oldIndex < 0 || newIndex < 0) return prev
      return arrayMove(prev, oldIndex, newIndex)
    })
  }

  const totalSets = items.reduce((sum, item) => sum + item.sets, 0)

  function save() {
    if (items.length === 0) return
    onSave(items)
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Exercises</p>
        <p className="text-xs text-slate-400">Drag to reorder, adjust sets</p>
      </div>

      {items.length === 0 ? (
        <p className="mt-2 text-xs text-slate-400">
          No exercises selected yet — pick from the list below.
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={items.map((item) => item.exerciseId)}
            strategy={verticalListSortingStrategy}
          >
            <div className="mt-2 space-y-2">
              {items.map((item) => (
                <SortablePlanRow
                  key={item.exerciseId}
                  item={item}
                  onToggle={() => toggle(item.exerciseId)}
                  onChangeSets={(delta) => changeSets(item.exerciseId, delta)}
                />
              ))}
            </div>
          </SortableContext>
        </DndContext>
      )}

      {available.length > 0 && (
        <div className="mt-4">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">Add exercises</p>
          <div className="mt-2 space-y-2">
            {available.map((exercise) => (
              <div
                key={exercise.id}
                className="flex items-center justify-between gap-3 rounded-xl border-2 border-slate-200 bg-white px-3 py-2.5 transition hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600"
              >
                <ExerciseToggle
                  exercise={exercise}
                  selected={false}
                  onToggle={() => toggle(exercise.id)}
                />
              </div>
            ))}
          </div>
        </div>
      )}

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
