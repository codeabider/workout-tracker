import {
  MEASUREMENT_FIELDS,
  fromDisplay,
  type MeasurementFieldDef,
} from './measurements'
import type { BodyMeasurements, MeasurementKey, MeasurementUnit } from '../types'

// --- Parsing helpers ---------------------------------------------------------

const MONTH_NAMES: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2, apr: 3, april: 3,
  may: 4, jun: 5, june: 5, jul: 6, july: 6, aug: 7, august: 7, sep: 8, sept: 8,
  september: 8, oct: 9, october: 9, nov: 10, november: 10, dec: 11, december: 11,
}

function isoFromParts(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null
  const date = new Date(year, month - 1, day)
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${year}-${pad(month)}-${pad(day)}`
}

function expandYear(year: number): number {
  return year < 100 ? 2000 + year : year
}

/** Flexible date parsing: 26/08/23, 26/08/2023, 2023-08-26, 26 Aug 2023, Aug 26, 2023.
 *  Finds the first date-like substring, so "18/12/26 (sick)" and "02/02/26 approx" also work. */
export function parseDateToken(raw: string): string | null {
  const token = raw.trim()
  let match = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(token)
  if (match) return isoFromParts(Number(match[1]), Number(match[2]), Number(match[3]))
  match = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})/.exec(token)
  if (match) return isoFromParts(expandYear(Number(match[3])), Number(match[2]), Number(match[1]))
  match = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{2}|\d{4})/.exec(token)
  if (match) {
    const month = MONTH_NAMES[match[2].toLowerCase()]
    if (month !== undefined) return isoFromParts(expandYear(Number(match[3])), month + 1, Number(match[1]))
  }
  match = /([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{2}|\d{4})/.exec(token)
  if (match) {
    const month = MONTH_NAMES[match[1].toLowerCase()]
    if (month !== undefined) return isoFromParts(expandYear(Number(match[3])), month + 1, Number(match[2]))
  }
  return null
}

/** First number in a token, tolerating trailing junk ("60.1 ‼️", "62.5🔻", "64kg"). */
export function extractNumber(raw: string): number | null {
  const match = /-?\d+(?:[.,]\d+)?/.exec(raw.replace(/,/g, (comma, offset, str) => {
    // A comma between digits is a decimal separator only when there's no dot in the token.
    return /^\d+$/.test(str.slice(0, offset)) && /^\d+$/.test(str.slice(offset + 1)) && !str.includes('.')
      ? '.'
      : comma
  }))
  if (!match) return null
  const value = Number(match[0])
  return Number.isFinite(value) ? value : null
}

/** Split one CSV/TSV line on , ; or tab, honouring double-quoted fields. */
export function splitRow(line: string): string[] {
  const cells: string[] = []
  let current = ''
  let quoted = false
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index]
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"'
        index += 1
      } else {
        quoted = !quoted
      }
    } else if (!quoted && (char === ',' || char === ';' || char === '\t')) {
      cells.push(current.trim())
      current = ''
    } else {
      current += char
    }
  }
  cells.push(current.trim())
  return cells
}

export interface ImportError {
  line: number
  text: string
  reason: string
}

// --- Body weight ---------------------------------------------------------------

export interface WeightImportEntry {
  date: string
  weight: number
}

export interface WeightParseResult {
  entries: WeightImportEntry[]
  errors: ImportError[]
  ignoredLines: number
}

export function parseWeightImport(text: string): WeightParseResult {
  const entriesByDate = new Map<string, number>()
  const errors: ImportError[] = []
  let ignoredLines = 0

  text.split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line) return
    const cells = splitRow(line)
    const date = cells.length > 0 ? parseDateToken(cells[0]) : null
    if (!date && cells.length === 1) {
      // Single-cell lines: "26/08/23 62.5" or bare notes / headers.
      const parts = line.split(/\s+/)
      const singleDate = parseDateToken(parts[0])
      if (singleDate) {
        const weight = extractNumber(parts.slice(1).join(' '))
        if (weight === null || weight <= 0) {
          errors.push({ line: index + 1, text: line, reason: 'No valid weight found.' })
        } else {
          entriesByDate.set(singleDate, Math.round(weight * 100) / 100)
        }
        return
      }
      ignoredLines += 1 // Section headers, notes like "(2 weeks resuming creatine)".
      return
    }
    if (!date) {
      // A numeric second cell means the author meant a data row with a bad date.
      if (cells.length > 1 && extractNumber(cells[1]) !== null) {
        errors.push({ line: index + 1, text: line, reason: 'Could not read the date.' })
      } else {
        ignoredLines += 1
      }
      return
    }
    const weight = cells.length > 1 ? extractNumber(cells[1]) : null
    if (weight === null || weight <= 0) {
      errors.push({ line: index + 1, text: line, reason: 'No valid weight found.' })
      return
    }
    entriesByDate.set(date, Math.round(weight * 100) / 100)
  })

  return {
    entries: [...entriesByDate.entries()]
      .map(([date, weight]) => ({ date, weight }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    errors,
    ignoredLines,
  }
}

// --- Body measurements ---------------------------------------------------------

const MEASUREMENT_ALIASES: Record<string, MeasurementKey | 'date'> = {
  date: 'date',
  day: 'date',
  chest: 'chest',
  waist: 'waist',
  abdomen: 'waist',
  belly: 'waist',
  neck: 'neck',
  bicepleft: 'bicepLeft',
  leftbicep: 'bicepLeft',
  left: 'bicepLeft',
  l: 'bicepLeft',
  leftrelaxed: 'bicepLeft',
  bicepleftrelaxed: 'bicepLeft',
  bicepleftflexed: 'bicepLeftFlexed',
  leftflexed: 'bicepLeftFlexed',
  leftbicepflexed: 'bicepLeftFlexed',
  lf: 'bicepLeftFlexed',
  bicepright: 'bicepRight',
  rightbicep: 'bicepRight',
  right: 'bicepRight',
  r: 'bicepRight',
  rightrelaxed: 'bicepRight',
  biceprightrelaxed: 'bicepRight',
  biceprightflexed: 'bicepRightFlexed',
  rightflexed: 'bicepRightFlexed',
  rightbicepflexed: 'bicepRightFlexed',
  rf: 'bicepRightFlexed',
}

export interface MeasurementImportEntry {
  date: string
  measurements: BodyMeasurements
}

export interface MeasurementParseResult {
  entries: MeasurementImportEntry[]
  errors: ImportError[]
  ignoredLines: number
  unit: MeasurementUnit
}

type NotesMode = 'biceps' | 'waist' | 'chest' | 'bodyfat'

/** First number in `text` plus a unit hint from the characters right after it. */
function extractNumberWithUnit(text: string): { value: number; unit: MeasurementUnit } | null {
  const match = /-?\d+(?:[.,]\d+)?/.exec(text)
  if (!match) return null
  const after = text.slice(match.index + match[0].length, match.index + match[0].length + 8)
  return { value: Number(match[0].replace(',', '.')), unit: /\binc?h/i.test(after) ? 'in' : 'cm' }
}

function validCm(key: MeasurementKey, cm: number): boolean {
  const def = MEASUREMENT_FIELDS.find((field) => field.key === key)
  return Boolean(def && cm >= def.minCm && cm <= def.maxCm)
}

/**
 * Apple Notes tables without a header row:
 * - Biceps: dated rows give L (and R); continuation lines fill L-flexed, R, R-flexed in order.
 * - Waist / Chest: one value per dated row, `cm`/`inch` suffix respected; note-only rows ignored.
 * - Body fat: labelled "Waist: …" / "Neck: …" lines (possibly on following lines) — the
 *   percentages themselves are ignored, because the app derives body fat from waist + neck.
 */
function parseMeasurementsNotes(text: string, unit: MeasurementUnit): MeasurementParseResult {
  const lines = text.split(/\r?\n/)
  const preludeLines: string[] = []
  for (const line of lines) {
    if (parseDateToken(line)) break
    preludeLines.push(line)
  }
  const prelude = preludeLines.join(' ').toLowerCase()
  const mode: NotesMode | null = prelude.includes('bicep')
    ? 'biceps'
    : prelude.includes('waist')
      ? 'waist'
      : prelude.includes('chest')
        ? 'chest'
        : prelude.includes('fat')
          ? 'bodyfat'
          : null
  if (!mode) {
    return {
      entries: [],
      errors: [{ line: 1, text: '', reason: 'No header row and no recognisable table title (Biceps, Waist, Chest, or Body fat).' }],
      ignoredLines: 0,
      unit,
    }
  }

  const byDate = new Map<string, BodyMeasurements>()
  let currentDate: string | null = null
  let pending: MeasurementKey[] = [] // Biceps fields still to fill from continuation lines.
  let ignoredLines = 0
  const errors: ImportError[] = []

  function setField(date: string, key: MeasurementKey, value: number, valueUnit: MeasurementUnit) {
    const cm = fromDisplay(value, valueUnit)
    if (!validCm(key, cm)) return
    byDate.set(date, { ...(byDate.get(date) ?? {}), [key]: cm })
  }

  function scanLabelled(text: string, date: string) {
    for (const [key, label] of [['waist', 'waist'], ['neck', 'neck']] as const) {
      const match = new RegExp(`${label}\\s*[:=]?\\s*(-?\\d+(?:[.,]\\d+)?)\\s*(cm|inc?h)?`, 'i').exec(text)
      if (match) {
        const hint: MeasurementUnit = match[2] && /inc?h/i.test(match[2]) ? 'in' : unit
        setField(date, key, Number(match[1].replace(',', '.')), hint)
      }
    }
  }

  lines.forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line) return
    const date = parseDateToken(line)
    if (!date) {
      if (!currentDate) {
        ignoredLines += 1
        return
      }
      if (mode === 'biceps') {
        for (const cell of splitRow(line)) {
          const value = extractNumber(cell)
          const key = pending.shift()
          if (value !== null && key) setField(currentDate, key, value, unit)
        }
      } else if (mode === 'bodyfat') {
        scanLabelled(line, currentDate)
      }
      // Waist/Chest continuation lines are notes — ignored.
      return
    }

    currentDate = date
    pending = []
    if (mode === 'biceps') {
      const numbers = splitRow(line).slice(1).map(extractNumber).filter((v): v is number => v !== null)
      if (numbers.length === 0) {
        ignoredLines += 1
        return
      }
      setField(date, 'bicepLeft', numbers[0], unit)
      if (numbers.length >= 2) {
        setField(date, 'bicepRight', numbers[1], unit)
        pending = ['bicepRightFlexed']
      } else {
        pending = ['bicepLeftFlexed', 'bicepRight', 'bicepRightFlexed']
      }
    } else if (mode === 'waist' || mode === 'chest') {
      const found = extractNumberWithUnit(line.replace(/^\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}\s*/, ''))
      if (!found) {
        ignoredLines += 1 // Note-only row ("Started cutting", "Stopped cutting…").
        return
      }
      setField(date, mode, found.value, found.unit)
    } else {
      scanLabelled(line, date)
    }
    void index
  })

  const entries = [...byDate.entries()]
    .filter(([, measurements]) => Object.keys(measurements).length > 0)
    .map(([date, measurements]) => ({ date, measurements }))
    .sort((a, b) => a.date.localeCompare(b.date))
  if (entries.length === 0 && errors.length === 0) {
    errors.push({ line: 1, text: '', reason: `No ${mode} values found in this table.` })
  }
  return { entries, errors, ignoredLines, unit }
}

export function parseMeasurementsImport(text: string, unit: MeasurementUnit): MeasurementParseResult {
  const lines = text.split(/\r?\n/)
  let headerIndex = -1
  let columns: (MeasurementKey | 'date' | null)[] = []
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index].trim()
    if (!line) continue
    const mapped = splitRow(line).map((cell) => MEASUREMENT_ALIASES[cell.toLowerCase().replace(/[\s_-]+/g, '')] ?? null)
    if (mapped.includes('date') && mapped.some((key) => key !== null && key !== 'date')) {
      headerIndex = index
      columns = mapped
      break
    }
    break // First non-empty line must be the header.
  }
  if (headerIndex === -1) {
    return parseMeasurementsNotes(text, unit)
  }
  const dateColumn = columns.indexOf('date')
  const byDate = new Map<string, BodyMeasurements>()
  const errors: ImportError[] = []

  lines.forEach((rawLine, index) => {
    if (index <= headerIndex || !rawLine.trim()) return
    const cells = splitRow(rawLine)
    const date = parseDateToken(cells[dateColumn] ?? '')
    if (!date) {
      errors.push({ line: index + 1, text: rawLine.trim(), reason: 'Could not read the date.' })
      return
    }
    const measurements: BodyMeasurements = {}
    let validFields = 0
    columns.forEach((key, columnIndex) => {
      if (key === null || key === 'date') return
      const cell = cells[columnIndex]
      if (cell === undefined || cell === '') return
      const displayValue = extractNumber(cell)
      if (displayValue === null) return
      const cm = fromDisplay(displayValue, unit)
      const def: MeasurementFieldDef | undefined = MEASUREMENT_FIELDS.find((field) => field.key === key)
      if (!def || cm < def.minCm || cm > def.maxCm) return
      measurements[key] = cm
      validFields += 1
    })
    if (validFields === 0) {
      errors.push({ line: index + 1, text: rawLine.trim(), reason: 'No valid measurements in this row.' })
      return
    }
    byDate.set(date, { ...(byDate.get(date) ?? {}), ...measurements })
  })

  return {
    entries: [...byDate.entries()]
      .map(([date, measurements]) => ({ date, measurements }))
      .sort((a, b) => a.date.localeCompare(b.date)),
    errors,
    ignoredLines: 0,
    unit,
  }
}

// --- Merging -------------------------------------------------------------------

export type ImportMode = 'skip' | 'overwrite'

export interface MergeStats {
  added: number
  updated: number
  skipped: number
}

export function mergeWeightEntries(
  current: Record<string, number>,
  entries: WeightImportEntry[],
  mode: ImportMode,
): { next: Record<string, number>; stats: MergeStats } {
  const next = { ...current }
  const stats: MergeStats = { added: 0, updated: 0, skipped: 0 }
  for (const entry of entries) {
    const exists = next[entry.date] !== undefined
    if (exists && mode === 'skip') {
      stats.skipped += 1
      continue
    }
    if (exists) stats.updated += 1
    else stats.added += 1
    next[entry.date] = entry.weight
  }
  return { next, stats }
}

export function mergeMeasurementEntries(
  current: Record<string, BodyMeasurements>,
  entries: MeasurementImportEntry[],
  mode: ImportMode,
): { next: Record<string, BodyMeasurements>; stats: MergeStats } {
  const next: Record<string, BodyMeasurements> = { ...current }
  const stats: MergeStats = { added: 0, updated: 0, skipped: 0 }
  for (const entry of entries) {
    const exists = next[entry.date] !== undefined && Object.keys(next[entry.date]).length > 0
    if (exists && mode === 'skip') {
      stats.skipped += 1
      continue
    }
    if (exists) stats.updated += 1
    else stats.added += 1
    // Field-level merge: imported fields replace, unmentioned fields are kept.
    next[entry.date] = { ...(next[entry.date] ?? {}), ...entry.measurements }
  }
  return { next, stats }
}

// --- Templates -------------------------------------------------------------------

export const WEIGHT_TEMPLATE =
  'date,weight_kg\n2026-01-01,82.5\n2026-01-08,82.1\n'

export const MEASUREMENTS_TEMPLATE =
  'date,chest,waist,neck,bicep_left,bicep_left_flexed,bicep_right,bicep_right_flexed\n2026-01-01,102,84,38,35,36.5,34,35.5\n'
