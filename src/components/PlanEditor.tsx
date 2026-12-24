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
import { Check, ChevronDown, GripVertical, Minus, Plus, Target } from 'lucide-react'
import { EXERCISES, getExercise } from '../data/exercises'
import { formatMetric, formatSets, parsePositiveDecimal, sanitizeDecimalInput, unitTitle } from '../lib/format'
import {
  DEFAULT_REP_MAX,
  DEFAULT_REP_MIN,
  clampIncrement,
  clampRepTarget,
  defaultIncrement,
  resolveExerciseTarget,
} from '../lib/progression'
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
    const next: PlanItem = { exerciseId: item.exerciseId, sets: clampSets(item.sets) }
    const repMin =
      typeof item.repMin === 'number' && Number.isFinite(item.repMin)
        ? clampRepTarget(item.repMin)
        : undefined
    const repMax =
      typeof item.repMax === 'number' && Number.isFinite(item.repMax)
        ? clampRepTarget(item.repMax)
        : undefined
    if (repMin !== undefined) next.repMin = repMin
    if (repMax !== undefined) next.repMax = repMax
    if (next.repMin !== undefined && next.repMax === undefined && next.repMin > DEFAULT_REP_MAX) {
      next.repMax = next.repMin
    } else if (next.repMax !== undefined && next.repMin === undefined && next.repMax < DEFAULT_REP_MIN) {
      next.repMin = next.repMax
    } else if (next.repMin !== undefined && next.repMax !== undefined && next.repMax < next.repMin) {
      next.repMax = next.repMin
    }
    if (
      typeof item.increment === 'number' &&
      Number.isFinite(item.increment) &&
      item.increment > 0
    ) {
      next.increment = clampIncrement(item.increment)
    }
    items.push(next)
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
  onChangeTarget: (patch: { repMin?: number; repMax?: number; increment?: number }) => void
}

