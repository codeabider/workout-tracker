import { useState } from 'react'
import { Check, ChevronLeft, Leaf, X } from 'lucide-react'
import { MON_FIRST, WEEKDAY_LONG, WEEKDAY_SHORT } from '../lib/date'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import { eyebrow, primaryBtn, secondaryBtn } from '../lib/ui'
import type { DayType } from '../types'

export interface SetupResult {
  workoutDays: number[]
  types: Record<number, DayType[]>
  dailyRecoveryWalk?: boolean
}

interface SetupProps {
  initialDays?: number[]
  initialTypes?: Record<number, DayType[]>
  onComplete: (result: SetupResult) => void
  onCancel?: () => void
}

const DEFAULT_TYPE: DayType = 'strength'

function canonicalTypes(types?: DayType[]): DayType[] {
  const selected = new Set<DayType>(types && types.length > 0 ? types : [DEFAULT_TYPE])
  return DAY_TYPES.filter((type) => selected.has(type))
}

export function Setup({ initialDays, initialTypes, onComplete, onCancel }: SetupProps) {
  const isEditing = Boolean(initialDays && initialDays.length > 0)
  const [step, setStep] = useState<'days' | 'types'>('days')
  const [selected, setSelected] = useState<number[]>(() =>
    MON_FIRST.filter((day) => initialDays?.includes(day)),
  )
  const [types, setTypes] = useState<Record<number, DayType[]>>(() => {
    const initial: Record<number, DayType[]> = {}
    for (const day of initialDays ?? []) {
      initial[day] = canonicalTypes(initialTypes?.[day])
    }
    return initial
  })
  const [dailyRecoveryWalk, setDailyRecoveryWalk] = useState(false)

  const orderedSelected = MON_FIRST.filter((day) => selected.includes(day))
  const recoveryWalkApplied =
    dailyRecoveryWalk &&
    MON_FIRST.every(
      (day) => selected.includes(day) && canonicalTypes(types[day]).includes('recovery'),
    )

  function toggleDay(day: number) {
    setSelected((prev) => (prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day]))
  }

  function toggleType(day: number, type: DayType) {
    setTypes((prev) => {
      const current = canonicalTypes(prev[day])
      if (current.includes(type)) {
        if (current.length === 1) return prev
        return { ...prev, [day]: current.filter((item) => item !== type) }
      }
      return { ...prev, [day]: canonicalTypes([...current, type]) }
    })
  }

  function addDailyRecoveryWalk() {
    setSelected(MON_FIRST)
    setTypes((prev) => {
      const next = { ...prev }
      for (const day of MON_FIRST) {
        next[day] = canonicalTypes([...(prev[day] ?? []), 'recovery'])
      }
      return next
    })
    setDailyRecoveryWalk(true)
  }

  function finish() {
    const finalTypes: Record<number, DayType[]> = {}
    for (const day of orderedSelected) {
      finalTypes[day] = canonicalTypes(types[day])
    }
    onComplete({
      workoutDays: orderedSelected,
      types: finalTypes,
      dailyRecoveryWalk,
    })
  }

  return (
    <div className="rounded-[32px] border border-line/70 bg-surface p-5 shadow-lift sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className={eyebrow}>{isEditing ? 'Schedule' : `Step ${step === 'days' ? 1 : 2} of 2`}</p>
          <h2 className="mt-2 text-[24px] font-bold leading-[1.1] tracking-[-0.03em] text-ink sm:text-[30px]">
            {step === 'days' ? 'Which days do you work out?' : 'What kinds of workouts are on each day?'}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-ink-2">
            {step === 'days'
              ? 'Pick the days you usually train. Your schedule is saved on this device.'
              : 'Choose one or more types for every selected day. You can change this later.'}
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <X className="h-[18px] w-[18px]" />
          </button>
        )}
      </div>

      {step === 'days' ? (
        <>
          <div className="mt-7 grid grid-cols-7 gap-1.5 sm:gap-2">
            {MON_FIRST.map((day) => {
              const isSelected = selected.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleDay(day)}
                  className={`flex flex-col items-center justify-center gap-2 rounded-[18px] border-2 py-3.5 transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface sm:gap-2.5 sm:rounded-[22px] sm:py-5 ${
                    isSelected
                      ? 'border-transparent bg-ink text-canvas shadow-[0_14px_28px_-16px_rgba(0,0,0,0.6)]'
                      : 'border-line bg-surface-2/50 text-ink-2 hover:border-line-strong hover:bg-surface-2 hover:text-ink'
                  }`}
                >
                  <span className="text-[11px] font-bold uppercase tracking-[0.08em] sm:text-xs">
                    {WEEKDAY_SHORT[day]}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 transition ${
                      isSelected
                        ? 'border-transparent bg-canvas text-ink'
                        : 'border-line-strong text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={3.5} />
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-line/70 pt-5">
            <p className="text-sm font-medium text-ink-2">
              {selected.length === 0
                ? 'Select at least one day'
                : `${selected.length} day${selected.length === 1 ? '' : 's'} per week`}
            </p>
            <button
              type="button"
              onClick={() => setStep('types')}
              disabled={selected.length === 0}
              className={primaryBtn}
            >
              Continue
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="mt-6 flex flex-col gap-3 rounded-[22px] border border-emerald-500/20 bg-emerald-500/5 p-4 dark:border-emerald-400/20 dark:bg-emerald-400/10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <Leaf className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-300" />
              <div>
                <p className="text-sm font-semibold text-ink">Daily recovery walk</p>
                <p className="mt-0.5 text-xs leading-relaxed text-ink-2">
                  Adds Recovery + Post-Dinner Incline Walk (1 set) to all 7 days.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={addDailyRecoveryWalk}
              disabled={recoveryWalkApplied}
              aria-label="Add daily recovery walk to all 7 days"
              className={`${secondaryBtn} shrink-0 px-3.5 py-2 text-xs`}
            >
              {recoveryWalkApplied ? (
                <Check className="h-4 w-4" strokeWidth={3} />
              ) : (
                <Leaf className="h-4 w-4" />
              )}
              {recoveryWalkApplied ? 'Added to all 7 days' : 'Add to all 7 days'}
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {orderedSelected.map((day) => {
              const dayTypes = canonicalTypes(types[day])
              return (
                <div
                  key={day}
                  className="flex flex-col gap-3 rounded-2xl border border-line/70 bg-surface-2/40 p-3.5 sm:flex-row sm:items-center sm:justify-between sm:p-4"
                >
                  <div className="min-w-0">
                    <p className="text-[15px] font-bold tracking-[-0.01em] text-ink">
                      {WEEKDAY_LONG[day]}
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-ink-3">
                      {dayTypes.length} type{dayTypes.length === 1 ? '' : 's'} selected
                    </p>
                  </div>
                  <div className="grid shrink-0 grid-cols-3 gap-1.5">
                    {DAY_TYPES.map((type) => {
                      const meta = TYPE_META[type]
                      const Icon = meta.Icon
                      const active = dayTypes.includes(type)
                      const locked = active && dayTypes.length === 1
                      return (
                        <button
                          key={type}
                          type="button"
                          aria-pressed={active}
                          aria-disabled={locked}
                          title={locked ? 'Each day needs at least one workout type' : undefined}
                          onClick={() => toggleType(day, type)}
                          className={`inline-flex items-center justify-center gap-1 rounded-full border-2 px-2 py-1.5 text-[11px] font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface min-[400px]:gap-1.5 min-[400px]:px-2.5 min-[400px]:text-xs sm:py-2 ${
                            active
                              ? meta.active
                              : 'border-transparent bg-surface text-ink-3 hover:border-line hover:text-ink'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0 min-[400px]:h-4 min-[400px]:w-4" strokeWidth={2.2} />
                          {meta.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-line/70 pt-5">
            <button type="button" onClick={() => setStep('days')} className={secondaryBtn}>
              <ChevronLeft className="h-4 w-4" /> Back
            </button>
            <button type="button" onClick={finish} className={primaryBtn}>
              <Check className="h-4 w-4" strokeWidth={3} />
              {isEditing ? 'Save schedule' : 'Start tracking'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
