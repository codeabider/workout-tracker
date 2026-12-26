import { ArrowRight } from 'lucide-react'
import { WEEKDAY_SHORT, addDays, isToday, toISO } from '../lib/date'
import { isEmptyMeasurements } from '../lib/measurements'
import type { BodyMeasurements, BodyProfile, MeasurementUnit } from '../types'
import { BodyStatsSummary } from './BodyStatsSummary'

interface BodyWeekViewProps {
  weekStart: Date
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  onOpenDay: (date: Date) => void
}

/** Body tracker, Week page: one card per day (Mon-first) with that day's weight + measurements. */
export function BodyWeekView({
  weekStart,
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  onOpenDay,
}: BodyWeekViewProps) {
  const days = Array.from({ length: 7 }, (_, index) => addDays(weekStart, index))
  const loggedDays = days.filter((date) => {
    const iso = toISO(date)
    return bodyWeights[iso] !== undefined || !isEmptyMeasurements(bodyMeasurements[iso])
  }).length

  return (
    <div>
      <p className="mb-4 text-[13px] text-ink-2">
        {loggedDays} of 7 days logged this week. Open a day to add or edit its weight &amp; measurements.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {days.map((date) => {
          const iso = toISO(date)
          const today = isToday(date)
          const hasBody =
            bodyWeights[iso] !== undefined || !isEmptyMeasurements(bodyMeasurements[iso])
          return (
            <button
              key={iso}
              type="button"
              onClick={() => onOpenDay(date)}
              aria-label={`Open body check-in for ${WEEKDAY_SHORT[date.getDay()]} ${date.getDate()}${hasBody ? ', logged' : ''}`}
              className={`group flex w-full flex-col rounded-[26px] border bg-surface p-4 text-left transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:min-h-[190px] sm:p-5 ${
                today
                  ? 'border-transparent bg-[linear-gradient(180deg,rgba(255,106,31,0.10),rgba(255,106,31,0)_46%)] shadow-[0_22px_44px_-24px_rgba(255,90,31,0.6)] ring-2 ring-[#ff6a1f]/70 dark:bg-[linear-gradient(180deg,rgba(255,129,100,0.12),rgba(255,129,100,0)_46%)] dark:ring-[#ff8164]/60'
                  : 'border-line/70 shadow-card hover:-translate-y-0.5 hover:border-line-strong/60 hover:shadow-lift'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-baseline gap-2 sm:flex-col sm:items-start sm:gap-1">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-[0.16em] sm:text-[11px] ${
                      today ? 'text-[#d63a1f] dark:text-[#ff8164]' : 'text-ink-3'
                    }`}
                  >
                    {WEEKDAY_SHORT[date.getDay()]}
                  </span>
                  <span className="text-[24px] font-bold leading-none tracking-[-0.035em] text-ink sm:text-[32px]">
                    {date.getDate()}
                  </span>
                </div>
                {today && (
                  <span className="brand-gradient rounded-full px-2.5 py-1 text-[11px] font-bold text-white shadow-[0_6px_14px_-6px_rgba(255,90,31,0.8)]">
                    Today
                  </span>
                )}
              </div>

              <div className="mt-3.5 flex-1 sm:mt-4">
                <BodyStatsSummary
                  bodyWeight={bodyWeights[iso]}
                  measurements={bodyMeasurements[iso]}
                  profile={profile}
                  unit={measurementUnit}
                />
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-line/70 pt-3">
                <span className="min-w-0 text-[13px] font-semibold leading-tight tracking-[-0.01em] text-ink transition-colors group-hover:text-accent">
                  {hasBody ? 'Edit check-in' : 'Log check-in'}
                </span>
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition duration-200 group-hover:bg-ink group-hover:text-canvas">
                  <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
