import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Download, FileUp, Scale, X } from 'lucide-react'
import { formatMonthDay, parseISODate } from '../lib/date'
import { formatMetric } from '../lib/format'
import {
  MEASUREMENT_FIELDS,
  formatMeasurementWithUnit,
  isEmptyMeasurements,
} from '../lib/measurements'
import {
  MEASUREMENTS_TEMPLATE,
  WEIGHT_TEMPLATE,
  parseMeasurementsImport,
  parseWeightImport,
  type ImportMode,
  type MergeStats,
  type MeasurementImportEntry,
  type WeightImportEntry,
} from '../lib/import'
import type { BodyMeasurements, MeasurementUnit } from '../types'
import { eyebrow } from '../lib/ui'

interface ImportDataDialogProps {
  bodyWeights: Record<string, number>
  bodyMeasurements: Record<string, BodyMeasurements>
  measurementUnit: MeasurementUnit
  onImportWeights: (entries: WeightImportEntry[], mode: ImportMode) => MergeStats
  onImportMeasurements: (entries: MeasurementImportEntry[], mode: ImportMode, unit: MeasurementUnit) => MergeStats
  onClose: () => void
}

type ImportTab = 'weight' | 'measurements'

export function ImportDataDialog({
  bodyWeights,
  bodyMeasurements,
  measurementUnit,
  onImportWeights,
  onImportMeasurements,
  onClose,
}: ImportDataDialogProps) {
  const [tab, setTab] = useState<ImportTab>('weight')
  const [text, setText] = useState('')
  const [unit, setUnit] = useState<MeasurementUnit>(measurementUnit)
  const [mode, setMode] = useState<ImportMode>('skip')
  const [done, setDone] = useState<MergeStats | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const parsed = useMemo(
    () =>
      tab === 'weight'
        ? { kind: 'weight' as const, ...parseWeightImport(text) }
        : { kind: 'measurements' as const, ...parseMeasurementsImport(text, unit) },
    [tab, text, unit],
  )

  function switchTab(next: ImportTab) {
    setTab(next)
    setDone(null)
  }

  function handleFile(file: File | undefined) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      setText(String(reader.result ?? ''))
      setDone(null)
    }
    reader.readAsText(file)
  }

  function downloadTemplate(kind: ImportTab) {
    const template = kind === 'weight' ? WEIGHT_TEMPLATE : MEASUREMENTS_TEMPLATE
    const url = URL.createObjectURL(new Blob([template], { type: 'text/csv' }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = kind === 'weight' ? 'weight-template.csv' : 'measurements-template.csv'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function doImport() {
    if (parsed.entries.length === 0) return
    const stats =
      parsed.kind === 'weight'
        ? onImportWeights(parsed.entries, mode)
        : onImportMeasurements(parsed.entries, mode, unit)
    setDone(stats)
  }

  const existingCount =
    parsed.kind === 'weight'
      ? parsed.entries.filter((entry) => bodyWeights[entry.date] !== undefined).length
      : parsed.entries.filter((entry) => !isEmptyMeasurements(bodyMeasurements[entry.date])).length

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div
        className="anim-fade-in fixed inset-0 bg-black/45 backdrop-blur-md dark:bg-black/70"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative z-10 flex min-h-full items-start justify-center p-4 sm:items-center sm:p-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose()
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-dialog-title"
          className="anim-sheet-in w-full max-w-lg rounded-[28px] border border-line/70 bg-surface p-5 shadow-pop sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className={eyebrow}>Import</p>
              <h2 id="import-dialog-title" className="mt-1 text-[22px] font-bold leading-tight tracking-[-0.03em] text-ink">
                Import body data
              </h2>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                Upload a CSV or paste from Notes. Nothing is saved until you review the preview
                and confirm — imported data syncs to your account like manual entries.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close import"
              className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="mt-5 flex gap-1 rounded-full bg-surface-2 p-1 ring-1 ring-line/60" role="group" aria-label="Import type">
            {(
              [
                { id: 'weight', label: 'Body weight', Icon: Scale },
                { id: 'measurements', label: 'Measurements', Icon: Scale },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => switchTab(id)}
                className={`flex-1 rounded-full px-3 py-2 text-[13px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                  tab === id ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {done ? (
            <div className="mt-5 rounded-[22px] bg-emerald-500/10 p-5 text-center ring-1 ring-emerald-500/20">
              <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-white dark:bg-emerald-400 dark:text-emerald-950">
                <Check className="h-5 w-5" strokeWidth={3} />
              </span>
              <p className="mt-3 text-[15px] font-bold text-ink">Import complete</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                {done.added} added · {done.updated} updated · {done.skipped} skipped
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-4 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-canvas transition hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                Done
              </button>
            </div>
          ) : (
            <>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3.5 py-2 text-[13px] font-semibold text-ink transition hover:bg-surface-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <FileUp className="h-4 w-4" /> Choose file…
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
                  className="hidden"
                  onChange={(event) => {
                    handleFile(event.target.files?.[0])
                    event.target.value = ''
                  }}
                />
                <button
                  type="button"
                  onClick={() => downloadTemplate(tab)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-3.5 py-2 text-[13px] font-semibold text-ink transition hover:bg-surface-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                >
                  <Download className="h-4 w-4" /> Template
                </button>
                {tab === 'measurements' && (
                  <div className="ml-auto inline-flex rounded-full bg-surface-2 p-1 ring-1 ring-line/60" role="group" aria-label="Measurement unit in file">
                    {(['cm', 'in'] as const).map((option) => (
                      <button
                        key={option}
                        type="button"
                        aria-pressed={unit === option}
                        onClick={() => setUnit(option)}
                        className={`rounded-full px-3 py-1 text-[12px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                          unit === option ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'
                        }`}
                      >
                        {option === 'cm' ? 'cm' : 'inches'}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <p className="mt-4 text-[12px] leading-relaxed text-ink-2">
                {tab === 'weight' ? (
                  <>
                    One weight per line, any of: <code className="text-ink">2023-08-26,62.5</code>,{' '}
                    <code className="text-ink">26/08/23&#9;62.5</code>, or{' '}
                    <code className="text-ink">26/08/23 62.5</code>. Header row optional, weights in kg.
                    Notes and annotations after the number are ignored.
                  </>
                ) : (
                  <>
                    Header row: <code className="text-ink">date,chest,waist,neck,bicep_left,bicep_left_flexed,bicep_right,bicep_right_flexed</code>{' '}
                    (any subset of columns). Or paste a Notes table directly — Biceps, Waist, Chest,
                    or the Body fat table (only its Waist/Neck lines are used; body fat is derived
                    in the app). Values in {unit === 'cm' ? 'cm' : 'inches'} — converted to cm on import.
                  </>
                )}
              </p>

              <label className="mt-3 block text-[11px] font-bold uppercase tracking-[0.12em] text-ink-3" htmlFor="import-paste">
                Paste or edit
              </label>
              <textarea
                id="import-paste"
                value={text}
                onChange={(event) => {
                  setText(event.target.value)
                  setDone(null)
                }}
                rows={7}
                spellCheck={false}
                placeholder={
                  tab === 'weight'
                    ? '26/08/23\t62.5\n30/09/23\t63.2'
                    : 'date,chest,waist,neck,bicep_left,bicep_left_flexed,bicep_right,bicep_right_flexed\n2026-01-01,102,84,38,35,36.5,34,35.5'
                }
                className="mt-1.5 w-full resize-y rounded-2xl border border-line bg-surface-2 px-3.5 py-3 font-mono text-[12.5px] leading-relaxed text-ink outline-none transition placeholder:text-ink-4 focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5"
              />

              {text.trim() && (
                <>
                  <p className="mt-3 text-[13px] font-semibold tabular-nums text-ink">
                    Preview: {parsed.entries.length} valid row{parsed.entries.length === 1 ? '' : 's'}
                    {existingCount > 0 && ` · ${existingCount} already exist`}
                    {parsed.errors.length > 0 && ` · ${parsed.errors.length} problem row${parsed.errors.length === 1 ? '' : 's'}`}
                    {'ignoredLines' in parsed && parsed.ignoredLines > 0 && ` · ${parsed.ignoredLines} note line${parsed.ignoredLines === 1 ? '' : 's'} ignored`}
                  </p>
                  {parsed.entries.length > 0 && parsed.kind === 'weight' && (
                    <ul className="mt-2 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface-2/50 ring-1 ring-line/60">
                      {parsed.entries.slice(0, 8).map((entry) => (
                        <li key={entry.date} className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs">
                          <span className="font-semibold text-ink">
                            {(() => { const d = parseISODate(entry.date); return d ? formatMonthDay(d) : entry.date })()}
                            {bodyWeights[entry.date] !== undefined && (
                              <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">Exists</span>
                            )}
                          </span>
                          <span className="tabular-nums text-ink-2">{formatMetric(entry.weight)} kg</span>
                        </li>
                      ))}
                      {parsed.entries.length > 8 && (
                        <li className="px-3.5 py-2 text-center text-[11px] text-ink-3">
                          …and {parsed.entries.length - 8} more
                        </li>
                      )}
                    </ul>
                  )}
                  {parsed.entries.length > 0 && parsed.kind === 'measurements' && (
                    <ul className="mt-2 divide-y divide-line/60 overflow-hidden rounded-2xl bg-surface-2/50 ring-1 ring-line/60">
                      {parsed.entries.slice(0, 8).map((entry) => (
                        <li key={entry.date} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 px-3.5 py-2 text-xs">
                          <span className="font-semibold text-ink">
                            {(() => { const d = parseISODate(entry.date); return d ? formatMonthDay(d) : entry.date })()}
                            {!isEmptyMeasurements(bodyMeasurements[entry.date]) && (
                              <span className="ml-2 text-[10px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">Exists</span>
                            )}
                          </span>
                          <span className="flex flex-wrap gap-x-3 tabular-nums text-ink-2">
                            {MEASUREMENT_FIELDS.filter((f) => entry.measurements[f.key] !== undefined).map((f) => (
                              <span key={f.key}>
                                {f.shortLabel} {formatMeasurementWithUnit(entry.measurements[f.key] as number, measurementUnit)}
                              </span>
                            ))}
                          </span>
                        </li>
                      ))}
                      {parsed.entries.length > 8 && (
                        <li className="px-3.5 py-2 text-center text-[11px] text-ink-3">
                          …and {parsed.entries.length - 8} more
                        </li>
                      )}
                    </ul>
                  )}
                  {parsed.errors.length > 0 && (
                    <ul className="mt-2 space-y-1">
                      {parsed.errors.slice(0, 5).map((error, index) => (
                        <li key={index} className="text-[12px] leading-relaxed text-rose-600 dark:text-rose-400">
                          Line {error.line}: {error.reason}
                          {error.text && ` — “${error.text.slice(0, 60)}”`}
                        </li>
                      ))}
                      {parsed.errors.length > 5 && (
                        <li className="text-[12px] text-ink-3">…and {parsed.errors.length - 5} more</li>
                      )}
                    </ul>
                  )}

                  {parsed.entries.length > 0 && existingCount > 0 && (
                    <div className="mt-4 flex flex-wrap gap-1 rounded-full bg-surface-2 p-1 ring-1 ring-line/60" role="group" aria-label="Existing entries">
                      <button
                        type="button"
                        aria-pressed={mode === 'skip'}
                        onClick={() => setMode('skip')}
                        className={`flex-1 rounded-full px-3 py-2 text-[12.5px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${mode === 'skip' ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'}`}
                      >
                        Skip existing
                      </button>
                      <button
                        type="button"
                        aria-pressed={mode === 'overwrite'}
                        onClick={() => setMode('overwrite')}
                        className={`flex-1 rounded-full px-3 py-2 text-[12.5px] font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${mode === 'overwrite' ? 'bg-surface text-ink shadow-card' : 'text-ink-2 hover:text-ink'}`}
                      >
                        {tab === 'measurements' ? 'Merge into existing' : 'Overwrite existing'}
                      </button>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={doImport}
                    disabled={parsed.entries.length === 0}
                    className="mt-5 w-full rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-canvas shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] transition duration-200 hover:opacity-85 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:pointer-events-none disabled:opacity-35"
                  >
                    Import {parsed.entries.length} row{parsed.entries.length === 1 ? '' : 's'}
                  </button>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
