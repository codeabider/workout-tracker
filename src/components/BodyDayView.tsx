import { Percent, Ruler, Scale } from 'lucide-react'
import { formatMonthDay, isToday, parseISODate, toISO } from '../lib/date'
import { formatMetric } from '../lib/format'
import {
  bodyFatHistory,
  previousMeasurementEntry,
  type BodyFatMethod,
  type MeasurementEntry,
} from '../lib/measurements'
import type { BodyMeasurements, BodyProfile, MeasurementUnit } from '../types'
import { BodyMeasurementsForm, MeasurementUnitToggle } from './BodyMeasurementsForm'
import { BodyWeightInput } from './BodyWeightInput'

interface BodyDayViewProps {
  date: Date
  bodyWeight?: number
  measurements?: BodyMeasurements
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  bodyFatMethod?: BodyFatMethod
  /** Flatter layout without the card header when rendered inside the Day dialog. */
  embedded?: boolean
  onSaveBodyWeight: (weight: number | null) => void
  onSaveMeasurements: (measurements: BodyMeasurements | null) => void
  onChangeMeasurementUnit: (unit: MeasurementUnit) => void
}

/** Body tracker, Log page: weight + measurements for one day. */
export function BodyDayView({
  date,
  bodyWeight,
  measurements,
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  bodyFatMethod = 'navy',
  embedded = false,
  onSaveBodyWeight,
  onSaveMeasurements,
  onChangeMeasurementUnit,
}: BodyDayViewProps) {
  const iso = toISO(date)
  const today = isToday(date)
  const previous: MeasurementEntry | null = previousMeasurementEntry(bodyMeasurements, iso)
  const bfEntries = bodyFatHistory(bodyMeasurements, bodyWeights, profile, bodyFatMethod)
  const latestBf = bfEntries[bfEntries.length - 1]
  const latestBfDate = latestBf ? parseISODate(latestBf.date) : null

  return (
    <div className={embedded ? 'space-y-4' : 'mx-auto max-w-3xl space-y-3.5'}>
      {latestBf && (
        <div className="flex items-center gap-3 rounded-[24px] border border-line/70 bg-surface px-4 py-3 shadow-card sm:px-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-purple-500/10 text-purple-600 dark:bg-purple-400/10 dark:text-purple-400">
            <Percent className="h-[18px] w-[18px]" strokeWidth={2.2} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold tracking-[-0.01em] text-ink">
              Body fat estimate · {formatMetric(latestBf.pct)}%{' '}
              <span className="text-[11px] font-medium text-ink-3">
                ({latestBf.method === 'navy' ? 'Navy' : 'BMI'})
              </span>
            </p>
            <p className="truncate text-[11px] text-ink-3">
              Latest estimate{latestBfDate ? ` · ${formatMonthDay(latestBfDate)}` : ''}
              {latestBf.date === iso ? ' · for this day' : ''}
            </p>
          </div>
        </div>
      )}

      <div
        className={
          embedded
            ? 'space-y-4'
            : 'rounded-[28px] border border-line/70 bg-surface p-4 shadow-card sm:p-6'
        }
      >
        {embedded ? (
          <div className="flex items-center justify-end">
            <MeasurementUnitToggle unit={measurementUnit} onChange={onChangeMeasurementUnit} />
          </div>
        ) : (
          <div className="flex flex-wrap items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#ff6a1f]/10 text-[#d63a1f] dark:bg-[#ff8164]/10 dark:text-[#ff9a80]">
              <Scale className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2 className="text-[17px] font-bold tracking-[-0.02em] text-ink">
                Body check-in{isToday(date) ? ' · Today' : ''}
              </h2>
              <p className="text-xs text-ink-3">Weight and measurements for this day</p>
            </div>
            <div className="ml-auto">
              <MeasurementUnitToggle unit={measurementUnit} onChange={onChangeMeasurementUnit} />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-surface-2/50 px-4 py-3 ring-1 ring-line/60">
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Scale className="h-4 w-4 text-ink-3" /> Body weight
            <span className="text-[11px] font-medium text-ink-3">· kg</span>
          </p>
          <BodyWeightInput
            value={bodyWeight}
            onSave={onSaveBodyWeight}
            ariaLabel={`Body weight for ${formatMonthDay(date)} (kg)`}
          />
        </div>

        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-ink">
            <Ruler className="h-4 w-4 text-ink-3" /> Measurements
            <span className="text-[11px] font-medium text-ink-3">· chest, waist, neck &amp; biceps</span>
          </p>
          <div className="mt-3">
            <BodyMeasurementsForm
              key={iso}
              value={measurements}
              previous={previous?.measurements}
              previousDate={previous?.date}
              unit={measurementUnit}
              onSave={onSaveMeasurements}
            />
          </div>
        </div>

        {bodyWeights[iso] === undefined && !measurements && previous && (
          <p className="mt-4 text-[11.5px] text-ink-3">
            Nothing logged for this day yet — last check-in was {previous.date}.
          </p>
        )}
        {today && (
          <p className="mt-4 text-[11.5px] text-ink-3">
            Rest days count too — a weigh-in alone is a valid check-in.
          </p>
        )}
      </div>
    </div>
  )
}
