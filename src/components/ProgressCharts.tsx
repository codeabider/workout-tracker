import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { ActivityBucket, WeekdayActivity } from '../lib/progress'
import { DAY_TYPES } from '../lib/dayTypes'
import { formatMetric } from '../lib/format'
import { formatMonthDay, formatMonthShort, parseISODate } from '../lib/date'
import { TYPE_META } from '../lib/typeMeta'

export interface TrendPoint {
  date: string
  value: number
  tooltip: string
}

export interface ReferenceBand {
  min: number
  max: number
}

export interface ReferenceGuide {
  value: number
  label?: string
}

function useChartWidth(fallback: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(fallback)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => {
      const next = Math.max(240, Math.floor(element.getBoundingClientRect().width))
      setWidth((current) => (current === next ? current : next))
    }
    update()
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', update)
      return () => window.removeEventListener('resize', update)
    }
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return { ref, width }
}

function formatTick(value: number, span: number): string {
  // Whole numbers for wide spans, one decimal for most metrics; keep two only for
  // sub-unit ratios (waist-to-height) where one decimal would repeat labels.
  const decimals = span >= 20 ? 0 : span >= 0.3 ? 1 : 2
  return String(Number(value.toFixed(decimals)))
}

function shortDate(iso: string): string {
  const date = parseISODate(iso)
  return date ? formatMonthDay(date) : iso
}

interface LineTrendChartProps {
  points: TrendPoint[]
  colorClass: string
  ariaLabel: string
  /** Optional shaded healthy/reference band drawn behind the line. */
  band?: ReferenceBand
  /** Optional dashed guide line, e.g. the 0.5 waist-to-height threshold. */
  guide?: ReferenceGuide
}

const CHART_HEIGHT = 216
const PAD_LEFT = 42
const PAD_RIGHT = 14
const PAD_TOP = 20
const PAD_BOTTOM = 30

