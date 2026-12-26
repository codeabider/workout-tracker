import { Ruler, Scale } from 'lucide-react'
import {
  MEASUREMENT_FIELDS,
  flexGain,
  formatMeasurement,
  isEmptyMeasurements,
  unitLabel,
} from '../lib/measurements'
import { formatMetric } from '../lib/format'
import type { BodyMeasurements, MeasurementUnit } from '../types'

/** Read-only body check-in for a day: body weight + measurements, in the display unit. */
export function BodyStatsSummary({
  bodyWeight,
  measurements,
  unit,
}: {
  bodyWeight?: number
  measurements?: BodyMeasurements
  unit: MeasurementUnit
}) {
  const hasMeasurements = !isEmptyMeasurements(measurements)
  if (bodyWeight === undefined && !hasMeasurements) {
    return (
      <p className="text-[13px] leading-relaxed text-ink-3">
        No body check-in for this day.
        <span className="block text-[12px]">Open the day to add weight &amp; measurements.</span>
      </p>
    )
  }

  const filled = MEASUREMENT_FIELDS.filter((field) => measurements?.[field.key] !== undefined)

  return (
    <ul className="space-y-2.5">
      <li className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
          <Scale className="h-3.5 w-3.5" /> Body weight
        </span>
        <span className="text-[13px] font-semibold tabular-nums text-ink">
          {bodyWeight === undefined ? 'Not logged' : `${formatMetric(bodyWeight)} kg`}
        </span>
      </li>
      {hasMeasurements && (
        <li>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
            <Ruler className="h-3.5 w-3.5" /> Measurements
          </span>
          <ul className="mt-1.5 space-y-1.5">
            {filled.map((field) => (
              <li key={field.key} className="flex items-baseline justify-between gap-2 leading-tight">
                <span className="text-[12.5px] font-medium text-ink-2">{field.label}</span>
                <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-ink">
                  {formatMeasurement(measurements?.[field.key] as number, unit)}{' '}
                  <span className="text-[11px] font-medium text-ink-3">{unitLabel(unit)}</span>
                </span>
              </li>
            ))}
            {(['left', 'right'] as const).map((side) => {
              const gain = measurements ? flexGain(measurements, side, unit) : null
              return gain === null ? null : (
                <li key={side} className="flex items-baseline justify-between gap-2 leading-tight">
                  <span className="text-[12.5px] font-medium text-ink-2">
                    {side === 'left' ? 'Left' : 'Right'} flex gain
                  </span>
                  <span className="shrink-0 text-[12.5px] font-semibold tabular-nums text-ink">
                    +{formatMetric(gain)}{' '}
                    <span className="text-[11px] font-medium text-ink-3">{unitLabel(unit)}</span>
                  </span>
                </li>
              )
            })}
          </ul>
        </li>
      )}
    </ul>
  )
}
