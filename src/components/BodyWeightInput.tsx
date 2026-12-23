import { useState } from 'react'
import { formatMetric, parsePositiveDecimal, sanitizeDecimalInput } from '../lib/format'

interface BodyWeightInputProps {
  value?: number
  onSave: (value: number | null) => void
  ariaLabel: string
}

export function BodyWeightInput({ value, onSave, ariaLabel }: BodyWeightInputProps) {
  const [draft, setDraft] = useState(() => (value === undefined ? '' : formatMetric(value)))
  const [trackedValue, setTrackedValue] = useState(value)

  if (trackedValue !== value) {
    setTrackedValue(value)
    setDraft(value === undefined ? '' : formatMetric(value))
  }

  function commit() {
    const raw = draft.trim()
    if (!raw) {
      if (value !== undefined) onSave(null)
      return
    }
    const parsed = parsePositiveDecimal(raw)
    if (parsed === null) {
      setDraft(value === undefined ? '' : formatMetric(value))
      return
    }
    if (parsed !== value) onSave(parsed)
    else setDraft(formatMetric(parsed))
  }

  return (
    <div className="relative">
      <input
        value={draft}
        onChange={(event) => setDraft(sanitizeDecimalInput(event.target.value))}
        onFocus={(event) => event.currentTarget.select()}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            event.currentTarget.blur()
          }
        }}
        inputMode="decimal"
        autoComplete="off"
        placeholder="–"
        aria-label={ariaLabel}
        className="block h-9 w-24 rounded-xl border border-slate-200 bg-white pl-2.5 pr-8 text-right text-sm font-semibold text-slate-800 outline-none transition placeholder:font-normal placeholder:text-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-600 dark:focus:border-indigo-400 dark:focus:ring-indigo-500/20"
      />
      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
        kg
      </span>
    </div>
  )
}
