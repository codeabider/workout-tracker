import { useEffect, useId, useRef, useState } from 'react'
import {
  formatMeasurement,
  fromDisplay,
  parseMeasurementInput,
  unitLabel,
  type MeasurementFieldDef,
} from '../lib/measurements'
import type { BodyProfile, MeasurementUnit } from '../types'

interface ProfileFormProps {
  profile?: BodyProfile
  unit: MeasurementUnit
  onSave: (profile: BodyProfile) => void
}

export function ProfileForm({ profile, unit, onSave }: ProfileFormProps) {
  const idPrefix = useId().replace(/[^a-zA-Z0-9]/g, '')
  const [drafts, setDrafts] = useState(() => ({
    height: profile?.heightCm === undefined ? '' : formatMeasurement(profile.heightCm, unit),
    hip: profile?.hipCm === undefined ? '' : formatMeasurement(profile.hipCm, unit),
  }))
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
      setDrafts((prev) => ({ height: convert(prev.height), hip: convert(prev.hip) }))
    } else {
      setDrafts({
        height: profile?.heightCm === undefined ? '' : formatMeasurement(profile.heightCm, unit),
        hip: profile?.hipCm === undefined ? '' : formatMeasurement(profile.hipCm, unit),
      })
    }
  }

  function commit(key: 'heightCm' | 'hipCm', raw: string, minCm: number, maxCm: number) {
    const currentProfile = profileRef.current
    const current = currentProfile?.[key]
    if (!raw.trim()) {
      if (current !== undefined) onSave({ ...(currentProfile ?? {}), [key]: undefined })
      return
    }
    const field: MeasurementFieldDef = { key: 'waist', label: key, shortLabel: key, group: 'torso', minCm, maxCm }
    const cm = parseMeasurementInput(raw, unit, field)
    if (cm === null) return // Keep what was typed; don't silently clear an out-of-range entry.
    if (cm === current) {
      setDrafts((prev) => ({ ...prev, [key === 'heightCm' ? 'height' : 'hip']: formatMeasurement(cm, unit) }))
      return
    }
    onSave({ ...(currentProfile ?? {}), [key]: cm })
  }

  function numericField(key: 'heightCm' | 'hipCm', label: string, draftKey: 'height' | 'hip', minCm: number, maxCm: number) {
    return (
      <div>
        <label htmlFor={`${idPrefix}-${draftKey}`} className="mb-1.5 block text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3">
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
            onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur() } }}
            autoComplete="off"
            placeholder="–"
            aria-label={`${label} (${unitLabel(unit)})`}
            className="block h-11 w-full rounded-2xl border border-line bg-surface px-3.5 pr-9 text-right text-[15px] font-semibold tabular-nums text-ink outline-none transition placeholder:text-ink-4 focus:border-ink/20 focus:ring-4 focus:ring-ink/5"
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-ink-3">{unitLabel(unit)}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="rounded-[22px] bg-surface-2/50 p-4 ring-1 ring-line/60">
      <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Your profile · set once</h3>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div role="group" aria-label="Sex" className="inline-flex rounded-full bg-surface p-1 ring-1 ring-line/60">
          {(['male', 'female'] as const).map((sex) => (
            <button
              key={sex}
              type="button"
              aria-pressed={profile?.sex === sex}
              onClick={() => onSave({ ...(profileRef.current ?? {}), sex })}
              className={`rounded-full px-3.5 py-2 text-[12px] font-semibold capitalize transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${profile?.sex === sex ? 'bg-ink text-canvas shadow-card' : 'text-ink-2 hover:text-ink'}`}
            >
              {sex}
            </button>
          ))}
        </div>
        <div className="w-32">{numericField('heightCm', 'Height', 'height', 100, 250)}</div>
        {profile?.sex === 'female' && <div className="w-32">{numericField('hipCm', 'Hip', 'hip', 50, 200)}</div>}
      </div>
      <p className="mt-3 text-[11.5px] leading-relaxed text-ink-3">
        Set once per user and used only for the Navy body-fat estimate. Height rarely changes — you
        should not need to come back here. Hip is only needed for women.
      </p>
    </div>
  )
}
