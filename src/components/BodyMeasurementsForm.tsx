import { useEffect, useId, useRef, useState } from 'react'
import {
  MEASUREMENT_FIELDS,
  formatMeasurement,
  formatMeasurementWithUnit,
  fromDisplay,
  parseMeasurementInput,
  toDisplay,
  unitLabel,
  type MeasurementFieldDef,
} from '../lib/measurements'
import { formatMetric } from '../lib/format'
import type { BodyMeasurements, MeasurementKey, MeasurementUnit } from '../types'

export function MeasurementUnitToggle({
  unit,
  onChange,
  ariaLabel = 'Measurement unit',
}: {
  unit: MeasurementUnit
  onChange: (unit: MeasurementUnit) => void
  ariaLabel?: string
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="inline-flex rounded-full bg-surface-2 p-1 ring-1 ring-line/60"
    >
      {(['cm', 'in'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={unit === option}
          onClick={() => onChange(option)}
          className={`rounded-full px-3 py-1 text-[12px] font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            unit === option
              ? 'bg-surface text-ink shadow-card'
              : 'text-ink-2 hover:text-ink'
          }`}
        >
          {option === 'cm' ? 'cm' : 'inches'}
        </button>
      ))}
    </div>
  )
}

interface BodyMeasurementsFormProps {
  value?: BodyMeasurements
  /** Previous entry, shown as ghost placeholders (never saved until typed). */
  previous?: BodyMeasurements
  previousDate?: string
  unit: MeasurementUnit
  /** Receives the full entry, or null when the last field was cleared. */
  onSave: (measurements: BodyMeasurements | null) => void
}

type Drafts = Record<MeasurementKey, string>

function initDrafts(value: BodyMeasurements | undefined, unit: MeasurementUnit): Drafts {
  const drafts = {} as Drafts
  for (const field of MEASUREMENT_FIELDS) {
    const cm = value?.[field.key]
    drafts[field.key] = cm === undefined ? '' : formatMeasurement(cm, unit)
  }
  return drafts
}

function convertDrafts(drafts: Drafts, from: MeasurementUnit, to: MeasurementUnit): Drafts {
  if (from === to) return drafts
  const next = {} as Drafts
  for (const field of MEASUREMENT_FIELDS) {
    const raw = drafts[field.key].trim()
    const parsed = raw ? Number(raw) : NaN
    if (!raw || !Number.isFinite(parsed) || parsed <= 0) {
      next[field.key] = raw
      continue
    }
    // `parsed` is in the *source* unit: convert source -> cm, then cm -> target.
    next[field.key] = formatMeasurement(fromDisplay(parsed, from), to)
  }
  return next
}

