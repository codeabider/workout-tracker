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
        className="block h-10 w-[6.75rem] rounded-full border border-line bg-surface-2 pl-4 pr-9 text-right text-sm font-semibold tabular-nums text-ink outline-none transition placeholder:font-normal placeholder:text-ink-4 focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5"
      />
      <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-ink-3">
        kg
      </span>
    </div>
  )
}
