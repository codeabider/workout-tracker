import { useState, type ReactNode } from 'react'
import { ArrowDownRight, ArrowUpRight, Minus, Percent, Ruler, Scale, Trash2 } from 'lucide-react'
import { formatMonthDay, parseISODate, toISO } from '../lib/date'
import {
  MEASUREMENT_FIELDS,
  bodyFatCategory,
  bodyFatHistory,
  flexGain,
  formatMeasurement,
  measurementEntries,
  previousMeasurementEntry,
  profileNeedsSetup,
  toDisplay,
  unitLabel as measurementUnitLabel,
} from '../lib/measurements'
import { formatMetric } from '../lib/format'
import { bodyWeightEntries } from '../lib/progress'
import type { BodyMeasurements, BodyProfile, MeasurementKey, MeasurementUnit } from '../types'
import { BodyMeasurementsForm, MeasurementUnitToggle } from './BodyMeasurementsForm'
import { BodyWeightInput } from './BodyWeightInput'
import { ProfileForm } from './ProfileForm'
import { LineTrendChart, type TrendPoint } from './ProgressCharts'

interface BodyTrendsProps {
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  profile?: BodyProfile
  measurementUnit: MeasurementUnit
  onSaveBodyWeight: (iso: string, weight: number | null) => void
  onSaveMeasurements: (iso: string, measurements: BodyMeasurements | null) => void
  onChangeMeasurementUnit: (unit: MeasurementUnit) => void
  onSaveProfile: (profile: BodyProfile) => void
}

const CARD_CLASS =
  'min-w-0 rounded-[28px] border border-line/70 bg-surface p-5 shadow-card sm:p-6'

function EmptyState({ children }: { children: ReactNode }) {
  return (
    <p className="mt-5 rounded-[20px] border border-dashed border-line-strong px-4 py-8 text-center text-[13px] leading-relaxed text-ink-3">
      {children}
    </p>
  )
}

