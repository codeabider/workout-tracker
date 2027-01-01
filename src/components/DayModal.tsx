import { useMemo, useState } from 'react'
import {
  Check,
  ChevronDown,
  ListChecks,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import { getExercise } from '../data/exercises'
import { useDialog } from '../hooks/useDialog'
import { WEEKDAY_LONG, formatDateLong, formatMonthDay, parseISODate } from '../lib/date'
import {
  formatMetric,
  formatSets,
  parsePositiveDecimal,
  unitLabel,
  weightModeLabel,
} from '../lib/format'
import { buildDaySections, mergeDayPlans, type EffectiveSection } from '../lib/plans'
import {
  findPreviousSession,
  personalRecords,
  progressionAdvice,
  resolveExerciseTarget,
  type PreviousSession,
} from '../lib/progression'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import { dangerBtn, primaryBtn, secondaryBtn } from '../lib/ui'
import type {
  BodyMeasurements,
  BodyProfile,
  DayPlan,
  DayTab,
  DayType,
  ExerciseResult,
  LogSection,
  MeasurementUnit,
  PlanItem,
  WorkoutLog,
} from '../types'
import { BodyDayView } from './BodyDayView'
import { ConfirmDialog } from './ConfirmDialog'
import { PlanEditor } from './PlanEditor'
import { SectionTabs, type TrackerSection } from './SectionTabs'
import { EXERCISE_GUIDES } from '../data/exerciseGuides'

interface DayModalProps {
  date: Date
  dateIso: string
  initialTab?: DayTab
  /** Recurring weekly schedule plans for this weekday. */
  plans: DayPlan[]
  /** Date-specific one-off plans; never copied to other dates. */
  datePlans: DayPlan[]
  /** Whether this weekday is part of the recurring weekly schedule. */
  isScheduled: boolean
  logs: Record<string, WorkoutLog>
  log?: WorkoutLog
  bodyWeight?: number
  measurements?: BodyMeasurements
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  bodyFatMethod?: 'navy' | 'bmi'
  onSaveBodyWeight: (weight: number | null) => void
  onSaveMeasurements: (measurements: BodyMeasurements | null) => void
  onChangeMeasurementUnit: (unit: MeasurementUnit) => void
  onSavePlan: (type: DayType, items: PlanItem[]) => void
  onAddPlanType: (type: DayType) => void
  onRemovePlanType: (type: DayType) => void
  onSaveDatePlan: (type: DayType, items: PlanItem[]) => void
  onAddDatePlanType: (type: DayType) => void
  onRemoveDatePlanType: (type: DayType) => void
  onSaveLogSection: (section: LogSection) => void
  onDeleteLogSection: (type: DayType) => void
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
  dateIso,
  initialTab = 'auto',
  plans,
  datePlans,
  isScheduled,
  logs,
  log,
  bodyWeight,
  measurements,
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  bodyFatMethod = 'navy',
  onSaveBodyWeight,
  onSaveMeasurements,
  onChangeMeasurementUnit,
  onSavePlan,
  onAddPlanType,
  onRemovePlanType,
  onSaveDatePlan,
  onAddDatePlanType,
  onRemoveDatePlanType,
  onSaveLogSection,
  onDeleteLogSection,
  onClose,
}: DayModalProps) {
  const sections = buildDaySections(mergeDayPlans(plans, datePlans), log)
  const hasTrackableSections = sections.some((section) => section.items.length > 0)
  const [section, setSection] = useState<TrackerSection>(
    initialTab === 'body' ? 'body' : 'workout',
  )
  const [tab, setTab] = useState<'track' | 'plan'>(() => {
    if (initialTab === 'plan') return 'plan'
    return hasTrackableSections ? 'track' : 'plan'
  })
  const [selectedType, setSelectedType] = useState<DayType | null>(() =>
    defaultActiveType(sections),
  )
  const [pendingRemove, setPendingRemove] = useState<{
    type: DayType
    source: 'date' | 'schedule'
    title: string
    message: string
  } | null>(null)
  const dialogRef = useDialog<HTMLDivElement>(onClose)

  const activeType =
    selectedType && sections.some((section) => section.type === selectedType)
      ? selectedType
      : defaultActiveType(sections)
  const activeSection = activeType
    ? sections.find((section) => section.type === activeType)
    : undefined
  const activeSource: 'date' | 'schedule' | 'log' | null = activeType
    ? datePlans.some((plan) => plan.type === activeType)
      ? 'date'
      : plans.some((plan) => plan.type === activeType)
        ? 'schedule'
        : 'log'
    : null
  const activeLabel = activeType ? TYPE_META[activeType].label : 'workout'
  const missingOneOffTypes = DAY_TYPES.filter(
    (type) => !sections.some((section) => section.type === type),
  )
  const missingScheduleTypes = DAY_TYPES.filter(
    (type) =>
      !plans.some((plan) => plan.type === type) &&
      !datePlans.some((plan) => plan.type === type),
  )
  const showTrack = tab === 'track' && hasTrackableSections

  function selectType(type: DayType) {
    setSelectedType(type)
    if (tab === 'track') {
      const section = sections.find((entry) => entry.type === type)
      if (!section || section.items.length === 0) setTab('plan')
    }
  }

  function handleAddScheduleType(type: DayType) {
    onAddPlanType(type)
    setSelectedType(type)
    setTab('plan')
  }

  function handleAddDateType(type: DayType) {
    onAddDatePlanType(type)
    setSelectedType(type)
    setTab('plan')
  }

  function handleSavePlan(items: PlanItem[]) {
    if (!activeType || !activeSource) return
    if (activeSource === 'date') onSaveDatePlan(activeType, items)
    else if (activeSource === 'schedule') onSavePlan(activeType, items)
    else return
    setTab('track')
  }

  function handleRemoveType(type: DayType) {
    const source = datePlans.some((plan) => plan.type === type)
      ? 'date'
      : plans.some((plan) => plan.type === type)
        ? 'schedule'
        : null
    if (!source) return
    const label = TYPE_META[type].label
    const weekday = WEEKDAY_LONG[date.getDay()]
    const title =
      source === 'date'
        ? `Remove the one-off ${label}?`
        : `Remove ${label} from every ${weekday}?`
    const message =
      source === 'date'
        ? 'This removes the one-off plan from this date only. Existing logs are kept.'
        : 'This removes the plan from future weeks. Existing logs are kept.'
    setPendingRemove({ type, source, title, message })
  }

  function confirmRemoveType() {
    if (!pendingRemove) return
    const { type, source } = pendingRemove
    setPendingRemove(null)
    const remaining = sections.filter((section) => {
      if (section.type !== type) return true
      if (source === 'date' && plans.some((plan) => plan.type === type)) return true
      return Boolean(section.logSection)
    })
    if (source === 'date') onRemoveDatePlanType(type)
    else onRemovePlanType(type)
    if (remaining.length === 0) {
      onClose()
      return
    }

    const stillActive = remaining.find((section) => section.type === type)
    if (stillActive) {
      setSelectedType(type)
      setTab(stillActive.logSection ? 'track' : 'plan')
      return
    }

    const next = remaining.find((section) => section.planned) ?? remaining[0]
    setSelectedType(next.type)
    setTab(next.planned ? 'plan' : 'track')
  }

  function handleSaveSection(section: LogSection, advance = true) {
    onSaveLogSection(section)
    if (!advance) return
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
        className="anim-fade-in absolute inset-0 bg-scrim"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={`Day for ${formatDateLong(date)}`}
        className="anim-sheet-in relative z-10 flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-[32px] border border-line/70 bg-surface shadow-pop sm:max-h-[86vh] sm:max-w-2xl sm:rounded-[32px]"
      >
        <div className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong sm:hidden" />

        <div className="shrink-0 px-5 pb-4 pt-3.5 sm:px-7 sm:pb-5 sm:pt-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-stat text-[26px] font-bold leading-tight tracking-[-0.005em] text-ink sm:text-[31px]">
                {formatDateLong(date)}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="-mr-1 -mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="mt-4">
            <SectionTabs size="sm" value={section} onChange={setSection} />
          </div>

          {section === 'workout' && sections.length > 0 && (
            <div
              className="mt-4 flex flex-wrap items-center gap-2"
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
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface ${
                      active
                        ? `${meta.active} shadow-sm`
                        : 'border-line/80 bg-surface text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink'
                    }`}
                  >
                    <Icon className="h-4 w-4" strokeWidth={2.2} />
                    {meta.label}
                    {logged && (
                      <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-data-recovery text-white dark:text-canvas">
                        <Check className="h-2.5 w-2.5" strokeWidth={4} />
                        <span className="sr-only"> (logged)</span>
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          {section === 'workout' && activeSource === 'date' && (
            <p className="mt-2 text-xs font-medium text-ink-3">
              One-off for this date · weekly schedule unchanged
            </p>
          )}
        </div>

        {section === 'workout' && hasTrackableSections && (
          <div className="shrink-0 px-5 pb-3 sm:px-7">
            <div className="inline-flex rounded-full bg-surface-2 p-1 ring-1 ring-line/60">
              <button
                type="button"
                aria-pressed={tab === 'track'}
                onClick={() => setTab('track')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  tab === 'track'
                    ? 'bg-surface text-ink shadow-card'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <ListChecks className="h-4 w-4" /> Track
              </button>
              <button
                type="button"
                aria-pressed={tab === 'plan'}
                onClick={() => setTab('plan')}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  tab === 'plan'
                    ? 'bg-surface text-ink shadow-card'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                <Pencil className="h-4 w-4" /> Edit plan
              </button>
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 pb-6 pt-2 sm:px-7 sm:pb-7">
          {section === 'body' ? (
            <BodyDayView
              date={date}
              bodyWeight={bodyWeight}
              measurements={measurements}
              bodyWeights={bodyWeights}
              bodyMeasurements={bodyMeasurements}
              profile={profile}
              measurementUnit={measurementUnit}
              bodyFatMethod={bodyFatMethod}
              embedded
              onSaveBodyWeight={onSaveBodyWeight}
              onSaveMeasurements={onSaveMeasurements}
              onChangeMeasurementUnit={onChangeMeasurementUnit}
            />
          ) : showTrack ? (
            activeType && activeSection && activeSection.items.length > 0 ? (
              <TrackPanel
                key={`${activeType}-${JSON.stringify(activeSection.items)}-${activeSection.logSection?.savedAt ?? 'none'}`}
                type={activeType}
                dateIso={dateIso}
                items={activeSection.items}
                logs={logs}
                logSection={activeSection.logSection}
                onSave={handleSaveSection}
                onDelete={() => handleDeleteLogSection(activeType)}
              />
            ) : (
              <div className="rounded-[22px] border border-dashed border-line-strong px-4 py-9 text-center">
                <p className="text-sm font-semibold text-ink">
                  No exercises planned for {activeLabel} yet
                </p>
                <p className="mt-1 text-[13px] text-ink-2">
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
              {missingOneOffTypes.length > 0 && (
                <div className="mb-4 rounded-[20px] border border-dashed border-line-strong px-3.5 py-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                    <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">
                      Add a one-off workout
                    </span>
                    <span className="text-[11px] font-medium text-ink-3">Only for this date</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {missingOneOffTypes.map((type) => {
                      const meta = TYPE_META[type]
                      const Icon = meta.Icon
                      return (
                        <button
                          key={type}
                          type="button"
                          onClick={() => handleAddDateType(type)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2 transition hover:border-line-strong hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <Icon className="h-3.5 w-3.5" />
                          {meta.label}
                        </button>
                      )
                    })}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-ink-3">
                    Stays on this day and doesn&rsquo;t change your weekly schedule.
                  </p>
                </div>
              )}

              {isScheduled && missingScheduleTypes.length > 0 && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-3">
                    Add to weekly schedule · every {WEEKDAY_LONG[date.getDay()]}
                  </span>
                  {missingScheduleTypes.map((type) => {
                    const meta = TYPE_META[type]
                    const Icon = meta.Icon
                    return (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handleAddScheduleType(type)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-2 transition hover:border-line-strong hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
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
                      <p className="mb-4 rounded-[18px] bg-accent/5 px-4 py-3 text-[12.5px] font-medium leading-relaxed text-ink-2">
                        {activeSource === 'date'
                          ? `Pick the exercises and sets for your one-off ${activeLabel} on ${formatMonthDay(date)}. It won't be added to future ${WEEKDAY_LONG[date.getDay()]}s.`
                          : `Pick the exercises and sets you plan to do for ${activeLabel} on every ${WEEKDAY_LONG[date.getDay()]}. You can start logging right after.`}
                      </p>
                    )}
                    <PlanEditor
                      key={`${activeType}-${activeSource}`}
                      type={activeType}
                      items={activeSection.plannedItems}
                      saveLabel={activeSource === 'date' ? 'Save one-off plan' : 'Save plan'}
                      onSave={handleSavePlan}
                    />
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4">
                      <p className="text-xs text-ink-3">
                        {activeSource === 'date'
                          ? 'Removing this one-off keeps logs already saved for it.'
                          : 'Removing a type keeps logs already saved for it.'}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleRemoveType(activeType)}
                        className={dangerBtn}
                      >
                        <Trash2 className="h-4 w-4" />{' '}
                        {activeSource === 'date' ? 'Remove one-off' : `Remove ${activeLabel}`}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="rounded-[22px] border border-dashed border-line-strong px-4 py-7 text-center">
                    <p className="text-sm font-semibold text-ink">
                      {activeLabel} is not in your weekly schedule
                    </p>
                    <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                      It was logged on this day. Keep it as a one-off, or add it to every{' '}
                      {WEEKDAY_LONG[date.getDay()]} to build a recurring plan.
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleAddDateType(activeType)}
                        className={primaryBtn}
                      >
                        <Plus className="h-4 w-4" /> Plan one-off for this day
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAddScheduleType(activeType)}
                        className={secondaryBtn}
                      >
                        Add to weekly schedule
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <p className="rounded-[22px] border border-dashed border-line-strong px-4 py-7 text-center text-sm text-ink-2">
                  {isScheduled
                    ? 'No workout types planned for this day yet.'
                    : 'No workout is planned for this day yet. Add a one-off workout above to get started.'}
                </p>
              )}
            </>
          )}
        </div>
      </div>
      {pendingRemove && (
        <ConfirmDialog
          title={pendingRemove.title}
          message={pendingRemove.message}
          confirmLabel="Remove"
          onCancel={() => setPendingRemove(null)}
          onConfirm={confirmRemoveType}
        />
      )}
    </div>
  )
}

