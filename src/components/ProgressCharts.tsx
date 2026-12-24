import { useEffect, useId, useRef, useState } from 'react'
import type { WeeklyActivity } from '../lib/progress'
import { DAY_TYPES } from '../lib/dayTypes'
import { formatMetric } from '../lib/format'
import { formatMonthDay, parseISODate } from '../lib/date'
import { TYPE_META } from '../lib/typeMeta'

export interface TrendPoint {
  date: string
  value: number
  tooltip: string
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

function formatTick(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return String(rounded)
}

function shortDate(iso: string): string {
  const date = parseISODate(iso)
  return date ? formatMonthDay(date) : iso
}

function compactDate(iso: string): string {
  const date = parseISODate(iso)
  return date ? `${date.getMonth() + 1}/${date.getDate()}` : iso
}

interface LineTrendChartProps {
  points: TrendPoint[]
  colorClass: string
  ariaLabel: string
}

const CHART_HEIGHT = 216
const PAD_LEFT = 42
const PAD_RIGHT = 14
const PAD_TOP = 20
const PAD_BOTTOM = 30

export function LineTrendChart({ points, colorClass, ariaLabel }: LineTrendChartProps) {
  const { ref, width } = useChartWidth(520)
  const rawId = useId()
  const gradientId = `trend-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`
  const sorted = [...points].sort((a, b) => a.date.localeCompare(b.date))
  const plotWidth = Math.max(60, width - PAD_LEFT - PAD_RIGHT)
  const plotHeight = CHART_HEIGHT - PAD_TOP - PAD_BOTTOM

  const timed = sorted.map((point, index) => ({
    ...point,
    time: parseISODate(point.date)?.getTime() ?? index,
  }))
  const values = sorted.map((point) => point.value)
  const rawMin = Math.min(...values)
  const rawMax = Math.max(...values)
  const span = rawMax - rawMin
  const padding = span === 0 ? Math.max(0.5, Math.abs(rawMax) * 0.01) : span * 0.15
  const yMin = Math.max(0, rawMin - padding)
  const yMax = rawMax + padding
  const yTicks = [yMax, (yMin + yMax) / 2, yMin]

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
  const linePath = coordinates
    .map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`)
    .join(' ')
  const areaPath =
    coordinates.length > 1
      ? `${linePath} L ${coordinates[coordinates.length - 1].x} ${PAD_TOP + plotHeight} L ${coordinates[0].x} ${PAD_TOP + plotHeight} Z`
      : ''

  const maxLabels = Math.max(2, Math.floor(plotWidth / 76))
  const labelIndexes: number[] = []
  if (coordinates.length <= maxLabels) {
    for (let index = 0; index < coordinates.length; index += 1) labelIndexes.push(index)
  } else {
    for (let slot = 0; slot < maxLabels; slot += 1) {
      const index = Math.round((slot * (coordinates.length - 1)) / (maxLabels - 1))
      if (!labelIndexes.includes(index)) labelIndexes.push(index)
    }
  }

  return (
    <div ref={ref} className="min-w-0">
      <svg
        role="img"
        aria-label={ariaLabel}
        width={width}
        height={CHART_HEIGHT}
        viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
        className="block w-full max-w-full overflow-visible"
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

        <g className="fill-ink-3" aria-hidden="true" fontSize={10} fontWeight={500}>
          {yTicks.map((tick, index) => (
            <text
              key={index}
              x={PAD_LEFT - 8}
              y={yFor(tick)}
              textAnchor="end"
              dominantBaseline="middle"
            >
              {formatTick(tick)}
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
                {shortDate(point.date)}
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
            return (
              <g key={`${point.date}-${index}`}>
                {isLast && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={10}
                    fill="currentColor"
                    fillOpacity={0.14}
                    aria-hidden="true"
                  />
                )}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isLast ? 4.5 : 3.5}
                  className="fill-surface"
                  stroke="currentColor"
                  strokeWidth={isLast ? 3 : 2.5}
                >
                  <title>{point.tooltip}</title>
                </circle>
              </g>
            )
          })}
        </g>
      </svg>
    </div>
  )
}

interface WeeklyActivityChartProps {
  weeks: WeeklyActivity[]
}

export function WeeklyActivityChart({ weeks }: WeeklyActivityChartProps) {
  const maxTotal = Math.max(0, ...weeks.map((week) => week.total))
  const axisMax = Math.max(2, Math.ceil(maxTotal / 2) * 2)
  const ticks = [axisMax, axisMax / 2, 0]
  const summary = weeks
    .map((week) => `${week.label}: ${week.total} session${week.total === 1 ? '' : 's'}`)
    .join(', ')

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-semibold text-ink-2">
        {DAY_TYPES.map((type) => (
          <span key={type} className="inline-flex items-center gap-1.5">
            <span className={`h-2 w-2 rounded-full ${TYPE_META[type].dot}`} />
            {TYPE_META[type].label}
          </span>
        ))}
      </div>

      <div className="mt-5" role="img" aria-label={`Weekly logged sessions: ${summary}`}>
        <div className="flex gap-2">
          <div
            className="relative h-44 w-7 shrink-0 text-right text-[10px] font-medium tabular-nums text-ink-3"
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
            <div className="absolute inset-0 flex items-end gap-1.5 sm:gap-2">
              {weeks.map((week) => {
                const heightPercent = (week.total / axisMax) * 100
                const tooltip = `${week.label}: ${DAY_TYPES.map(
                  (type) => `${TYPE_META[type].label} ${week[type]}`,
                ).join(', ')}`
                return (
                  <div
                    key={week.weekStart}
                    className="flex h-full min-w-0 flex-1 flex-col justify-end"
                    title={tooltip}
                  >
                    {week.total > 0 && (
                      <div
                        className="flex w-full flex-col-reverse overflow-hidden rounded-t-lg"
                        style={{ height: `${heightPercent}%` }}
                      >
                        {DAY_TYPES.map((type) => {
                          const count = week[type]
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
          className="ml-9 mt-2.5 grid gap-1 text-center text-[10px] font-medium text-ink-3 sm:text-[11px]"
          style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
          aria-hidden="true"
        >
          {weeks.map((week) => (
            <span key={week.weekStart} className="whitespace-nowrap">
              <span className="hidden sm:inline">{week.label}</span>
              <span className="sm:hidden">{compactDate(week.weekStart)}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
