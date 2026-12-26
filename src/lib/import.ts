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

interface DateMatch {
  date: string
  index: number
  length: number
}

/** First date-like substring with its position, longest year form first (so 2023 isn't read as 20). */
function findDate(raw: string): DateMatch | null {
  const token = raw.trim()
  let match = /(\d{4})-(\d{1,2})-(\d{1,2})/.exec(token)
  if (match) {
    const date = isoFromParts(Number(match[1]), Number(match[2]), Number(match[3]))
    if (date) return { date, index: match.index, length: match[0].length }
  }
  match = /(\d{1,2})[/.-](\d{1,2})[/.-](\d{4}|\d{2})/.exec(token)
  if (match) {
    const date = isoFromParts(expandYear(Number(match[3])), Number(match[2]), Number(match[1]))
    if (date) return { date, index: match.index, length: match[0].length }
  }
  match = /(\d{1,2})\s+([A-Za-z]+)\s+(\d{4}|\d{2})/.exec(token)
  if (match) {
    const month = MONTH_NAMES[match[2].toLowerCase()]
    const date = month === undefined ? null : isoFromParts(expandYear(Number(match[3])), month + 1, Number(match[1]))
    if (date) return { date, index: match.index, length: match[0].length }
  }
  match = /([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4}|\d{2})/.exec(token)
  if (match) {
    const month = MONTH_NAMES[match[1].toLowerCase()]
    const date = month === undefined ? null : isoFromParts(expandYear(Number(match[3])), month + 1, Number(match[2]))
    if (date) return { date, index: match.index, length: match[0].length }
  }
  return null
}

/** Flexible date parsing: 26/08/23, 26/08/2023, 2023-08-26, 26 Aug 2023, Aug 26, 2023.
 *  Finds the first date-like substring, so "18/12/26 (sick)" and "02/02/26 approx" also work. */
export function parseDateToken(raw: string): string | null {
  return findDate(raw)?.date ?? null
}

/** First number in a token, tolerating trailing junk ("60.1 ‼️", "62.5🔻", "64kg", "62,5 kg"). */
export function extractNumber(raw: string): number | null {
  const match = /-?\d+(?:[.,]\d+)?/.exec(raw)
  if (!match) return null
  const value = Number(match[0].replace(',', '.'))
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

  text.replace(/^\uFEFF/, '').split(/\r?\n/).forEach((rawLine, index) => {
    const line = rawLine.trim()
    if (!line) return
    const cells = splitRow(line)
    const leading = findDate(line)
    if (!leading) {
      // A numeric second cell means the author meant a data row with a bad date.
      if (cells.length > 1 && extractNumber(cells[1]) !== null) {
        errors.push({ line: index + 1, text: line, reason: 'Could not read the date.' })
      } else {
        ignoredLines += 1 // Section headers, notes like "(2 weeks resuming creatine)".
      }
      return
    }
    // Everything after the date token is the weight (+ optional unit/notes). This handles
    // CSV rows, space-separated rows, and dates containing spaces or commas.
    const rest = line.slice(leading.index + leading.length)
    const weight = extractNumber(rest)
    if (weight === null || weight <= 0) {
      errors.push({ line: index + 1, text: line, reason: 'No valid weight found.' })
      return
    }
    entriesByDate.set(leading.date, Math.round(weight * 100) / 100)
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

function isInchUnit(suffix: string | undefined): boolean {
  return Boolean(suffix && /^(?:in(?:ch(?:es)?)?|["″])$/i.test(suffix))
}

const MEASUREMENT_UNIT_SUFFIX = '(cm|in(?:ch(?:es)?)?|["″])?'

/** First number in `text` plus a unit hint from the characters right after it. */
function extractNumberWithUnit(text: string): { value: number; unit: MeasurementUnit } | null {
  const match = /-?\d+(?:[.,]\d+)?/.exec(text)
  if (!match) return null
  const after = text.slice(match.index + match[0].length, match.index + match[0].length + 12)
  const suffix = /^\s*(cm|in(?:ch(?:es)?)?|["″])/i.exec(after)?.[1]
  return { value: Number(match[0].replace(',', '.')), unit: isInchUnit(suffix) ? 'in' : 'cm' }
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
function extractNumbers(text: string): number[] {
  const cells = splitRow(text)
  const parts = cells.length > 1 ? cells : text.split(/\s+/)
  return parts.map(extractNumber).filter((value): value is number => value !== null)
}

function parseMeasurementsNotes(text: string, unit: MeasurementUnit): MeasurementParseResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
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
      const match = new RegExp(
        `${label}\\s*[:=]?\\s*(-?\\d+(?:[.,]\\d+)?)\\s*${MEASUREMENT_UNIT_SUFFIX}`,
        'i',
      ).exec(text)
      if (match) {
        const hint: MeasurementUnit = match[2] ? (isInchUnit(match[2]) ? 'in' : 'cm') : unit
        setField(date, key, Number(match[1].replace(',', '.')), hint)
      }
    }
  }

  lines.forEach((rawLine) => {
    const line = rawLine.trim()
    if (!line) return
    const leading = findDate(line)
    if (!leading) {
      if (!currentDate) {
        ignoredLines += 1
        return
      }
      if (mode === 'biceps') {
        for (const value of extractNumbers(line)) {
          const key = pending.shift()
          if (key) setField(currentDate, key, value, unit)
        }
      } else if (mode === 'bodyfat') {
        scanLabelled(line, currentDate)
      }
      // Waist/Chest continuation lines are notes — ignored.
      return
    }

    const date = leading.date
    const rest = line.slice(leading.index + leading.length)
    currentDate = date
    pending = []
    if (mode === 'biceps') {
      const numbers = extractNumbers(rest)
      if (numbers.length === 0) {
        ignoredLines += 1
        return
      }
      setField(date, 'bicepLeft', numbers[0], unit)
      if (numbers.length >= 2) {
        // Both relaxed values on the dated line; following lines hold the flexed pair.
        setField(date, 'bicepRight', numbers[1], unit)
        pending = ['bicepLeftFlexed', 'bicepRightFlexed']
      } else {
        pending = ['bicepLeftFlexed', 'bicepRight', 'bicepRightFlexed']
      }
    } else if (mode === 'waist' || mode === 'chest') {
      const found = extractNumberWithUnit(rest)
      if (!found) {
        ignoredLines += 1 // Note-only row ("Started cutting", "Stopped cutting…").
        return
      }
      setField(date, mode, found.value, found.unit)
    } else {
      scanLabelled(line, date)
    }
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
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/)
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