export function LineTrendChart({
  points,
  colorClass,
  ariaLabel,
  band,
  guide,
}: LineTrendChartProps) {
  const { ref, width } = useChartWidth(520)
  const rawId = useId()
  const gradientId = `trend-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`
  const [activeIndex, setActiveIndex] = useState<number | null>(null)
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date))
  const plotWidth = Math.max(60, width - PAD_LEFT - PAD_RIGHT)
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM

  if (sorted.length === 0) {
    return <div ref={ref} className="min-w-0" />
  }

  const timed = sorted.map((point, index) => ({
    ...point,
    time: parseISODate(point.date)?.getTime() ?? index,
  }))
  const values = sorted.map((point) => point.value)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const span = rawMax - rawMin
  const padding = span === 0 ? Math.max(0.5, Math.abs(rawMax) * 0.01) : span * 0.15
  let minBound = rawMin - padding
  let maxBound = rawMax + padding
  if (band) {
    minBound = Math.min(minBound, band.min)
    maxBound = Math.max(maxBound, band.max)
  }
  if (guide) {
    minBound = Math.min(minBound, guide.value)
    maxBound = Math.max(maxBound, guide.value)
  }
  // Keep a little breathing room above/below reference guides and bands.
  if (band || guide) {
    const extra = Math.max(0.05, (maxBound - minBound) * 0.05)
    minBound -= extra
    maxBound += extra
  }
  const yMin = rawMin >= 0 ? Math.max(0, minBound) : minBound
  const yMax = maxBound <= yMin ? yMin + 1 : maxBound
  const yTicks = [yMax, (yMin + yMax) / 2, yMin]
  const ySpan = yMax - yMin

  const firstTime = timed[0]?.time ?? 0
  const lastTime = timed[timed.length - 1]?.time ?? firstTime
  const xFor = (time: number) =>
    firstTime === lastTime
      ? PAD_LEFT + plotWidth / 2
      : PAD_LEFT + ((time - firstTime) / (lastTime - firstTime)) * plotWidth
  const yFor = (value: number) => PAD_TOP + ((yMax - value) / (yMax - yMin)) * plotHeight

  const coordinates = timed.map((point) => ({
    ...point,
    x: xFor(point.time),
    y: yFor(point.value),
  }))
  const activePoint =
    activeIndex !== null && activeIndex >= 0 && activeIndex < coordinates.length
      ? coordinates[activeIndex]
      : undefined
  const linePath = coordinates
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ')
  const areaPath =
    coordinates.length > 1
      ? `${linePath} L ${coordinates[coordinates.length - 1].x} ${PAD_TOP + plotHeight} L ${coordinates[0].x} ${PAD_TOP + plotHeight} Z`
      : ''

  // Pick date labels right-to-left, skipping any that would collide in pixel space.
  // 64px leaves room for an end-anchored label at each edge plus 11px text.
  const minLabelGap = 64
  const labelIndexes: number[] = []
  for (let index = coordinates.length - 1; index >= 0; index -= 1) {
    const point = coordinates[index]
    if (!point) continue
    const collides = labelIndexes.some((selectedIndex) => {
      const selected = coordinates[selectedIndex]
      return selected ? Math.abs(selected.x - point.x) < minLabelGap : false
    })
    if (!collides) labelIndexes.push(index)
  }
  labelIndexes.reverse()
  const spansYears =
    timed.length > 1 &&
    new Date(firstTime).getFullYear() !== new Date(lastTime).getFullYear()

  function nearestIndex(clientX: number, element: SVGSVGElement): number | null {
    if (coordinates.length === 0) return null
    const rect = element.getBoundingClientRect()
    if (rect.width <= 0) return null
    const svgX = ((clientX - rect.left) / rect.width) * width
    let nearest = 0
    let bestDistance = Infinity
    coordinates.forEach((point, index) => {
      const distance = Math.abs(point.x - svgX)
      if (distance < bestDistance) {
        bestDistance = distance
        nearest = index
      }
    })
    return nearest
  }

  function handlePointer(event: PointerEvent<SVGSVGElement>) {
    setActiveIndex(nearestIndex(event.clientX, event.currentTarget))
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (coordinates.length === 0) return
    const current = activeIndex ?? coordinates.length - 1
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setActiveIndex(Math.max(0, current - 1))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      setActiveIndex(Math.min(coordinates.length - 1, current + 1))
    } else if (event.key === 'Home') {
      event.preventDefault()
      setActiveIndex(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      setActiveIndex(coordinates.length - 1)
    } else if (event.key === 'Escape') {
      setActiveIndex(null)
    }
  }

  const tooltipLeft = activePoint
    ? Math.min(Math.max(activePoint.x, 82), Math.max(82, width - 82))
    : 0
  const tooltipTop = activePoint
    ? activePoint.y > 58
      ? activePoint.y - 38
      : activePoint.y + 38
    : 0

  return (
    <div ref={ref} className="relative min-w-0">
      <svg
        role="img"
        aria-label={ariaLabel}
        tabIndex={0}
        width={width}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        className="block w-full max-w-full touch-pan-y overflow-visible rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-accent"
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setActiveIndex(null)}
        onFocus={() => setActiveIndex((current) => current ?? coordinates.length - 1)}
        onBlur={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
      >
        <title>{ariaLabel}</title>

        <g className="text-line" aria-hidden="true">
          {yTicks.map((tick, index) => (
            <line
              key={index}
              x1={PAD_LEFT}
              x2={width - PAD_RIGHT}
              y1={yFor(tick)}
              y2={yFor(tick)}
              stroke="currentColor"
              strokeDasharray={index === yTicks.length - 1 ? undefined : '3 5'}
              strokeWidth={1}
            />
          ))}
        </g>

        {band && band.max > band.min && (
          <rect
            x={PAD_LEFT}
            y={yFor(band.max)}
            width={plotWidth}
            height={Math.max(0, yFor(band.min) - yFor(band.max))}
            rx={4}
            className="fill-data-recovery/10"
            aria-hidden="true"
          />
        )}

        {guide && (
          <g className="text-ink-3" aria-hidden="true">
            <line
              x1={PAD_LEFT}
              x2={width - PAD_RIGHT}
              y1={yFor(guide.value)}
              y2={yFor(guide.value)}
              stroke="currentColor"
              strokeWidth={1}
              strokeDasharray="4 4"
              strokeOpacity={0.8}
            />
            {guide.label && (
              <text
                x={width - PAD_RIGHT}
                y={yFor(guide.value) - 5}
                textAnchor="end"
                fontSize={11}
                fontWeight={700}
                fill="currentColor"
              >
                {guide.label}
              </text>
            )}
          </g>
        )}

        <g className="fill-ink-3" aria-hidden="true" fontSize={11} fontWeight={500}>
          {yTicks.map((tick, index) => (
            <text
              key={index}
              x={PAD_LEFT - 8}
              y={yFor(tick)}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {formatTick(tick, ySpan)}
            </text>
          ))}
          {labelIndexes.map((index) => {
            const point = coordinates[index]
            if (!point) return null
            const anchor =
              point.x < PAD_LEFT + 24
                ? 'start'
                : point.x > width - PAD_RIGHT - 24
                  ? 'end'
                  : 'middle'
            return (
              <text
                key={`${point.date}-${index}`}
                x={point.x}
                y={PAD_TOP + plotHeight + 18}
                textAnchor={anchor}
              >
                {spansYears
                  ? `${formatMonthShort(parseISODate(point.date) ?? new Date(firstTime))} '${String(
                      (parseISODate(point.date) ?? new Date(firstTime)).getFullYear(),
                    ).slice(-2)}`
                  : shortDate(point.date)}
              </text>
            )
          })}
        </g>

        <g className={colorClass}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity={0.26} />
              <stop offset="65%" stopColor="currentColor" stopOpacity={0.08} />
              <stop offset="100%" stopColor="currentColor" stopOpacity={0} />
            </linearGradient>
          </defs>
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} stroke="none" />}
          {activePoint && (
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={PAD_TOP}
              y2={PAD_TOP + plotHeight}
              stroke="currentColor"
              strokeWidth={1}
              strokeDasharray="3 4"
              strokeOpacity={0.45}
            />
          )}
          {coordinates.length > 1 && (
            <path
              d={linePath}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {coordinates.map((point, index) => {
            const isLast = index === coordinates.length - 1
            const isActive = activePoint?.date === point.date
            return (
              <g key={`${point.date}-${index}`}>
                {(isLast || isActive) && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={isActive ? 11 : 10}
                    fill="currentColor"
                    fillOpacity={0.14}
                    aria-hidden="true"
                  />
                )}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isActive ? 5.5 : isLast ? 4.5 : 3.5}
                  className="fill-surface"
                  stroke="currentColor"
                  strokeWidth={isActive || isLast ? 3 : 2.5}
                >
                  <title>{point.tooltip}</title>
                </circle>
              </g>
            )
          })}
        </g>
      </svg>

      {activePoint && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none absolute z-10 max-w-[min(250px,85%)] -translate-x-1/2 -translate-y-1/2 whitespace-normal rounded-xl border border-line/70 bg-surface px-2.5 py-1.5 text-center text-xs font-semibold leading-snug text-ink shadow-pop"
          style={{ left: tooltipLeft, top: tooltipTop }}
        >
          {activePoint.tooltip}
        </div>
      )}
    </div>
  )
}

