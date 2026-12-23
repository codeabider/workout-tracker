import { useEffect, useState } from 'react'
import { Check, ListChecks, Pencil, Plus, Trash2, X } from 'lucide-react'
import { getExercise } from '../data/exercises'
import { WEEKDAY_LONG, formatDateLong } from '../lib/date'
import {
  parsePositiveDecimal,
  sanitizeDecimalInput,
  unitLabel,
  weightModeLabel,
} from '../lib/format'
import { buildDaySections, type EffectiveSection } from '../lib/plans'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import { dangerBtn, primaryBtn } from '../lib/ui'
import type {
  DayPlan,
  DayTab,
  DayType,
  ExerciseResult,
  LogSection,
  PlanItem,
  WorkoutLog,
} from '../types'
import { BodyWeightInput } from './BodyWeightInput'
import { PlanEditor } from './PlanEditor'

interface DayModalProps {
  date: Date
  initialTab?: DayTab
  plans: DayPlan[]
  log?: WorkoutLog
  bodyWeight?: number
  onSavePlan: (type: DayType, items: PlanItem[]) => void
  onAddPlanType: (type: DayType) => void
  onRemovePlanType: (type: DayType) => void
  onSaveLogSection: (section: LogSection) => void
  onDeleteLogSection: (type: DayType) => void
  onSaveBodyWeight: (weight: number | null) => void
  onClose: () => void
}

function defaultActiveType(sections: EffectiveSection[]): DayType | null {
  const withItems = sections.filter((section) => section.items.length > 0)
  const preferred =
    withItems.find((section) => !section.logSection) ??
    withItems[0] ??
    sections.find((section) => section.planned) ??
    sections[0]
  return preferred?.type ?? null
}

