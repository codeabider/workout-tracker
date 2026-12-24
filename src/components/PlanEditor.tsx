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
import { eyebrow, primaryBtn } from '../lib/ui'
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
  'flex h-8 w-8 items-center justify-center rounded-full text-ink-2 transition duration-200 hover:bg-surface hover:text-ink hover:shadow-card disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:shadow-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent'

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
      className="flex min-w-0 flex-1 items-center gap-2.5 rounded-xl text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
    >
      <span
        className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[8px] border-2 transition duration-200 ${
          selected
            ? 'border-ink bg-ink text-canvas'
            : 'border-line-strong bg-surface text-ink-4'
        }`}
      >
        {selected ? (
          <Check className="h-3 w-3" strokeWidth={3.5} />
        ) : (
          <Plus className="h-3 w-3" strokeWidth={3} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13.5px] font-semibold tracking-[-0.01em] text-ink">
          {exercise.name}
        </span>
        <span className="block text-[11px] font-medium text-ink-3">
          {unitTitle(exercise.unit)}
        </span>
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

  const style = {
    transform: CSS.Transform.toString(
      isDragging && transform ? { ...transform, scaleX: 1.02, scaleY: 1.02 } : transform,
    ),
    transition,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative flex items-center gap-1.5 rounded-[20px] border bg-surface p-2 pr-2.5 transition-[box-shadow,border-color,background-color] duration-200 ${
        isDragging
          ? 'z-20 border-[#ff6a1f]/60 shadow-lift ring-4 ring-[#ff6a1f]/10'
          : 'border-line/70 shadow-card'
      }`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Reorder ${exercise.name}`}
        title="Drag to reorder"
        className="flex h-9 w-7 shrink-0 touch-none cursor-grab items-center justify-center rounded-xl text-ink-4 transition hover:bg-surface-2 hover:text-ink-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <ExerciseToggle exercise={exercise} selected onToggle={onToggle} />

      <div className="ml-auto flex shrink-0 items-center gap-0.5 rounded-full bg-surface-2 p-0.5">
        <button
          type="button"
          onClick={() => onChangeSets(-1)}
          disabled={item.sets <= MIN_SETS}
          aria-label={`Remove a set from ${exercise.name}`}
          className={stepBtn}
        >
          <Minus className="h-3.5 w-3.5" strokeWidth={2.6} />
        </button>
        <span className="w-12 text-center text-xs font-bold tabular-nums text-ink">
          {formatSets(item.sets)}
        </span>
        <button
          type="button"
          onClick={() => onChangeSets(1)}
          disabled={item.sets >= MAX_SETS}
          aria-label={`Add a set to ${exercise.name}`}
          className={stepBtn}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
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
        <p className={eyebrow}>Exercises</p>
        {items.length > 1 && (
          <p className="text-[11px] font-medium text-ink-3">Hold the grip to reorder</p>
        )}
      </div>

      {items.length === 0 ? (
        <p className="mt-2.5 rounded-[18px] border border-dashed border-line-strong px-4 py-5 text-center text-[13px] text-ink-3">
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
            <div className="mt-2.5 space-y-2">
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
        <div className="mt-5">
          <p className={eyebrow}>Add exercises</p>
          <div className="mt-2.5 space-y-2">
            {available.map((exercise) => (
              <div
                key={exercise.id}
                className="rounded-[20px] border border-line/70 bg-surface px-3.5 py-2.5 shadow-card transition duration-200 hover:border-line-strong hover:shadow-lift"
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

      <div className="mt-5 flex items-center justify-between gap-3 border-t border-line/70 pt-4">
        <p className="text-xs font-medium text-ink-3">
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