function SortablePlanRow({
  item,
  onToggle,
  onChangeSets,
  onChangeTarget,
}: SortablePlanRowProps) {
  const exercise = getExercise(item.exerciseId)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.exerciseId,
  })
  const [targetOpen, setTargetOpen] = useState(false)
  const [minDraft, setMinDraft] = useState<string | null>(null)
  const [maxDraft, setMaxDraft] = useState<string | null>(null)
  const [incrementDraft, setIncrementDraft] = useState<string | null>(null)

  if (!exercise) return null

  const target = resolveExerciseTarget(item)
  const weighted = Boolean(exercise.weightMode)
  const style = {
    transform: CSS.Transform.toString(
      isDragging && transform ? { ...transform, scaleX: 1.02, scaleY: 1.02 } : transform,
    ),
    transition,
  }
  const incrementValue = target?.increment ?? defaultIncrement(exercise.weightMode ?? 'total')

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative rounded-[20px] border bg-surface transition-[box-shadow,border-color,background-color] duration-200 ${
        isDragging
          ? 'z-20 border-[#ff6a1f]/60 shadow-lift ring-4 ring-[#ff6a1f]/10'
          : 'border-line/70 shadow-card'
      }`}
    >
      <div className="flex items-center gap-1.5 p-2 pr-2.5">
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

      {target && (
        <div className="border-t border-line/60 px-2.5 pb-2 pt-1.5">
          <button
            type="button"
            onClick={() => setTargetOpen((open) => !open)}
            aria-expanded={targetOpen}
            className="flex w-full items-center gap-1.5 rounded-lg py-0.5 text-left text-[11px] font-semibold text-ink-3 transition hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <Target className="h-3.5 w-3.5 shrink-0 text-ink-4" strokeWidth={2.2} />
            <span>
              Target {target.repMin}–{target.repMax} reps
              {weighted ? ` · +${formatMetric(incrementValue)} kg` : ''}
            </span>
            <ChevronDown
              className={`ml-auto h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                targetOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {targetOpen && (
            <div className="mt-2 flex flex-wrap items-end gap-x-2.5 gap-y-2 rounded-2xl bg-surface-2 p-2.5">
              <label className="flex flex-col gap-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-3">
                  Min reps
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={minDraft ?? String(target.repMin)}
                  aria-label={`Minimum reps for ${exercise.name}`}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '').slice(0, 2)
                    setMinDraft(digits)
                    const next = Number(digits)
                    if (digits !== '' && Number.isFinite(next)) onChangeTarget({ repMin: next })
                  }}
                  onBlur={() => setMinDraft(null)}
                  className="h-8 w-[58px] rounded-xl border border-line bg-surface px-2 text-center text-[13px] font-bold tabular-nums text-ink outline-none focus:border-ink/25 focus:ring-2 focus:ring-ink/10"
                />
              </label>
              <span className="pb-2 text-xs font-semibold text-ink-3">–</span>
              <label className="flex flex-col gap-1">
                <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-3">
                  Max reps
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={maxDraft ?? String(target.repMax)}
                  aria-label={`Maximum reps for ${exercise.name}`}
                  onChange={(event) => {
                    const digits = event.target.value.replace(/\D/g, '').slice(0, 2)
                    setMaxDraft(digits)
                    const next = Number(digits)
                    if (digits !== '' && Number.isFinite(next)) onChangeTarget({ repMax: next })
                  }}
                  onBlur={() => setMaxDraft(null)}
                  className="h-8 w-[58px] rounded-xl border border-line bg-surface px-2 text-center text-[13px] font-bold tabular-nums text-ink outline-none focus:border-ink/25 focus:ring-2 focus:ring-ink/10"
                />
              </label>
              {weighted && (
                <label className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-ink-3">
                    Add kg
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-ink-3">+</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      autoComplete="off"
                      value={incrementDraft ?? String(incrementValue)}
                      aria-label={`Weight increment for ${exercise.name} (kg)`}
                      onChange={(event) => {
                        const cleaned = sanitizeDecimalInput(event.target.value)
                        setIncrementDraft(cleaned)
                        const parsed = parsePositiveDecimal(cleaned)
                        if (parsed !== null) onChangeTarget({ increment: parsed })
                      }}
                      onBlur={() => setIncrementDraft(null)}
                      className="h-8 w-[58px] rounded-xl border border-line bg-surface px-2 text-center text-[13px] font-bold tabular-nums text-ink outline-none focus:border-ink/25 focus:ring-2 focus:ring-ink/10"
                    />
                    <span className="text-xs font-semibold text-ink-3">kg</span>
                  </span>
                </label>
              )}
              <p className="min-w-0 flex-1 basis-40 pb-1 text-[10.5px] leading-snug text-ink-3">
                Rep target guides logging; bump the weight after hitting max reps on every set.
              </p>
            </div>
          )}
        </div>
      )}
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

  function changeTarget(
    exerciseId: string,
    patch: { repMin?: number; repMax?: number; increment?: number },
  ) {
    setItems((prev) =>
      prev.map((item) => {
        if (item.exerciseId !== exerciseId) return item
        const next: PlanItem = { ...item }
        let repMin =
          patch.repMin !== undefined
            ? clampRepTarget(patch.repMin)
            : (item.repMin ?? DEFAULT_REP_MIN)
        let repMax =
          patch.repMax !== undefined
            ? clampRepTarget(patch.repMax)
            : (item.repMax ?? DEFAULT_REP_MAX)
        if (patch.repMin !== undefined && patch.repMax === undefined && repMin > repMax) {
          repMax = repMin
        }
        if (patch.repMax !== undefined && patch.repMin === undefined && repMax < repMin) {
          repMin = repMax
        }
        next.repMin = repMin
        next.repMax = Math.max(repMin, repMax)
        if (patch.increment !== undefined) next.increment = clampIncrement(patch.increment)
        return next
      }),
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
                  onChangeTarget={(patch) => changeTarget(item.exerciseId, patch)}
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