interface TrackPanelProps {
  type: DayType
  dateIso: string
  items: PlanItem[]
  logs: Record<string, WorkoutLog>
  logSection?: LogSection
  onSave: (section: LogSection, advance?: boolean) => void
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
  logs: Record<string, WorkoutLog>,
  dateIso: string,
  logSection?: LogSection,
): Record<string, string[]> {
  const weights: Record<string, string[]> = {}
  for (const item of items) {
    const definition = getExercise(item.exerciseId)
    if (!definition?.weightMode) continue
    const saved = logSection?.results.find((result) => result.exerciseId === item.exerciseId)
    const previous = logSection ? null : findPreviousSession(logs, item.exerciseId, dateIso)
    const cells: string[] = []
    for (let index = 0; index < item.sets; index += 1) {
      if (logSection) {
        const savedWeight = saved?.weights?.[index]
        cells.push(
          typeof savedWeight === 'number' && Number.isFinite(savedWeight)
            ? String(savedWeight)
            : '',
        )
        continue
      }
      const previousWeight = previous?.result.weights?.[index]
      if (typeof previousWeight === 'number' && Number.isFinite(previousWeight)) {
        cells.push(String(previousWeight))
      } else if (definition.defaultWeight) {
        cells.push(String(definition.defaultWeight))
      } else {
        cells.push('')
      }
    }
    weights[item.exerciseId] = cells
  }
  return weights
}

