import { useState } from 'react'
import {
  RANGE_UNIT_LABEL,
  RANGE_UNITS,
  defaultRangeForUnit,
  type HistoryRange,
  type RangeUnit,
} from '../lib/range'

interface HistoryRangeControlProps {
  value: HistoryRange
  onChange: (range: HistoryRange) => void
  className?: string
}

const selectClass =
  'cursor-pointer appearance-none rounded-full border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink outline-none transition hover:border-line-strong focus:border-ink/20 focus:ring-2 focus:ring-accent/50'

const MAX_AMOUNT = 999

/** Compact "Last [x] [days/weeks/months/years]" selector shared by workout and body charts. */
export function HistoryRangeControl({ value, onChange, className = '' }: HistoryRangeControlProps) {
  // Only set while the user is editing; otherwise the input mirrors the shared range.
  const [draft, setDraft] = useState<string | null>(null)

  function applyAmount(raw: string) {
    const parsed = Math.round(Number(raw))
    if (!Number.isFinite(parsed) || parsed < 1) return
    const next = Math.min(MAX_AMOUNT, parsed)
    if (next !== value.amount) onChange({ unit: value.unit, amount: next })
  }

  function handleAmountChange(raw: string) {
    setDraft(raw)
    applyAmount(raw)
  }

  function commitAmount(raw: string) {
    setDraft(null)
    applyAmount(raw)
  }

  return (
    <div
      role="group"
      aria-label="History range"
      className={`inline-flex items-center gap-1.5 rounded-full border border-line/70 bg-surface-2 p-1 ${className}`}
    >
      <span className="pl-2 text-[10px] font-bold uppercase tracking-[0.12em] text-ink-3">
        Last
      </span>
      <input
        type="number"
        inputMode="numeric"
        min={1}
        max={MAX_AMOUNT}
        step={1}
        aria-label="Number of periods"
        value={draft ?? String(value.amount)}
        onChange={(event) => handleAmountChange(event.target.value)}
        onBlur={(event) => commitAmount(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.currentTarget.blur()
          } else if (event.key === 'Escape') {
            setDraft(null)
            event.currentTarget.blur()
          }
        }}
        className="w-14 rounded-full border border-line bg-surface px-2 py-1.5 text-center text-xs font-semibold tabular-nums text-ink outline-none transition [appearance:textfield] hover:border-line-strong focus:border-ink/20 focus:ring-2 focus:ring-accent/50 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      />
      <select
        aria-label="Range unit"
        value={value.unit}
        onChange={(event) => {
          setDraft(null)
          onChange(defaultRangeForUnit(event.target.value as RangeUnit))
        }}
        className={selectClass}
      >
        {RANGE_UNITS.map((unit) => (
          <option key={unit} value={unit}>
            {RANGE_UNIT_LABEL[unit].plural}
          </option>
        ))}
      </select>
    </div>
  )
}
