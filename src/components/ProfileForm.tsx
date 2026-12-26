import { useEffect, useId, useRef, useState } from 'react'
import {
  formatMeasurement,
  fromDisplay,
  parseAge,
  parseMeasurementInput,
  unitLabel,
  type MeasurementFieldDef,
} from '../lib/measurements'
import type { BodyProfile, MeasurementUnit } from '../types'

interface ProfileFormProps {
  profile?: BodyProfile
  unit: MeasurementUnit
  onSave: (profile: BodyProfile) => void
  /** Hide the built-in heading when the parent already provides one. */
  showHeading?: boolean
}

export function ProfileForm({ profile, unit, onSave, showHeading = true }: ProfileFormProps) {
  const idPrefix = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [drafts, setDrafts] = useState(() => ({
    height: profile?.heightCm === undefined ? '' : formatMeasurement(profile.heightCm, unit),
    hip: profile?.hipCm === undefined ? '' : formatMeasurement(profile.hipCm, unit),
    age: profile?.age === undefined ? '' : String(profile.age),
  }))
  const [ageError, setAgeError] = useState(false)
  const [seen, setSeen] = useState({ profile, unit })
  // Latest committed profile, so rapid edits don't overwrite each other from a stale closure.
  const profileRef = useRef(profile)
  useEffect(() => {
    profileRef.current = profile
  }, [profile])

  if (seen.profile !== profile || seen.unit !== unit) {
    setSeen({ profile, unit })
    if (seen.unit !== unit && seen.profile === profile) {
      // `raw` is in the previous unit: convert previous -> cm, then cm -> new unit.
      const convert = (raw: string) => {
        const parsed = raw ? Number(raw) : NaN
        if (!raw || !Number.isFinite(parsed) || parsed <= 0) return raw
        return formatMeasurement(fromDisplay(parsed, seen.unit), unit)
      }
      setDrafts((prev) => ({
        height: convert(prev.height),
        hip: convert(prev.hip),
        age: prev.age,
      }))
    } else {
      setDrafts({
        height: profile?.heightCm === undefined ? '' : formatMeasurement(profile.heightCm, unit),
        hip: profile?.hipCm === undefined ? '' : formatMeasurement(profile.hipCm, unit),
        age: profile?.age === undefined ? '' : String(profile.age),
      })
      setAgeError(false)
    }
  }

  function commit(key: 'heightCm' | 'hipCm', raw: string, minCm: number, maxCm: number) {
    const currentProfile = profileRef.current
    const current = currentProfile?.[key]
    if (!raw.trim()) {
      if (current !== undefined) onSave({ ...(currentProfile ?? {}), [key]: undefined })
      return
    }
    const field: MeasurementFieldDef = {
      key: 'waist',
      label: key,
      shortLabel: key,
      group: 'torso',
      minCm,
      maxCm,
    }
    const cm = parseMeasurementInput(raw, unit, field)
    if (cm === null) return // Keep what was typed; don't silently clear an out-of-range entry.
    if (cm === current) {
      setDrafts((prev) => ({
        ...prev,
        [key === 'heightCm' ? 'height' : 'hip']: formatMeasurement(cm, unit),
      }))
      return
    }
    onSave({ ...(currentProfile ?? {}), [key]: cm })
  }

  function commitAge(raw: string) {
    const trimmed = raw.trim()
    const currentProfile = profileRef.current
    if (!trimmed) {
      setAgeError(false)
      if (currentProfile?.age !== undefined) onSave({ ...(currentProfile ?? {}), age: undefined })
      return
    }
    const parsed = parseAge(trimmed)
    if (parsed === null) {
      setAgeError(true)
      return
    }
    setAgeError(false)
    if (parsed === currentProfile?.age) {
      setDrafts((prev) => ({ ...prev, age: String(parsed) }))
      return
    }
    onSave({ ...(currentProfile ?? {}), age: parsed })
  }

  function measurementField(
    key: 'heightCm' | 'hipCm',
    label: string,
    draftKey: 'height' | 'hip',
    minCm: number,
    maxCm: number,
  ) {
    return (
      <div>
        <label
          htmlFor={`${idPrefix}-${draftKey}`}
          className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3"
        >
          {label}
        </label>
        <div className="relative">
          <input
            type="number"
            step="0.1"
            min="0"
            id={`${idPrefix}-${draftKey}`}
            value={drafts[draftKey]}
            onChange={(event) => setDrafts((prev) => ({ ...prev, [draftKey]: event.target.value }))}
            onFocus={(event) => event.currentTarget.select()}
            onBlur={(event) => commit(key, event.currentTarget.value, minCm, maxCm)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                event.currentTarget.blur()
              }
            }}
            autoComplete="off"
            placeholder="–"
            aria-label={`${label} (${unitLabel(unit)})`}
            className="block h-11 w-full rounded-2xl border border-line bg-surface px-3.5 pr-9 text-right text-[15px] font-semibold tabular-nums text-ink outline-none transition placeholder:text-ink-4 focus:border-ink/20 focus:ring-4 focus:ring-ink/5"
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-ink-3">
            {unitLabel(unit)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={showHeading ? 'rounded-[22px] bg-surface-2/50 p-4 ring-1 ring-line/60' : ''}>
      {showHeading && (
        <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">
          Your profile · set once
        </h3>
      )}
      <div className={`${showHeading ? 'mt-3' : ''} flex flex-wrap items-end gap-3`}>
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3">Sex</p>
          <div
            role="group"
            aria-label="Sex"
            className="inline-flex h-11 items-center rounded-full bg-surface-2 p-1 ring-1 ring-line/60"
          >
            {(['male', 'female'] as const).map((sex) => (
              <button
                key={sex}
                type="button"
                aria-pressed={profile?.sex === sex}
                onClick={() => onSave({ ...(profileRef.current ?? {}), sex })}
                className={`h-9 rounded-full px-3.5 text-[12px] font-semibold capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  profile?.sex === sex
                    ? 'bg-ink text-canvas shadow-card'
                    : 'text-ink-2 hover:text-ink'
                }`}
              >
                {sex}
              </button>
            ))}
          </div>
        </div>
        <div className="w-[5.5rem]">
          <label
            htmlFor={`${idPrefix}-age`}
            className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3"
          >
            Age
          </label>
          <div className="relative">
            <input
              type="number"
              step="1"
              min="13"
              max="100"
              id={`${idPrefix}-age`}
              value={drafts.age}
              onChange={(event) => {
                setDrafts((prev) => ({ ...prev, age: event.target.value }))
                setAgeError(false)
              }}
              onFocus={(event) => event.currentTarget.select()}
              onBlur={(event) => commitAge(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  event.currentTarget.blur()
                }
              }}
              autoComplete="off"
              placeholder="–"
              aria-label="Age (years)"
              aria-invalid={ageError}
              aria-describedby={ageError ? `${idPrefix}-age-error` : undefined}
              className={`block h-11 w-full rounded-2xl border bg-surface px-3.5 pr-10 text-right text-[15px] font-semibold tabular-nums text-ink outline-none transition placeholder:text-ink-4 focus:border-ink/20 focus:ring-4 focus:ring-ink/5 ${
                ageError ? 'border-rose-400/80' : 'border-line'
              }`}
            />
            <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-ink-3">
              yrs
            </span>
          </div>
        </div>
        <div className="w-32">{measurementField('heightCm', 'Height', 'height', 100, 250)}</div>
        {profile?.sex === 'female' && (
          <div className="w-32">{measurementField('hipCm', 'Hip', 'hip', 50, 200)}</div>
        )}
      </div>
      {ageError && (
        <p
          id={`${idPrefix}-age-error`}
          role="alert"
          className="mt-1.5 text-[11px] font-semibold text-rose-600 dark:text-rose-400"
        >
          Enter an age from 13 to 100.
        </p>
      )}
      <p className="mt-3 text-[11.5px] leading-relaxed text-ink-3">
        Set once per user. Sex, age and height power the body-fat estimate; hip is optional and only
        needed for the Navy estimate for women. Height and hip use your measurement unit (currently{' '}
        {unit === 'in' ? 'inches' : 'cm'}).
      </p>
    </div>
  )
}