function TrackPanel({
  type,
  dateIso,
  items,
  logs,
  logSection,
  onSave,
  onDelete,
}: TrackPanelProps) {
  const [values, setValues] = useState<Record<string, string[]>>(() =>
    buildInitialValues(items, logSection),
  )
  const [weights, setWeights] = useState<Record<string, string[]>>(() =>
    buildInitialWeights(items, logs, dateIso, logSection),
  )
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const hasAnyValue = Object.values(values).some((cells) => cells.some((cell) => cell !== ''))
  const previousById = useMemo(() => {
    const map: Record<string, PreviousSession | null> = {}
    for (const item of items) {
      map[item.exerciseId] = findPreviousSession(logs, item.exerciseId, dateIso)
    }
    return map
  }, [items, logs, dateIso])
  const recordById = useMemo(
    () => new Map(personalRecords(logs).map((record) => [record.exerciseId, record])),
    [logs],
  )

  function isPrSet(
    exerciseId: string,
    repsRaw: string | undefined,
    weightRaw: string | undefined,
  ): boolean {
    const definition = getExercise(exerciseId)
    const record = recordById.get(exerciseId)
    if (!definition || !record || definition.unit !== 'reps') return false
    const reps = repsRaw ? Number(repsRaw) : NaN
    if (!Number.isFinite(reps) || reps <= 0) return false
    if (definition.weightMode) {
      const weight = weightRaw ? parsePositiveDecimal(weightRaw) : null
      if (weight === null) return false
      if (weight > record.value) return true
      return weight === record.value && reps > (record.reps ?? 0)
    }
    return reps > record.value
  }

  function repeatLast(item: PlanItem, previous: PreviousSession) {
    setValues((prev) => {
      const cells = Array.from({ length: item.sets }, (_, index) => {
        const value = previous.result.values[index]
        return typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
      })
      return { ...prev, [item.exerciseId]: cells }
    })
    const definition = getExercise(item.exerciseId)
    if (!definition?.weightMode) return
    setWeights((prev) => {
      const existing = prev[item.exerciseId] ?? []
      const cells = Array.from({ length: item.sets }, (_, index) => {
        const value = previous.result.weights?.[index]
        if (typeof value === 'number' && Number.isFinite(value)) return String(value)
        if (existing[index]) return existing[index]
        return definition.defaultWeight ? String(definition.defaultWeight) : ''
      })
      return { ...prev, [item.exerciseId]: cells }
    })
  }

  function applySuggestedWeight(exerciseId: string, sets: number, weight: number) {
    setWeights((prev) => ({
      ...prev,
      [exerciseId]: Array.from({ length: sets }, () => String(weight)),
    }))
  }

  function updateValue(exerciseId: string, setIndex: number, raw: string) {
    setValues((prev) => {
      const nextCells = [...(prev[exerciseId] ?? [])]
      nextCells[setIndex] = raw
      return { ...prev, [exerciseId]: nextCells }
    })
  }

  function updateWeight(exerciseId: string, setIndex: number, raw: string) {
    setWeights((prev) => {
      const nextCells = [...(prev[exerciseId] ?? [])]
      nextCells[setIndex] = raw
      return { ...prev, [exerciseId]: nextCells }
    })
  }

  function save(advance = true) {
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
    onSave({ type, results, savedAt: new Date().toISOString() }, advance)
  }

  return (
    <div>
      <p className="text-[13px] leading-relaxed text-ink-2">
        Enter what you completed for each set. Grey numbers are from your last session — tap
        Repeat last to fill them in. Leave a set blank to skip it.
      </p>

      <div className="mt-4 space-y-3">
        {items.map((item) => {
          const definition = getExercise(item.exerciseId)
          const name = definition?.name ?? item.exerciseId
          const unit = definition?.unit ?? 'reps'
          const weightMode = definition?.weightMode
          const cells = values[item.exerciseId] ?? []
          const weightCells = weights[item.exerciseId] ?? []
          const target = resolveExerciseTarget(item)
          const previous = previousById[item.exerciseId] ?? null
          const advice = previous ? progressionAdvice(item, previous) : null
          const suggestedWeight = advice?.suggestedWeight ?? null
          const previousDate = previous ? parseISODate(previous.date) : null
          const previousDateLabel = previous
            ? previousDate
              ? formatMonthDay(previousDate)
              : previous.date
            : ''
          return (
            <section
              key={item.exerciseId}
              className="rounded-[22px] bg-surface-2/60 p-3.5 sm:p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5">
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold leading-tight tracking-[-0.01em] text-ink">
                    {name}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-ink-3">
                    {unitLabel(unit)}
                    {weightMode ? ` · ${weightModeLabel(weightMode)}` : ''}
                    {target ? ` · target ${target.repMin}–${target.repMax} reps` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
                  {previous && (
                    <button
                      type="button"
                      onClick={() => repeatLast(item, previous)}
                      aria-label={`Repeat last session for ${name}`}
                      title={`Copy values from ${previous.date}`}
                      className="inline-flex items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold text-ink-2 ring-1 ring-line/60 transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <RotateCcw className="h-3 w-3" strokeWidth={2.4} /> Repeat last
                    </button>
                  )}
                  <span className="rounded-full bg-surface px-2.5 py-1 text-[11px] font-semibold tabular-nums text-ink-3 ring-1 ring-line/60">
                    {formatSets(item.sets)}
                  </span>
                </div>
              </div>

              {previous && (
                <p className="mt-1 text-xs font-medium text-ink-3">
                  Last logged {previousDateLabel}
                </p>
              )}

              <details className="group mt-3 rounded-2xl border border-line/70 bg-surface px-3.5 py-2.5 text-[13px]">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 rounded font-semibold text-ink-2 transition hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  <span>Form guide · how to do it right</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-ink-3 transition duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <div className="mt-3 space-y-3 border-t border-line/60 pt-3">
                  <p className="leading-relaxed text-ink-2">
                    {EXERCISE_GUIDES[item.exerciseId].why}
                  </p>
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                      Setup
                    </h4>
                    <p className="mt-1 leading-relaxed text-ink-2">
                      {EXERCISE_GUIDES[item.exerciseId].setup}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                      How to perform
                    </h4>
                    <ol className="mt-1 list-decimal space-y-1 pl-5 leading-relaxed text-ink-2">
                      {EXERCISE_GUIDES[item.exerciseId].steps.map((st) => (
                        <li key={st}>{st}</li>
                      ))}
                    </ol>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                      Clean-form standard
                    </h4>
                    <p className="mt-1 leading-relaxed text-ink-2">
                      {EXERCISE_GUIDES[item.exerciseId].standard}
                    </p>
                  </div>
                  <div>
                    <h4 className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                      Common mistakes
                    </h4>
                    <ul className="mt-1 list-disc space-y-1 pl-5 leading-relaxed text-ink-2">
                      {EXERCISE_GUIDES[item.exerciseId].mistakes.map((mis) => (
                        <li key={mis}>{mis}</li>
                      ))}
                    </ul>
                  </div>
                  <p className="rounded-xl bg-surface-2 px-3 py-2 leading-relaxed text-ink-2">
                    <strong className="font-semibold text-ink">Breathing:</strong>{' '}
                    {EXERCISE_GUIDES[item.exerciseId].breathing}
                  </p>
                </div>
              </details>

              {suggestedWeight !== null && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-accent/20 bg-accent/5 px-3 py-2">
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold text-ink-2">
                    <Sparkles
                      className="h-3.5 w-3.5 shrink-0 text-accent"
                      strokeWidth={2.2}
                    />
                    All sets hit {advice?.repMax} reps last time
                  </p>
                  <button
                    type="button"
                    onClick={() => applySuggestedWeight(item.exerciseId, item.sets, suggestedWeight)}
                    aria-label={`Use suggested weight ${formatMetric(suggestedWeight)} kg for ${name}`}
                    className="inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1.5 text-[11px] font-bold text-on-accent transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                  >
                    Try {formatMetric(suggestedWeight)} kg
                  </button>
                </div>
              )}

              <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: item.sets }, (_, column) => {
                  const reps = cells[column] ?? ''
                  const weight = weightCells[column] ?? ''
                  const hasValue = reps !== '' || weight !== ''
                  const ghostRepsRaw = previous?.result.values[column]
                  const ghostReps =
                    typeof ghostRepsRaw === 'number' && Number.isFinite(ghostRepsRaw)
                      ? String(ghostRepsRaw)
                      : null
                  const ghostWeightRaw = previous?.result.weights?.[column]
                  const ghostWeight =
                    typeof ghostWeightRaw === 'number' && Number.isFinite(ghostWeightRaw)
                      ? formatMetric(ghostWeightRaw)
                      : null
                  const isPr = isPrSet(item.exerciseId, reps, weight)
                  return (
                    <div
                      key={column}
                      className={`rounded-2xl border p-2 text-center transition duration-200 focus-within:border-ink/25 focus-within:bg-surface focus-within:shadow-card ${
                        hasValue
                          ? 'border-ink/15 bg-surface shadow-card'
                          : 'border-line/60 bg-surface/70'
                      }`}
                    >
                      <div className="flex items-center justify-center gap-1">
                        <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
                          Set {column + 1}
                        </p>
                        {isPr && (
                          <span
                            title="Personal record"
                            className="rounded-full bg-pastel-butter/60 px-1.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-data-strength"
                          >
                            PR
                          </span>
                        )}
                      </div>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={reps}
                        onChange={(event) =>
                          updateValue(item.exerciseId, column, event.target.value)
                        }
                        onBlur={() => save(false)}
                        autoComplete="off"
                        placeholder={ghostReps ?? '–'}
                        aria-label={`${name} set ${column + 1}`}
                        className="mt-0.5 block h-10 w-full rounded-xl bg-transparent px-1 text-center font-stat text-[23px] font-bold tabular-nums text-ink outline-none placeholder:font-semibold placeholder:text-ink-4 focus:bg-surface focus:ring-2 focus:ring-ink/10"
                      />
                      {weightMode && (
                        <div className="relative mt-1">
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={weight}
                            onChange={(event) =>
                              updateWeight(item.exerciseId, column, event.target.value)
                            }
                            autoComplete="off"
                            placeholder={ghostWeight ?? '–'}
                            aria-label={`${name} set ${column + 1} weight (kg)`}
                            className="block h-8 w-full rounded-full border border-line/70 bg-surface pl-2 pr-6 text-center text-[12px] font-semibold tabular-nums text-ink outline-none transition placeholder:font-medium placeholder:text-ink-4 focus:border-ink/20 focus:ring-2 focus:ring-ink/10"
                          />
                          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-ink-3">
                            kg
                          </span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      <div className="sticky bottom-0 z-10 -mx-5 -mb-6 mt-5 flex items-center justify-between gap-3 border-t border-line/70 bg-surface px-5 pb-[max(0.875rem,env(safe-area-inset-bottom))] pt-3.5 sm:-mx-7 sm:-mb-7 sm:px-7 sm:pb-3.5">
        <div>
          {logSection && (
            <button
              type="button"
              onClick={() => setConfirmingDelete(true)}
              className={dangerBtn}
            >
              <Trash2 className="h-4 w-4" /> Delete log
            </button>
          )}
        </div>
        <button type="button" onClick={() => save(true)} disabled={!hasAnyValue} className={primaryBtn}>
          <Check className="h-4 w-4" strokeWidth={3} /> {logSection ? 'Update log' : 'Save log'}
        </button>
      </div>
      {confirmingDelete && (
        <ConfirmDialog
          title={`Delete ${TYPE_META[type].label} log?`}
          message="This removes the saved sets for this workout. The plan stays."
          confirmLabel="Delete log"
          onCancel={() => setConfirmingDelete(false)}
          onConfirm={() => {
            setConfirmingDelete(false)
            onDelete()
          }}
        />
      )}
    </div>
  )
}