export function DayModal({
  date,
  initialTab = 'auto',
  plans,
  log,
  bodyWeight,
  onSavePlan,
  onAddPlanType,
  onRemovePlanType,
  onSaveLogSection,
  onDeleteLogSection,
  onSaveBodyWeight,
  onClose,
}: DayModalProps) {
  const sections = buildDaySections(plans, log)
  const hasTrackableSections = sections.some((section) => section.items.length > 0)
  const [tab, setTab] = useState<'track' | 'plan'>(() => {
    if (initialTab === 'plan') return 'plan'
    return hasTrackableSections ? 'track' : 'plan'
  })
  const [selectedType, setSelectedType] = useState<DayType | null>(() =>
    defaultActiveType(sections),
  )

  const activeType =
    selectedType && sections.some((section) => section.type === selectedType)
      ? selectedType
      : defaultActiveType(sections)
  const activeSection = activeType
    ? sections.find((section) => section.type === activeType)
    : undefined
  const activeLabel = activeType ? TYPE_META[activeType].label : 'workout'
  const missingTypes = DAY_TYPES.filter(
    (type) => !sections.some((section) => section.type === type),
  )
  const showTrack = tab === 'track' && hasTrackableSections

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

  function selectType(type: DayType) {
    setSelectedType(type)
    if (tab === 'track') {
      const section = sections.find((entry) => entry.type === type)
      if (!section || section.items.length === 0) setTab('plan')
    }
  }

  function handleAddType(type: DayType) {
    onAddPlanType(type)
    setSelectedType(type)
    setTab('plan')
  }

  function handleSavePlan(items: PlanItem[]) {
    if (!activeType) return
    onSavePlan(activeType, items)
    setTab('track')
  }

  function handleRemoveType(type: DayType) {
    const label = TYPE_META[type].label
    const weekday = WEEKDAY_LONG[date.getDay()]
    if (!window.confirm(`Remove ${label} from all ${weekday}s? Existing logs are kept.`)) return

    const remaining = sections.filter(
      (section) => section.type !== type || Boolean(section.logSection),
    )
    onRemovePlanType(type)
    if (remaining.length === 0) {
      onClose()
      return
    }

    if (remaining.some((section) => section.type === type)) {
      setSelectedType(type)
      setTab('track')
      return
    }

    const next = remaining.find((section) => section.planned) ?? remaining[0]
    setSelectedType(next.type)
    setTab(next.planned ? 'plan' : 'track')
  }

  function handleSaveSection(section: LogSection) {
    onSaveLogSection(section)
    const index = sections.findIndex((entry) => entry.type === section.type)
    const rotated =
      index >= 0 ? [...sections.slice(index + 1), ...sections.slice(0, index)] : sections
    const next = rotated.find(
      (entry) =>
        entry.type !== section.type &&
        entry.planned &&
        entry.items.length > 0 &&
        !entry.logSection,
    )
    if (next) {
      setSelectedType(next.type)
      setTab('track')
    } else {
      onClose()
    }
  }

  function handleDeleteLogSection(type: DayType) {
    const current = sections.find((section) => section.type === type)
    if (!current) return

    const remaining: EffectiveSection[] = sections
      .filter((section) => section.type !== type || section.planned)
      .map((section) =>
        section.type === type
          ? {
              type: section.type,
              planned: section.planned,
              plannedItems: section.plannedItems,
              items: section.plannedItems,
            }
          : section,
      )
    onDeleteLogSection(type)
    if (remaining.length === 0) {
      onClose()
      return
    }

    const stillActive = remaining.find((section) => section.type === type)
    if (stillActive) {
      setSelectedType(type)
      setTab(stillActive.items.length > 0 ? 'track' : 'plan')
      return
    }

    const next =
      remaining.find((section) => section.items.length > 0 && !section.logSection) ??
      remaining.find((section) => section.items.length > 0) ??
      remaining.find((section) => section.planned) ??
      remaining[0]
    setSelectedType(next.type)
    setTab(next.items.length > 0 ? 'track' : 'plan')
  }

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
            {sections.length > 0 && (
              <div
                className="mt-2.5 flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="Workout types"
              >
                {sections.map((section) => {
                  const meta = TYPE_META[section.type]
                  const Icon = meta.Icon
                  const active = section.type === activeType
                  const logged = Boolean(section.logSection)
                  return (
                    <button
                      key={section.type}
                      type="button"
                      aria-pressed={active}
                      onClick={() => selectType(section.type)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border-2 px-2.5 py-1.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                        active
                          ? meta.active
                          : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {meta.label}
                      {logged && (
                        <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                          <Check className="h-2.5 w-2.5" strokeWidth={4} />
                          <span className="sr-only"> (logged)</span>
                        </span>
                      )}
                    </button>
                  )
                })}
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

        {hasTrackableSections && (
          <div className="px-5 pt-4 sm:px-6">
            <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
              <button
                type="button"
                aria-pressed={tab === 'track'}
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
                aria-pressed={tab === 'plan'}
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
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 dark:border-slate-700/80 dark:bg-slate-800/40">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                Body weight
              </p>
              <p className="text-[11px] text-slate-400">Optional daily check-in (kg)</p>
            </div>
            <BodyWeightInput
              value={bodyWeight}
              onSave={onSaveBodyWeight}
              ariaLabel="Body weight (kg)"
            />
          </div>

          {showTrack ? (
            activeType && activeSection && activeSection.items.length > 0 ? (
              <TrackPanel
                key={`${activeType}-${JSON.stringify(activeSection.items)}-${activeSection.logSection?.savedAt ?? 'none'}`}
                type={activeType}
                items={activeSection.items}
                logSection={activeSection.logSection}
                onSave={handleSaveSection}
                onDelete={() => handleDeleteLogSection(activeType)}
              />
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-8 text-center dark:border-slate-700">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  No exercises planned for {activeLabel} yet
                </p>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Pick the exercises and sets you want to track for this type.
                </p>
                <button
                  type="button"
                  onClick={() => setTab('plan')}
                  className={`${primaryBtn} mt-4`}
                >
                  <Pencil className="h-4 w-4" /> Plan {activeLabel}
                </button>
              </div>
            )
          ) : (
            <>
              {missingTypes.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-slate-200 px-3 py-2.5 dark:border-slate-700/80">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    Add another workout type
                  </span>
                  {missingTypes.map((type) => {
                    const meta = TYPE_META[type]
                    const Icon = meta.Icon
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleAddType(type)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-offset-slate-900"
                      >
                        <Icon className="h-3.5 w-3.5" />
                        Add {meta.label}
                      </button>
                    )
                  })}
                </div>
              )}

              {activeSection && activeType ? (
                activeSection.planned ? (
                  <>
                    {activeSection.plannedItems.length === 0 && (
                      <p className="mb-4 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300">
                        Pick the exercises and sets you plan to do for {activeLabel} on this day.
                        You can start logging right after.
                      </p>
                    )}
                    <PlanEditor
                      key={activeType}
                      type={activeType}
                      items={activeSection.plannedItems}
                      onSave={handleSavePlan}
                    />
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                      <p className="text-xs text-slate-400">
                        Removing a type keeps logs already saved for it.
                      </p>
                      <button
                        type="button"
                        onClick={() => handleRemoveType(activeType)}
                        className={dangerBtn}
                      >
                        <Trash2 className="h-4 w-4" /> Remove {activeLabel}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center dark:border-slate-700">
                    <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {activeLabel} is not in your weekly schedule
                    </p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      It was logged on this day. Add it to every {WEEKDAY_LONG[date.getDay()]} to
                      build a plan for it.
                    </p>
                    <button
                      type="button"
                      onClick={() => handleAddType(activeType)}
                      className={`${primaryBtn} mt-4`}
                    >
                      <Plus className="h-4 w-4" /> Add to schedule
                    </button>
                  </div>
                )
              ) : (
                <p className="rounded-2xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No workout types planned for this day yet.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}

interface TrackPanelProps {
  type: DayType
  items: PlanItem[]
  logSection?: LogSection
  onSave: (section: LogSection) => void
  onDelete: () => void
}

function buildInitialValues(items: PlanItem[], logSection?: LogSection): Record<string, string[]> {
  const values: Record<string, string[]> = {}
  for (const item of items) {
    const saved = logSection?.results.find((result) => result.exerciseId === item.exerciseId)
    const cells: string[] = []
    for (let index = 0; index < item.sets; index += 1) {
      const value = saved?.values[index]
      cells.push(value === null || value === undefined ? '' : String(value))
    }
    values[item.exerciseId] = cells
  }
  return values
}

function buildInitialWeights(
  items: PlanItem[],
  logSection?: LogSection,
): Record<string, string[]> {
  const weights: Record<string, string[]> = {}
  for (const item of items) {
    const definition = getExercise(item.exerciseId)
    if (!definition?.weightMode) continue
    const saved = logSection?.results.find((result) => result.exerciseId === item.exerciseId)
    const cells: string[] = []
    for (let index = 0; index < item.sets; index += 1) {
      let raw = String(saved?.weights?.[index] ?? '')
      if (!raw && definition.defaultWeight) {
        raw = String(definition.defaultWeight)
      }
      cells.push(raw === '' ? '' : raw)
    }
    weights[item.exerciseId] = cells
  }
  return weights
}

function TrackPanel({ type, items, logSection, onSave, onDelete }: TrackPanelProps) {
  const [values, setValues] = useState<Record<string, string[]>>(() =>
    buildInitialValues(items, logSection),
  )
  const [weights, setWeights] = useState<Record<string, string[]>>(() =>
    buildInitialWeights(items, logSection),
  )
  const maxSets = Math.max(1, ...items.map((item) => item.sets))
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

  function updateWeight(exerciseId: string, setIndex: number, raw: string) {
    const cleaned = sanitizeDecimalInput(raw)
    setWeights((prev) => {
      const nextCells = [...(prev[exerciseId] ?? [])]
      nextCells[setIndex] = cleaned
      return { ...prev, [exerciseId]: nextCells }
    })
  }

  function save() {
    const results: ExerciseResult[] = items.map((item) => {
      const definition = getExercise(item.exerciseId)
      const cells = values[item.exerciseId] ?? []
      const parsed: (number | null)[] = Array.from({ length: item.sets }, (_, index) => {
        const raw = cells[index]
        if (raw === undefined || raw === '') return null
        const parsedNumber = Number(raw)
        return Number.isFinite(parsedNumber) ? parsedNumber : null
      })
      const result: ExerciseResult = {
        exerciseId: item.exerciseId,
        exerciseName: definition?.name ?? item.exerciseId,
        unit: definition?.unit ?? 'reps',
        values: parsed,
      }
      if (definition?.weightMode) {
        const weightCells = weights[item.exerciseId] ?? []
        const parsedWeights = parsed.map((value, index) => {
          if (value === null) return null
          const raw = weightCells[index]
          return raw === undefined || raw === '' ? null : parsePositiveDecimal(raw)
        })
        if (parsedWeights.some((weight) => weight !== null)) {
          result.weights = parsedWeights
        }
      }
      return result
    })
    onSave({ type, results, savedAt: new Date().toISOString() })
  }

  return (
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400">
        Enter what you completed for each set. Leave any set blank to skip it. For weighted
        exercises, add the weight in kg for each set.
      </p>

      <div className="mt-3 overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-700/80">
        <table className="w-full border-collapse text-sm">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              <th className="whitespace-nowrap px-3 py-2.5 text-left sm:px-4">Exercise</th>
              {setColumns.map((column) => (
                <th key={column} className="min-w-[72px] px-2 py-2.5 text-center">
                  Set {column + 1}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((item) => {
              const definition = getExercise(item.exerciseId)
              const name = definition?.name ?? item.exerciseId
              const unit = definition?.unit ?? 'reps'
              const weightMode = definition?.weightMode
              const cells = values[item.exerciseId] ?? []
              const weightCells = weights[item.exerciseId] ?? []
              return (
                <tr key={item.exerciseId} className="border-t border-slate-100 dark:border-slate-800">
                  <td className="px-3 py-2.5 sm:px-4">
                    <span className="block text-sm font-semibold text-slate-800 dark:text-slate-100">
                      {name}
                    </span>
                    <span className="block text-[11px] text-slate-400">
                      {unitLabel(unit)}
                      {weightMode ? ` · ${weightModeLabel(weightMode)}` : ''}
                    </span>
                  </td>
                  {setColumns.map((column) => (
                    <td key={column} className="px-1.5 py-2 text-center sm:px-2">
                      {column < item.sets ? (
                        <div className="mx-auto flex w-16 flex-col gap-1">
                          <input
                            value={cells[column] ?? ''}
                            onChange={(event) =>
                              updateValue(item.exerciseId, column, event.target.value)
                            }
                            inputMode="numeric"
                            autoComplete="off"
                            placeholder="–"
                            aria-label={`${name} set ${column + 1}`}
                            className="mx-auto block h-9 w-16 rounded-xl border border-slate-200 bg-white px-1 text-center text-sm font-semibold text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20"
                          />
                          {weightMode && (
                            <input
                              value={weightCells[column] ?? ''}
                              onChange={(event) =>
                                updateWeight(item.exerciseId, column, event.target.value)
                              }
                              inputMode="decimal"
                              autoComplete="off"
                              placeholder="kg"
                              aria-label={`${name} set ${column + 1} weight (kg)`}
                              className="mx-auto block h-8 w-16 rounded-xl border border-slate-200 bg-white px-1 text-center text-xs font-semibold text-slate-700 outline-none transition placeholder:font-normal placeholder:text-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:placeholder:text-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20"
                            />
                          )}
                        </div>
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
          {logSection && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Delete ${TYPE_META[type].label} log?`)) onDelete()
              }}
              className={dangerBtn}
            >
              <Trash2 className="h-4 w-4" /> Delete log
            </button>
          )}
        </div>
        <button type="button" onClick={save} disabled={!hasAnyValue} className={primaryBtn}>
          <Check className="h-4 w-4" strokeWidth={3} /> {logSection ? 'Update log' : 'Save log'}
        </button>
      </div>
    </div>
  )
}