export function BodyMeasurementsForm({
  value,
  previous,
  previousDate,
  unit,
  onSave,
}: BodyMeasurementsFormProps) {
  const idPrefix = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [drafts, setDrafts] = useState<Drafts>(() => initDrafts(value, unit))
  const [errors, setErrors] = useState<Partial<Record<MeasurementKey, string>>>({})
  const [seen, setSeen] = useState({ value, unit })
  // Always read the latest committed entry in commit(), not a stale render closure.
  const valueRef = useRef(value)
  useEffect(() => {
    valueRef.current = value
  }, [value])

  // Resync when the date/value changes externally; only re-convert drafts on a unit flip.
  if (seen.value !== value || seen.unit !== unit) {
    const next =
      seen.unit !== unit && seen.value === value
        ? convertDrafts(drafts, seen.unit, unit)
        : initDrafts(value, unit)
    setSeen({ value, unit })
    setDrafts(next)
    setErrors({})
  }

  function clearError(key: MeasurementKey) {
    setErrors((prev) => (prev[key] === undefined ? prev : { ...prev, [key]: undefined }))
  }

  function commit(key: MeasurementKey, field: MeasurementFieldDef, raw: string) {
    const trimmed = raw.trim()
    const currentValue = valueRef.current
    const current = currentValue?.[key]
    if (!trimmed) {
      clearError(key)
      if (current !== undefined) {
        const next = { ...(currentValue ?? {}) }
        delete next[key]
        onSave(Object.keys(next).length > 0 ? next : null)
      }
      return
    }
    // Untouched field (e.g. blurred only after a unit toggle): don't rewrite the
    // saved value with a rounded re-conversion of itself.
    if (current !== undefined && trimmed === formatMeasurement(current, unit)) return
    const cm = parseMeasurementInput(trimmed, unit, field)
    if (cm === null) {
      // Keep what was typed and say why, instead of silently clearing the field.
      setErrors((prev) => ({
        ...prev,
        [key]: `Enter between ${formatMetric(toDisplay(field.minCm, unit))} and ${formatMetric(toDisplay(field.maxCm, unit))} ${unitLabel(unit)}.`,
      }))
      return
    }
    clearError(key)
    if (cm === current) {
      setDrafts((prev) => ({ ...prev, [key]: formatMeasurement(cm, unit) }))
      return
    }
    onSave({ ...(currentValue ?? {}), [key]: cm })
  }

  function fieldInput(field: MeasurementFieldDef, compactLabel?: string) {
    const previousCm = previous?.[field.key]
    const error = errors[field.key]
    return (
      <div key={field.key} className="min-w-0">
        <label
          htmlFor={`${idPrefix}-${field.key}`}
          className="mb-1.5 block truncate text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3"
        >
          {compactLabel ?? field.label}
        </label>
        <div className="relative">
          <input
            type="number"
            step="0.1"
            min="0"
            id={`${idPrefix}-${field.key}`}
            value={drafts[field.key]}
            onChange={(event) => {
              setDrafts((prev) => ({ ...prev, [field.key]: event.target.value }))
              clearError(field.key)
            }}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={(event) => commit(field.key, field, event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
            autoComplete="off"
            placeholder={previousCm === undefined ? '–' : formatMeasurement(previousCm, unit)}
            aria-label={`${field.label} (${unitLabel(unit)})`}
            aria-invalid={error !== undefined}
            aria-describedby={error ? `${idPrefix}-${field.key}-error` : undefined}
            className={`block h-11 w-full rounded-2xl border bg-surface px-3.5 pr-9 text-right text-[15px] font-semibold tabular-nums text-ink outline-none transition placeholder:font-medium placeholder:text-ink-4 focus:border-ink/20 focus:ring-4 focus:ring-ink/5 ${error ? 'border-rose-400/80' : 'border-line'}`}
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-ink-3">
            {unitLabel(unit)}
          </span>
        </div>
        {error && (
          <p
            id={`${idPrefix}-${field.key}-error`}
            role="alert"
            className="mt-1.5 text-[11px] font-semibold leading-snug text-rose-600 dark:text-rose-400"
          >
            {error}
          </p>
        )}
      </div>
    )
  }

  const torso = MEASUREMENT_FIELDS.filter((field) => field.group === 'torso')
  const left = MEASUREMENT_FIELDS.filter((field) => field.key.startsWith('bicepLeft'))
  const right = MEASUREMENT_FIELDS.filter((field) => field.key.startsWith('bicepRight'))

  function bicepGroup(fields: MeasurementFieldDef[], title: string) {
    const gain = flexGainFromDrafts(fields, drafts)
    return (
      <div className="min-w-0 rounded-[20px] bg-surface-2/60 p-3.5 ring-1 ring-line/60">
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3">{title}</p>
        <div className="grid grid-cols-2 gap-3">
          {fields.map((field) => fieldInput(field, field.key.endsWith('Flexed') ? 'Flexed' : 'Relaxed'))}
        </div>
        {gain !== null && (
          <p className="mt-3 text-[11px] font-semibold tabular-nums text-ink-3">
            Flexed is +{gain} {unitLabel(unit)} vs relaxed
          </p>
        )}
      </div>
    )
  }

  return (
    <div>
      <div className="grid grid-cols-3 gap-3">{torso.map((field) => fieldInput(field))}</div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {bicepGroup(left, 'Left bicep')}
        {bicepGroup(right, 'Right bicep')}
      </div>
      <p className="mt-3.5 max-w-[52ch] text-xs leading-relaxed text-ink-3">
        {previous && previousDate
          ? `Placeholders are from ${previousDate}. Fill only what you measured — saves as you go.`
          : 'Saves as you go; leave a field blank to skip it.'}
        {previous && (
          <span className="mt-1 block max-w-[52ch]">
            Last: {MEASUREMENT_FIELDS.filter((f) => previous[f.key] !== undefined)
              .map((f) => `${f.shortLabel} ${formatMeasurementWithUnit(previous[f.key] as number, unit)}`)
              .join(' · ')}
          </span>
        )}
      </p>
    </div>
  )
}

function flexGainFromDrafts(fields: MeasurementFieldDef[], drafts: Drafts): number | null {
  const relaxed = Number(drafts[fields[0].key])
  const flexed = Number(drafts[fields[1].key])
  if (!drafts[fields[0].key] || !drafts[fields[1].key] || !Number.isFinite(relaxed) || !Number.isFinite(flexed)) {
    return null
  }
  // Drafts are already in the display unit, so the difference needs no conversion.
  const gain = Math.round((flexed - relaxed) * 10) / 10
  return gain > 0 ? gain : null
}
