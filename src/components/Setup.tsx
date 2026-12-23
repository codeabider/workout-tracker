import { useState } from 'react'
import { Check, ChevronLeft, X } from 'lucide-react'
import { MON_FIRST, WEEKDAY_LONG, WEEKDAY_SHORT } from '../lib/date'
import { DAY_TYPES, TYPE_META } from '../lib/typeMeta'
import { primaryBtn, secondaryBtn } from '../lib/ui'
import type { DayType } from '../types'

export interface SetupResult {
  workoutDays: number[]
  types: Record<number, DayType>
}

interface SetupProps {
  initialDays?: number[]
  initialTypes?: Record<number, DayType>
  onComplete: (result: SetupResult) => void
  onCancel?: () => void
}

export function Setup({ initialDays, initialTypes, onComplete, onCancel }: SetupProps) {
  const isEditing = Boolean(initialDays && initialDays.length > 0)
  const [step, setStep] = useState<'days' | 'types'>('days')
  const [selected, setSelected] = useState<number[]>(() =>
    MON_FIRST.filter((day) => initialDays?.includes(day)),
  )
  const [types, setTypes] = useState<Record<number, DayType>>(() => ({ ...(initialTypes ?? {}) }))

  const orderedSelected = MON_FIRST.filter((day) => selected.includes(day))

  function toggleDay(day: number) {
    setSelected((prev) => (prev.includes(day) ? prev.filter((item) => item !== day) : [...prev, day]))
  }

  function finish() {
    const finalTypes: Record<number, DayType> = {}
    for (const day of orderedSelected) {
      finalTypes[day] = types[day] ?? 'strength'
    }
    onComplete({ workoutDays: orderedSelected, types: finalTypes })
  }

  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            {isEditing ? 'Schedule' : `Step ${step === 'days' ? 1 : 2} of 2`}
          </p>
          <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
            {step === 'days' ? 'Which days do you work out?' : 'What kind of workout is each day?'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
            {step === 'days'
              ? 'Pick the days you usually train. Your schedule is saved on this device.'
              : 'Choose strength, cardio, or recovery for every selected day. You can change this later.'}
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="-mr-1 -mt-1 rounded-full p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {step === 'days' ? (
        <>
          <div className="mt-6 grid grid-cols-7 gap-1.5 sm:gap-2">
            {MON_FIRST.map((day) => {
              const isSelected = selected.includes(day)
              return (
                <button
                  key={day}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleDay(day)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 sm:py-4 ${
                    isSelected
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-md shadow-indigo-600/25 dark:border-indigo-500 dark:bg-indigo-500 dark:shadow-indigo-500/30'
                      : 'border-slate-200 bg-white text-slate-500 hover:border-indigo-300 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300 dark:hover:border-indigo-400 dark:hover:text-indigo-300'
                  }`}
                >
                  <span className="text-xs font-bold uppercase tracking-wide sm:text-sm">
                    {WEEKDAY_SHORT[day]}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      isSelected
                        ? 'border-white bg-white text-indigo-600'
                        : 'border-slate-200 text-transparent dark:border-slate-600'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                </button>
              )
            })}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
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
          <div className="mt-6 space-y-2.5">
            {orderedSelected.map((day) => (
              <div
                key={day}
                className="flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-700/80 dark:bg-slate-800/50 sm:flex-row sm:items-center sm:justify-between sm:p-4"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {WEEKDAY_LONG[day]}
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {DAY_TYPES.map((type) => {
                    const meta = TYPE_META[type]
                    const Icon = meta.Icon
                    const active = (types[day] ?? 'strength') === type
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTypes((prev) => ({ ...prev, [day]: type }))}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 py-2 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-900 ${
                          active
                            ? meta.active
                            : 'border-transparent bg-white text-slate-500 hover:border-slate-200 hover:text-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        {meta.label}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-5 dark:border-slate-800">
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