interface ActivityBarsChartProps {
  buckets: ActivityBucket[]
}

export function ActivityBarsChart({ buckets }: ActivityBarsChartProps) {
  const maxTotal = Math.max(0, ...buckets.map((bucket) => bucket.total))
  const axisMax = Math.max(2, Math.ceil(maxTotal / 2) * 2)
  const ticks = [axisMax, axisMax / 2, 0]
  const summary = buckets
    .filter((bucket) => bucket.total > 0)
    .map((bucket) => `${bucket.fullLabel}: ${bucket.total} session${bucket.total === 1 ? '' : 's'}`)
    .join(', ')
  const maxLabels = 7
  const labelStep = Math.max(1, Math.ceil(buckets.length / maxLabels))
  const isLabelVisible = (index: number) =>
    index === 0 || index === buckets.length - 1 || index % labelStep === 0
  const gapClass =
    buckets.length > 24 ? 'gap-[2px]' : buckets.length > 12 ? 'gap-1' : 'gap-1.5 sm:gap-2'
  // Avoid a single bucket stretching across the full width of the chart.
  const maxBarWidth =
    buckets.length <= 1 ? 96 : buckets.length <= 2 ? 72 : buckets.length <= 4 ? 56 : undefined

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold text-ink-2">
        {DAY_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${TYPE_META[type].dot}`} />
            {TYPE_META[type].label}
          </span>
        ))}
      </div>

      <div
        className="mt-5"
        role="group"
        aria-label={`Logged sessions: ${summary || 'none in this range'}`}
      >
        <div className="flex gap-2">
          <div
            className="relative h-44 w-8 shrink-0 text-right text-[11px] font-medium tabular-nums text-ink-3"
            aria-hidden="true"
          >
            {ticks.map((tick, index) => (
              <span
                key={index}
                className="absolute right-0 -translate-y-1/2"
                style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
              >
                {formatMetric(tick)}
              </span>
            ))}
          </div>
          <div className="relative h-44 min-w-0 flex-1">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
              {ticks.map((_, index) => (
                <span
                  key={index}
                  className={`absolute inset-x-0 border-t ${
                    index === ticks.length - 1 ? 'border-line-strong' : 'border-line/70'
                  }`}
                  style={{ top: `${(index / (ticks.length - 1)) * 100}%` }}
                />
              ))}
            </div>
            <div className={`absolute inset-0 flex items-end ${gapClass}`}>
              {buckets.map((bucket) => {
                const heightPercent = (bucket.total / axisMax) * 100
                const tooltip = `${bucket.fullLabel}: ${DAY_TYPES.map(
                  (type) => `${TYPE_META[type].label} ${bucket[type]}`,
                ).join(', ')}`
                return (
                  <div
                    key={bucket.key}
                    className="mx-auto flex h-full min-w-0 flex-1 flex-col justify-end rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    style={maxBarWidth ? { maxWidth: maxBarWidth } : undefined}
                    title={tooltip}
                    tabIndex={bucket.total > 0 ? 0 : undefined}
                    aria-label={`${bucket.fullLabel}: ${bucket.total} session${bucket.total === 1 ? '' : 's'}`}
                  >
                    {bucket.total > 0 && (
                      <div
                        className="flex w-full flex-col-reverse overflow-hidden rounded-t-lg"
                        style={{
                          height: `${heightPercent}%`,
                          minHeight: 2,
                        }}
                      >
                        {DAY_TYPES.map((type) => {
                          const count = bucket[type]
                          if (count === 0) return null
                          return (
                            <div
                              key={type}
                              style={{ flexGrow: count, flexBasis: 0 }}
                              className={TYPE_META[type].dot}
                            />
                          )
                        })}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
        <div
          className="ml-10 mt-2.5 grid gap-1 text-center text-[11px] font-medium tabular-nums text-ink-3 sm:text-xs"
          style={{ gridTemplateColumns: `repeat(${buckets.length}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {buckets.map((bucket, index) => (
            <span key={bucket.key} className="min-w-0 whitespace-nowrap">
              {isLabelVisible(index) ? bucket.label : ''}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export interface DonutSegment {
  key: string
  label: string
  value: number
  /** Tailwind stroke color class, e.g. `stroke-amber-500 dark:stroke-amber-400`. */
  strokeClass: string
}

interface DonutChartProps {
  segments: DonutSegment[]
  centerValue: string
  centerLabel: string
  ariaLabel: string
}

/** Compact donut chart for composition breakdowns such as workout mix. */
export function DonutChart({ segments, centerValue, centerLabel, ariaLabel }: DonutChartProps) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0)
  const radius = 42
  const circumference = 2 * Math.PI * radius
  const arcs = segments
    .filter((segment) => segment.value > 0)
    .reduce<Array<DonutSegment & { fraction: number; offset: number }>>((acc, segment) => {
      const previous = acc[acc.length - 1]
      const fraction = total > 0 ? segment.value / total : 0
      acc.push({
        ...segment,
        fraction,
        offset: previous ? previous.offset + previous.fraction * circumference : 0,
      })
      return acc
    }, [])

  return (
    <div className="relative h-36 w-36 shrink-0">
      <svg viewBox="0 0 120 120" role="img" aria-label={ariaLabel} className="h-full w-full">
        <title>{ariaLabel}</title>
        <g transform="rotate(-90 60 60)">
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            strokeWidth="14"
            className="stroke-surface-3"
          />
          {arcs.map((arc) => {
            const dash = Math.max(0.5, arc.fraction * circumference - 2)
            const gap = circumference - dash
            return (
              <circle
                key={arc.key}
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                strokeWidth="14"
                strokeDasharray={`${dash} ${gap}`}
                strokeDashoffset={-arc.offset}
                strokeLinecap="butt"
                className={arc.strokeClass}
              />
            )
          })}
        </g>
      </svg>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[28px] font-bold leading-none tracking-[-0.04em] tabular-nums text-ink">
          {centerValue}
        </span>
        <span className="mt-1 text-[11px] font-bold uppercase tracking-[0.1em] text-ink-3">
          {centerLabel}
        </span>
      </div>
    </div>
  )
}

interface WeekdayActivityChartProps {
  days: WeekdayActivity[]
}

/** Mon–Sun active-day bars for the selected range. */
export function WeekdayActivityChart({ days }: WeekdayActivityChartProps) {
  const max = Math.max(1, ...days.map((day) => day.count))
  const summary = days.map((day) => `${day.label} ${day.count}`).join(', ')

  return (
    <div>
      <div
        className="flex h-40 items-stretch gap-2 sm:gap-3"
        role="img"
        aria-label={`Active days by weekday: ${summary}`}
      >
        {days.map((day) => {
          const heightPercent = day.count > 0 ? Math.max(8, (day.count / max) * 100) : 0
          const tooltip = `${day.label}: ${day.count} active day${day.count === 1 ? '' : 's'}`
          return (
            <div
              key={day.weekday}
              className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
              title={tooltip}
            >
              <span className="h-4 text-[11px] font-semibold tabular-nums text-ink-3">
                {day.count > 0 ? day.count : ''}
              </span>
              <div className="flex w-full flex-1 items-end justify-center" aria-hidden="true">
                <div
                  className={`w-full max-w-10 rounded-t-[10px] transition-all ${
                    day.count === 0
                      ? 'bg-surface-2'
                      : day.count === max
                        ? 'brand-gradient'
                        : 'bg-ink/20 dark:bg-white/15'
                  }`}
                  style={{ height: day.count > 0 ? `${heightPercent}%` : '3px' }}
                />
              </div>
              <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-ink-3">
                {day.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