export function BodyTrends({
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  onSaveBodyWeight,
  onSaveMeasurements,
  onChangeMeasurementUnit,
  onSaveProfile,
}: BodyTrendsProps) {
  const [today] = useState(() => new Date())
  const todayIso = toISO(today)
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [selectedField, setSelectedField] = useState<MeasurementKey>('waist')

  const mEntries = measurementEntries(bodyMeasurements)
  const bfEntries = bodyFatHistory(bodyMeasurements, bodyWeights, profile)
  const latestEntry = mEntries[mEntries.length - 1]
  const firstEntry = mEntries[0]
  const selectedPrevious = previousMeasurementEntry(bodyMeasurements, selectedDate)
  const latestBf = bfEntries[bfEntries.length - 1]
  const firstBf = bfEntries[0]
  const bfDelta = latestBf && firstBf ? Math.round((latestBf.pct - firstBf.pct) * 10) / 10 : null

  const fieldDef = MEASUREMENT_FIELDS.find((f) => f.key === selectedField) ?? MEASUREMENT_FIELDS[0]
  const fieldPoints: TrendPoint[] = mEntries
    .filter((entry) => entry.measurements[selectedField] !== undefined)
    .map((entry) => {
      const cm = entry.measurements[selectedField] as number
      const date = parseISODate(entry.date)
      return {
        date: entry.date,
        value: toDisplay(cm, measurementUnit),
        tooltip: `${date ? formatMonthDay(date) : entry.date}: ${formatMeasurement(cm, measurementUnit)} ${measurementUnitLabel(measurementUnit)}`,
      }
    })
  const latestField = fieldPoints[fieldPoints.length - 1]
  const firstField = fieldPoints[0]
  const fieldDelta =
    latestField && firstField ? Math.round((latestField.value - firstField.value) * 10) / 10 : null
  const bfPoints: TrendPoint[] = bfEntries.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.pct,
      tooltip: `${date ? formatMonthDay(date) : entry.date}: ${formatMetric(entry.pct)}% body fat (${entry.method === 'navy' ? 'Navy' : 'BMI estimate'})`,
    }
  })
  const entries = bodyWeightEntries(bodyWeights)
  const latestWeight = entries[entries.length - 1]
  const firstWeight = entries[0]
  const latestDelta =
    latestWeight && firstWeight
      ? Math.round((latestWeight.weight - firstWeight.weight) * 100) / 100
      : 0
  const firstWeightDate = firstWeight ? parseISODate(firstWeight.date) : null

  const bodyPoints: TrendPoint[] = entries.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.weight,
      tooltip: `${date ? formatMonthDay(date) : entry.date}: ${formatMetric(entry.weight)} kg`,
    }
  })

  return (
    <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
      <section className={CARD_CLASS} aria-labelledby="progress-body-weight-title">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3">
            <span className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-white shadow-[0_10px_20px_-10px_rgba(255,90,31,0.75)]">
              <Scale className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div>
              <h2
                id="progress-body-weight-title"
                className="text-[17px] font-bold tracking-[-0.02em] text-ink"
              >
                Body weight
              </h2>
              <p className="text-xs text-ink-3">Daily check-in in kilograms</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
              Today
            </span>
            <BodyWeightInput
              value={bodyWeights[todayIso]}
              onSave={(weight) => onSaveBodyWeight(todayIso, weight)}
              ariaLabel="Today's body weight (kg)"
            />
          </div>
        </div>

        {latestWeight ? (
          <>
            <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                  Latest
                </p>
                <p
                  className="mt-1.5 flex items-baseline gap-1.5 text-[40px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink sm:text-[44px]"
                  data-testid="latest-body-weight"
                >
                  {formatMetric(latestWeight.weight)}
                  <span className="text-[15px] font-semibold tracking-normal text-ink-3">kg</span>
                </p>
                <p className="mt-2 text-xs font-medium text-ink-3">
                  {(() => {
                    const date = parseISODate(latestWeight.date)
                    return date ? formatMonthDay(date) : latestWeight.date
                  })()}
                </p>
              </div>
              {entries.length > 1 && (
                <p
                  className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold tabular-nums text-ink-2"
                  data-testid="body-weight-change"
                >
                  {latestDelta === 0
                    ? `No change since ${firstWeightDate ? formatMonthDay(firstWeightDate) : firstWeight.date}`
                    : `${latestDelta > 0 ? '+' : ''}${formatMetric(latestDelta)} kg since ${firstWeightDate ? formatMonthDay(firstWeightDate) : firstWeight.date}`}
                </p>
              )}
            </div>
            <div className="mt-5">
              <LineTrendChart
                points={bodyPoints}
                colorClass="text-[#ff375f] dark:text-[#ff6b8a]"
                ariaLabel={`Body weight trend in kilograms: ${bodyPoints.map((point) => point.tooltip).join(', ')}`}
              />
            </div>
          </>
        ) : (
          <EmptyState>
            Log today's weight above or add it when saving a workout to start your trend.
          </EmptyState>
        )}
      </section>

      <section className={`${CARD_CLASS} lg:col-span-2`} aria-labelledby="progress-measurements-title">
        <div className="flex flex-wrap items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-teal-500/10 text-teal-600 dark:bg-teal-400/10 dark:text-teal-400">
            <Ruler className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h2 id="progress-measurements-title" className="text-[17px] font-bold tracking-[-0.02em] text-ink">
              Body measurements
            </h2>
            <p className="text-xs text-ink-3">Chest, waist, neck &amp; biceps — stored in cm, shown in your unit</p>
          </div>
          <div className="ml-auto">
            <MeasurementUnitToggle unit={measurementUnit} onChange={onChangeMeasurementUnit} />
          </div>
        </div>

        <div className="mt-5">
          <ProfileForm profile={profile} unit={measurementUnit} onSave={onSaveProfile} />
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="min-w-0">
            <label className="flex w-full items-center gap-2.5">
              <span className="shrink-0 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">Log for</span>
              <input
                type="date"
                value={selectedDate}
                max={todayIso}
                onChange={(event) => event.target.value && setSelectedDate(event.target.value)}
                aria-label="Measurement date"
                className="min-w-0 flex-1 rounded-full border border-line bg-surface-2 px-3.5 py-2 text-xs font-semibold text-ink outline-none transition focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5"
              />
            </label>
            <div className="mt-4 rounded-[22px] bg-surface-2/50 p-4 ring-1 ring-line/60">
              <BodyMeasurementsForm
                key={selectedDate}
                value={bodyMeasurements[selectedDate]}
                previous={selectedPrevious?.measurements}
                previousDate={selectedPrevious?.date}
                unit={measurementUnit}
                onSave={(measurements) => onSaveMeasurements(selectedDate, measurements)}
              />
            </div>
          </div>

          <div className="min-w-0 space-y-5">
            <div className="rounded-[22px] bg-surface-2/50 p-4 ring-1 ring-line/60">
              <div className="flex items-center gap-2">
                <Percent className="h-4 w-4 text-ink-3" />
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Body fat estimate</h3>
              </div>
              {latestBf ? (
                <>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
                    <p className="text-[38px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink">
                      {formatMetric(latestBf.pct)}
                      <span className="text-[15px] font-semibold text-ink-3">%</span>
                    </p>
                    <div className="text-right">
                      <p className="text-xs font-semibold text-ink-2">
                        {bodyFatCategory(profile?.sex ?? 'male', latestBf.pct)} ·{' '}
                        {latestBf.method === 'navy' ? 'Navy' : 'BMI estimate'}
                      </p>
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        {(() => { const d = parseISODate(latestBf.date); return d ? formatMonthDay(d) : latestBf.date })()}
                        {bfEntries.length > 1 && bfDelta !== null && (
                          <> · {bfDelta === 0 ? 'no change' : `${bfDelta > 0 ? '+' : ''}${formatMetric(bfDelta)} pts since first`}</>
                        )}
                      </p>
                    </div>
                  </div>
                  {bfPoints.length > 1 && (
                    <div className="mt-3">
                      <LineTrendChart
                        points={bfPoints}
                        colorClass="text-[#bf5af2] dark:text-[#c98bff]"
                        ariaLabel={`Body fat estimate trend: ${bfPoints.map((p) => p.tooltip).join(', ')}`}
                      />
                    </div>
                  )}
                  <p className="mt-2 text-[11px] leading-relaxed text-ink-3">
                    {latestBf.method === 'navy'
                      ? `US Navy circumference estimate from waist, neck${profile?.sex === 'female' ? ', hip' : ''} & height — not a lab measurement.`
                      : 'Age-adjusted BMI estimate from weight, height, sex and age. Add waist, neck & height measurements for a Navy estimate.'}
                  </p>
                </>
              ) : profileNeedsSetup(profile) ? (
                <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
                  Add your <strong>sex, age and height</strong> in your profile above to start
                  estimating body fat from your weight and measurements.
                </p>
              ) : (
                <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
                  Log a weight for the BMI-based estimate, or log{' '}
                  {profile?.sex === 'female' ? 'waist, neck & hip' : 'waist & neck'} on the same
                  day for the Navy estimate.
                </p>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Trend</h3>
                <label className="flex items-center gap-2">
                  <span className="sr-only">Measurement</span>
                  <select
                    value={selectedField}
                    onChange={(event) => setSelectedField(event.target.value as MeasurementKey)}
                    aria-label="Measurement trend"
                    className="rounded-full border border-line bg-surface-2 px-3 py-1.5 text-xs font-semibold text-ink outline-none focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5"
                  >
                    {MEASUREMENT_FIELDS.map((field) => (
                      <option key={field.key} value={field.key}>{field.label}</option>
                    ))}
                  </select>
                </label>
              </div>
              {latestField ? (
                <>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
                    <p className="text-[26px] font-bold leading-none tracking-[-0.03em] tabular-nums text-ink">
                      {formatMetric(latestField.value)} <span className="text-xs font-semibold text-ink-3">{measurementUnitLabel(measurementUnit)}</span>
                    </p>
                    {fieldPoints.length > 1 && fieldDelta !== null && (
                      <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${fieldDelta > 0 ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400' : fieldDelta < 0 ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400' : 'bg-surface-2 text-ink-2'}`}>
                        {fieldDelta > 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : fieldDelta < 0 ? <ArrowDownRight className="h-3.5 w-3.5" /> : <Minus className="h-3.5 w-3.5" />}
                        {fieldDelta === 0 ? 'No change' : `${fieldDelta > 0 ? '+' : ''}${formatMetric(fieldDelta)} ${measurementUnitLabel(measurementUnit)} since first`}
                      </span>
                    )}
                  </div>
                  <div className="mt-2">
                    <LineTrendChart
                      points={fieldPoints}
                      colorClass="text-teal-600 dark:text-teal-400"
                      ariaLabel={`${fieldDef.label} trend in ${measurementUnitLabel(measurementUnit)}: ${fieldPoints.map((p) => p.tooltip).join(', ')}`}
                    />
                  </div>
                </>
              ) : (
                <EmptyState>Log {fieldDef.label.toLowerCase()} above to start its trend.</EmptyState>
              )}
            </div>

            {latestEntry && firstEntry && (
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Latest vs first</h3>
                <ul className="mt-2.5 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface-2/50 ring-1 ring-line/60">
                  {MEASUREMENT_FIELDS.filter((f) => latestEntry.measurements[f.key] !== undefined).map((field) => {
                    const latest = latestEntry.measurements[field.key] as number
                    const first = firstEntry.measurements[field.key]
                    const delta = first === undefined ? null : Math.round((toDisplay(latest, measurementUnit) - toDisplay(first, measurementUnit)) * 10) / 10
                    return (
                      <li key={field.key} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                        <span className="font-semibold text-ink">{field.label}</span>
                        <span className="tabular-nums text-ink-2">
                          {formatMeasurement(latest, measurementUnit)} {measurementUnitLabel(measurementUnit)}
                          {delta !== null && firstEntry.date !== latestEntry.date && (
                            <span className="ml-2 font-semibold text-ink-3">
                              {delta === 0 ? '±0' : `${delta > 0 ? '+' : ''}${formatMetric(delta)}`}
                            </span>
                          )}
                        </span>
                      </li>
                    )
                  })}
                  {(['left', 'right'] as const).map((side) => {
                    const gain = flexGain(latestEntry.measurements, side, measurementUnit)
                    return gain === null ? null : (
                      <li key={side} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                        <span className="font-semibold text-ink">{side === 'left' ? 'Left' : 'Right'} flex gain</span>
                        <span className="tabular-nums text-ink-2">+{formatMetric(gain)} {measurementUnitLabel(measurementUnit)}</span>
                      </li>
                    )
                  })}
                </ul>
                <p className="mt-2 text-[11px] text-ink-3">
                  Latest {(() => { const d = parseISODate(latestEntry.date); return d ? formatMonthDay(d) : latestEntry.date })()}
                  {firstEntry.date !== latestEntry.date && <> · first {(() => { const d = parseISODate(firstEntry.date); return d ? formatMonthDay(d) : firstEntry.date })()}</>}
                </p>
              </div>
            )}
          </div>
        </div>

        {mEntries.length > 0 && (
          <div className="mt-5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">History</h3>
            <ul className="mt-2.5 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface-2/50 ring-1 ring-line/60">
              {[...mEntries].reverse().slice(0, 6).map((entry) => {
                const date = parseISODate(entry.date)
                const bf = bfEntries.find((b) => b.date === entry.date)
                return (
                  <li key={entry.date} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-2.5 text-xs">
                    <button type="button" onClick={() => setSelectedDate(entry.date)} className="font-semibold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded">
                      {date ? formatMonthDay(date) : entry.date}
                      {entry.date === selectedDate && <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-teal-600 dark:text-teal-400">Editing</span>}
                    </button>
                    <span className="flex flex-wrap items-center justify-end gap-x-3 gap-y-0.5 tabular-nums text-ink-2">
                      {MEASUREMENT_FIELDS.filter((f) => entry.measurements[f.key] !== undefined).map((f) => (
                        <span key={f.key}>{f.shortLabel} {formatMeasurement(entry.measurements[f.key] as number, measurementUnit)}</span>
                      ))}
                      {bf && <span className="font-semibold">{formatMetric(bf.pct)}% BF</span>}
                      <button
                        type="button"
                        aria-label={`Delete measurements for ${entry.date}`}
                        onClick={() => onSaveMeasurements(entry.date, null)}
                        className="flex h-6 w-6 items-center justify-center rounded-full text-ink-3 transition hover:bg-rose-500/10 hover:text-rose-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </span>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>

    </div>
  )
}
