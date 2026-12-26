import { useState, type ReactNode } from 'react'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Minus,
  Percent,
  Ruler,
  Scale,
  Trash2,
} from 'lucide-react'
import { formatMonthDay, formatPointDate, parseISODate, toISO } from '../lib/date'
import {
  MEASUREMENT_FIELDS,
  bmiCategory,
  bmiHistory,
  bodyFatCategory,
  bodyFatHistory,
  type BodyFatMethod,
  flexGain,
  formatMeasurement,
  measurementEntries,
  previousMeasurementEntry,
  profileNeedsSetup,
  toDisplay,
  unitLabel as measurementUnitLabel,
  waistToHeightCategory,
  waistToHeightHistory,
} from '../lib/measurements'
import { formatMetric } from '../lib/format'
import { bodyWeightEntries } from '../lib/progress'
import {
  filterByHistoryRange,
  formatHistoryRangeLabel,
  type HistoryRange,
} from '../lib/range'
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
  bodyFatMethod?: BodyFatMethod
  range: HistoryRange
  onChangeBodyFatMethod: (method: BodyFatMethod) => void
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

function shortDate(value: string): string {
  const date = parseISODate(value)
  return date ? formatMonthDay(date) : value
}

export function BodyTrends({
  bodyWeights,
  bodyMeasurements,
  profile,
  measurementUnit,
  bodyFatMethod = 'navy',
  range,
  onChangeBodyFatMethod,
  onSaveBodyWeight,
  onSaveMeasurements,
  onChangeMeasurementUnit,
  onSaveProfile,
}: BodyTrendsProps) {
  const [today] = useState(() => new Date())
  const todayIso = toISO(today)
  const [selectedDate, setSelectedDate] = useState(todayIso)
  const [selectedField, setSelectedField] = useState<MeasurementKey>('waist')
  const [compositionMetric, setCompositionMetric] = useState<'bmi' | 'whtr'>(() =>
    bmiHistory(bodyWeights, profile).length === 0 &&
    waistToHeightHistory(bodyMeasurements, profile).length > 0
      ? 'whtr'
      : 'bmi',
  )

  const rangeLabel = formatHistoryRangeLabel(range)
  const rangeLower = rangeLabel.toLowerCase()

  const mEntries = measurementEntries(bodyMeasurements)
  const allWeightEntries = bodyWeightEntries(bodyWeights)
  const rangeWeightEntries = filterByHistoryRange(allWeightEntries, range, today)
  const allBfEntries = bodyFatHistory(bodyMeasurements, bodyWeights, profile, bodyFatMethod)
  const rangeBfEntries = filterByHistoryRange(allBfEntries, range, today)

  const latestEntry = mEntries[mEntries.length - 1]
  const firstEntry = mEntries[0]
  const selectedPrevious = previousMeasurementEntry(bodyMeasurements, selectedDate)

  // Weight: latest is all-time; trend and delta use the selected history range.
  const latestWeight = allWeightEntries[allWeightEntries.length - 1]
  const firstWeightInRange = rangeWeightEntries[0]
  const weightDelta =
    rangeWeightEntries.length > 1 && latestWeight && firstWeightInRange
      ? Math.round((latestWeight.weight - firstWeightInRange.weight) * 100) / 100
      : null
  const firstWeightDate = firstWeightInRange ? parseISODate(firstWeightInRange.date) : null
  const bodyPoints: TrendPoint[] = rangeWeightEntries.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.weight,
      tooltip: `${date ? formatPointDate(date) : entry.date}: ${formatMetric(entry.weight)} kg`,
    }
  })

  // Body fat: latest estimate is all-time; chart points are range-filtered.
  const latestBf = allBfEntries[allBfEntries.length - 1]
  const firstBfInRange = rangeBfEntries[0]
  const bfDelta =
    latestBf && firstBfInRange && rangeBfEntries.length > 1
      ? Math.round((latestBf.pct - firstBfInRange.pct) * 10) / 10
      : null
  const bfPoints: TrendPoint[] = rangeBfEntries.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.pct,
      tooltip: `${date ? formatPointDate(date) : entry.date}: ${formatMetric(entry.pct)}% body fat (${entry.method === 'navy' ? 'Navy' : 'BMI estimate'})`,
    }
  })

  // Measurement trend: filtered to the selected range.
  const fieldDef = MEASUREMENT_FIELDS.find((f) => f.key === selectedField) ?? MEASUREMENT_FIELDS[0]
  const allFieldPoints: TrendPoint[] = mEntries
    .filter((entry) => entry.measurements[selectedField] !== undefined)
    .map((entry) => {
      const cm = entry.measurements[selectedField] as number
      const date = parseISODate(entry.date)
      return {
        date: entry.date,
        value: toDisplay(cm, measurementUnit),
        tooltip: `${date ? formatPointDate(date) : entry.date}: ${formatMeasurement(cm, measurementUnit)} ${measurementUnitLabel(measurementUnit)}`,
      }
    })
  const fieldPoints = filterByHistoryRange(allFieldPoints, range, today)
  const latestField = fieldPoints[fieldPoints.length - 1]
  const firstField = fieldPoints[0]
  const fieldDelta =
    latestField && firstField ? Math.round((latestField.value - firstField.value) * 10) / 10 : null

  // BMI and waist-to-height trends from profile height.
  const bmiAll = bmiHistory(bodyWeights, profile)
  const whtrAll = waistToHeightHistory(bodyMeasurements, profile)
  const bmiPointsAll: TrendPoint[] = bmiAll.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.bmi,
      tooltip: `${date ? formatPointDate(date) : entry.date}: BMI ${formatMetric(entry.bmi)}`,
    }
  })
  const bmiPoints = filterByHistoryRange(bmiPointsAll, range, today)
  const latestBmi = bmiAll[bmiAll.length - 1]
  const firstBmiInRange = bmiPoints[0]
  const bmiDelta =
    latestBmi && firstBmiInRange && bmiPoints.length > 1
      ? Math.round((latestBmi.bmi - firstBmiInRange.value) * 10) / 10
      : null

  const whtrPointsAll: TrendPoint[] = whtrAll.map((entry) => {
    const date = parseISODate(entry.date)
    return {
      date: entry.date,
      value: entry.ratio,
      tooltip: `${date ? formatPointDate(date) : entry.date}: waist-to-height ${entry.ratio.toFixed(2)}`,
    }
  })
  const whtrPoints = filterByHistoryRange(whtrPointsAll, range, today)
  const latestWhtr = whtrAll[whtrAll.length - 1]
  const firstWhtrInRange = whtrPoints[0]
  const whtrDelta =
    latestWhtr && firstWhtrInRange && whtrPoints.length > 1
      ? Math.round((latestWhtr.ratio - firstWhtrInRange.value) * 100) / 100
      : null

  const composition =
    compositionMetric === 'bmi'
      ? {
          label: 'BMI',
          points: bmiPoints,
          hasAny: bmiAll.length > 0,
          latestValue: latestBmi ? formatMetric(latestBmi.bmi) : null,
          latestDate: latestBmi?.date ?? null,
          category: latestBmi ? bmiCategory(latestBmi.bmi) : null,
          delta: bmiDelta,
          deltaText:
            bmiDelta === null
              ? null
              : bmiDelta === 0
                ? `No change since ${shortDate(bmiPoints[0].date)}`
                : `${bmiDelta > 0 ? '+' : ''}${formatMetric(bmiDelta)} since ${shortDate(bmiPoints[0].date)}`,
          colorClass: 'text-[#0a84ff] dark:text-[#4da3ff]',
          band: { min: 18.5, max: 24.9 },
          guide: undefined,
          caption: 'Shaded band: healthy BMI range 18.5–24.9. BMI is a screening measure, not a diagnosis.',
          emptyAll: 'Log a body weight to start your BMI trend.',
          emptyRange: `No weight entries in ${rangeLower}. Choose a wider history range.`,
        }
      : {
          label: 'Waist-to-height',
          points: whtrPoints,
          hasAny: whtrAll.length > 0,
          latestValue: latestWhtr ? latestWhtr.ratio.toFixed(2) : null,
          latestDate: latestWhtr?.date ?? null,
          category: latestWhtr ? waistToHeightCategory(latestWhtr.ratio) : null,
          delta: whtrDelta,
          deltaText:
            whtrDelta === null
              ? null
              : whtrDelta === 0
                ? `No change since ${shortDate(whtrPoints[0].date)}`
                : `${whtrDelta > 0 ? '+' : ''}${formatMetric(whtrDelta)} since ${shortDate(whtrPoints[0].date)}`,
          colorClass: 'text-teal-600 dark:text-teal-400',
          band: undefined,
          guide: { value: 0.5, label: '0.5 guide' },
          caption: 'Dashed line: 0.5 waist-to-height guide. Uses waist and profile height; shown as a screening trend.',
          emptyAll: 'Log a waist measurement and profile height to start your waist-to-height trend.',
          emptyRange: `No waist measurements in ${rangeLower}. Choose a wider history range.`,
        }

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
              <p className="text-xs text-ink-3">
                Daily check-in in kilograms · {rangeLower}
              </p>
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
                <p className="mt-2 text-xs font-medium text-ink-3">{shortDate(latestWeight.date)}</p>
              </div>
              {weightDelta !== null && (
                <p
                  className="rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold tabular-nums text-ink-2"
                  data-testid="body-weight-change"
                >
                  {weightDelta === 0
                    ? `No change since ${firstWeightDate ? formatMonthDay(firstWeightDate) : rangeWeightEntries[0].date}`
                    : `${weightDelta > 0 ? '+' : ''}${formatMetric(weightDelta)} kg since ${firstWeightDate ? formatMonthDay(firstWeightDate) : rangeWeightEntries[0].date}`}
                </p>
              )}
            </div>
            <div className="mt-5">
              {bodyPoints.length > 0 ? (
                <LineTrendChart
                  points={bodyPoints}
                  colorClass="text-[#ff375f] dark:text-[#ff6b8a]"
                  ariaLabel={`Body weight trend in kilograms · ${rangeLower}: ${bodyPoints.map((point) => point.tooltip).join(', ')}`}
                />
              ) : (
                <p className="rounded-[20px] border border-dashed border-line-strong px-4 py-6 text-center text-[12.5px] leading-relaxed text-ink-3">
                  No weigh-ins in {rangeLower}. Choose a wider history range to see older entries.
                </p>
              )}
            </div>
          </>
        ) : (
          <EmptyState>
            Log today's weight above or add it when saving a workout to start your trend.
          </EmptyState>
        )}
      </section>

      <section className={CARD_CLASS} aria-labelledby="progress-composition-title">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-sky-500/10 text-sky-600 dark:bg-sky-400/10 dark:text-sky-400">
              <Activity className="h-5 w-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2
                id="progress-composition-title"
                className="text-[17px] font-bold tracking-[-0.02em] text-ink"
              >
                Body composition
              </h2>
              <p className="text-xs text-ink-3">
                BMI &amp; waist-to-height from profile height · {rangeLower}
              </p>
            </div>
          </div>
          {Boolean(profile?.heightCm) && (
            <div
              role="group"
              aria-label="Body composition metric"
              className="inline-flex items-center gap-0.5 rounded-full border border-line/70 bg-surface-2 p-1"
            >
              {(
                [
                  { id: 'bmi', label: 'BMI' },
                  { id: 'whtr', label: 'Waist-to-height' },
                ] as const
              ).map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={compositionMetric === option.id}
                  onClick={() => setCompositionMetric(option.id)}
                  className={`rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                    compositionMetric === option.id
                      ? 'bg-ink text-canvas shadow-sm'
                      : 'text-ink-2 hover:bg-surface/70 hover:text-ink'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {!profile?.heightCm ? (
          <EmptyState>
            Add your <strong>height</strong> in your profile (in Body measurements below) to see BMI
            and waist-to-height trends.
          </EmptyState>
        ) : (
          <>
            {composition.hasAny && composition.latestValue !== null && composition.latestDate ? (
              <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                    Latest {composition.label}
                  </p>
                  <p className="mt-1.5 text-[36px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink">
                    {composition.latestValue}
                  </p>
                  <p className="mt-2 text-xs font-medium text-ink-3">
                    {shortDate(composition.latestDate)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold text-ink-2">{composition.category}</p>
                  {composition.deltaText && (
                    <p className="mt-1 text-[11px] font-medium text-ink-3">
                      {composition.deltaText} in range
                    </p>
                  )}
                </div>
              </div>
            ) : null}

            {composition.points.length > 0 ? (
              <div className="mt-4">
                <LineTrendChart
                  points={composition.points}
                  colorClass={composition.colorClass}
                  ariaLabel={`${composition.label} trend · ${rangeLower}: ${composition.points.map((point) => point.tooltip).join(', ')}`}
                  band={composition.band}
                  guide={composition.guide}
                />
              </div>
            ) : (
              <EmptyState>
                {composition.hasAny ? composition.emptyRange : composition.emptyAll}
              </EmptyState>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-ink-3">{composition.caption}</p>
          </>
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
            <p className="text-xs text-ink-3">Chest, waist, neck &amp; biceps — stored in cm, shown in your unit · trends {rangeLower}</p>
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
              <div className="flex flex-wrap items-center gap-2">
                <Percent className="h-4 w-4 shrink-0 text-ink-3" />
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Body fat estimate</h3>
                <div className="ml-auto inline-flex rounded-full bg-surface p-1 ring-1 ring-line/60" role="group" aria-label="Body fat calculation">
                  {(['navy', 'bmi'] as const).map((method) => (
                    <button
                      key={method}
                      type="button"
                      aria-pressed={bodyFatMethod === method}
                      onClick={() => onChangeBodyFatMethod(method)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                        bodyFatMethod === method ? 'bg-ink text-canvas shadow-card' : 'text-ink-2 hover:text-ink'
                      }`}
                    >
                      {method === 'navy' ? 'Navy' : 'BMI'}
                    </button>
                  ))}
                </div>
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
                        {shortDate(latestBf.date)}
                        {rangeBfEntries.length > 1 && bfDelta !== null && (
                          <> · {bfDelta === 0 ? 'no change' : `${bfDelta > 0 ? '+' : ''}${formatMetric(bfDelta)} pts`} in range</>
                        )}
                      </p>
                    </div>
                  </div>
                  {bfPoints.length > 0 ? (
                    <div className="mt-3">
                      <LineTrendChart
                        points={bfPoints}
                        colorClass="text-[#bf5af2] dark:text-[#c98bff]"
                        ariaLabel={`Body fat estimate trend · ${rangeLower}: ${bfPoints.map((p) => p.tooltip).join(', ')}`}
                      />
                    </div>
                  ) : (
                    <p className="mt-3 rounded-2xl border border-dashed border-line-strong px-3 py-4 text-center text-[11.5px] leading-relaxed text-ink-3">
                      No body-fat estimates in {rangeLower}.
                    </p>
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
              ) : bodyFatMethod === 'bmi' ? (
                <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
                  Log a weight to get an age-adjusted BMI estimate — it needs your{' '}
                  <strong>sex, age and height</strong> in your profile above.
                </p>
              ) : (
                <p className="mt-3 text-[13px] leading-relaxed text-ink-2">
                  Log {profile?.sex === 'female' ? 'waist, neck & hip' : 'waist & neck'} on the
                  same day for the Navy estimate.
                </p>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">
                  Trend · {rangeLower}
                </h3>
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
                        {fieldDelta === 0 ? 'No change' : `${fieldDelta > 0 ? '+' : ''}${formatMetric(fieldDelta)} ${measurementUnitLabel(measurementUnit)}`} in range
                      </span>
                    )}
                  </div>
                  <div className="mt-2">
                    <LineTrendChart
                      points={fieldPoints}
                      colorClass="text-teal-600 dark:text-teal-400"
                      ariaLabel={`${fieldDef.label} trend in ${measurementUnitLabel(measurementUnit)} · ${rangeLower}: ${fieldPoints.map((p) => p.tooltip).join(', ')}`}
                    />
                  </div>
                </>
              ) : (
                <EmptyState>
                  {allFieldPoints.length > 0
                    ? `No ${fieldDef.label.toLowerCase()} entries in ${rangeLower}. Choose a wider history range.`
                    : `Log ${fieldDef.label.toLowerCase()} above to start its trend.`}
                </EmptyState>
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
                  Latest {shortDate(latestEntry.date)}
                  {firstEntry.date !== latestEntry.date && <> · first {shortDate(firstEntry.date)}</>}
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
                const bf = allBfEntries.find((b) => b.date === entry.date)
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
