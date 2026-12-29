import { describe, expect, it } from 'vitest'
import type { ExerciseResult, WorkoutLog } from '../types'
import {
  estimate1RM,
  isWorkingSetValue,
  loadFactor,
  logMetrics,
  periodSummary,
  planCompletion,
  rangeMetrics,
  resultMetrics,
  strengthAreaSets,
  volumeHistory,
} from './metrics'
import { exerciseProgress } from './progress'

function result(
  exerciseId: string,
  values: (number | null)[],
  weights?: (number | null)[],
): ExerciseResult {
  return {
    exerciseId,
    exerciseName: exerciseId,
    unit: 'reps',
    values,
    ...(weights ? { weights } : {}),
  }
}

describe('working set validation', () => {
  it('accepts only finite values above zero', () => {
    expect(isWorkingSetValue(1)).toBe(true)
    expect(isWorkingSetValue(0)).toBe(false)
    expect(isWorkingSetValue(-3)).toBe(false)
    expect(isWorkingSetValue(Number.NaN)).toBe(false)
    expect(isWorkingSetValue(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isWorkingSetValue(null)).toBe(false)
    expect(isWorkingSetValue(undefined)).toBe(false)
  })
})

describe('volume load and result metrics', () => {
  it('doubles per-hand dumbbell weights for both hands', () => {
    const metrics = resultMetrics({
      ...result('dumbbell-floor-press', [10, 0, 8, null], [12, 12, 12, 14]),
    })
    expect(metrics.sets).toBe(2)
    expect(metrics.total).toBe(18)
    expect(metrics.volume).toBe(12 * 2 * 10 + 12 * 2 * 8)
    expect(metrics.topWeight).toBe(12)
    expect(metrics.best1RM).toBe(16)
    expect(metrics.reps).toBe(18)
  })

  it('keeps single-arm dumbbell weights as one load', () => {
    expect(loadFactor('single-arm-dumbbell-row', 'per-hand')).toBe(1)
    expect(loadFactor('dumbbell-floor-press', 'per-hand')).toBe(2)
    expect(loadFactor('ez-bar-curl', 'total')).toBe(1)
    expect(resultMetrics(result('single-arm-dumbbell-row', [10], [20])).volume).toBe(200)
  })

  it('uses EZ-bar totals without doubling', () => {
    const metrics = resultMetrics(result('ez-bar-curl', [8, 8], [24, 24]))
    expect(metrics.volume).toBe(24 * 16)
    expect(metrics.topWeight).toBe(24)
  })

  it('ignores weights for sets that are skipped or zero', () => {
    const metrics = resultMetrics(result('ez-bar-curl', [0, null, 10], [24, 24, null]))
    expect(metrics.sets).toBe(1)
    expect(metrics.total).toBe(10)
    expect(metrics.volume).toBe(0)
    expect(metrics.topWeight).toBeNull()
    expect(metrics.best1RM).toBeNull()
  })

  it('adds no volume or 1RM for bodyweight and timed work', () => {
    const pullups = resultMetrics(result('pull-ups', [8, 12]))
    expect(pullups.sets).toBe(2)
    expect(pullups.reps).toBe(20)
    expect(pullups.volume).toBe(0)
    expect(pullups.best1RM).toBeNull()

    const plank = resultMetrics({ ...result('side-plank', [30, 45]), unit: 'secs' })
    expect(plank.timedMinutes).toBeCloseTo(1.25)
    expect(plank.reps).toBe(0)
  })

  it('returns empty metrics for all-blank results', () => {
    const metrics = resultMetrics(result('pull-ups', [null, 0]))
    expect(metrics.sets).toBe(0)
    expect(metrics.total).toBe(0)
    expect(metrics.volume).toBe(0)
  })
})

describe('Epley estimated 1RM', () => {
  it('computes weight × (1 + reps / 30), rounded to 0.1 kg', () => {
    expect(estimate1RM(100, 5)).toBe(116.7)
    expect(estimate1RM(12, 10)).toBe(16)
    expect(estimate1RM(20, 1)).toBe(20.7)
    expect(estimate1RM(30, 15)).toBe(45)
  })

  it('rejects invalid weights and unreliable high-rep sets', () => {
    expect(estimate1RM(0, 5)).toBeNull()
    expect(estimate1RM(-10, 5)).toBeNull()
    expect(estimate1RM(30, 0)).toBeNull()
    expect(estimate1RM(30, 16)).toBeNull()
  })

  it('excludes high-rep sets from a session best while still counting volume', () => {
    const metrics = resultMetrics(result('ez-bar-curl', [20, 8], [30, 30]))
    expect(metrics.volume).toBe(30 * 28)
    expect(metrics.best1RM).toBe(30 * (1 + 8 / 30))
  })
})

describe('log and range metrics', () => {
  const logs: Record<string, WorkoutLog> = {
    '2026-01-05': {
      date: '2026-01-05',
      sections: [
        {
          type: 'strength',
          savedAt: '2026-01-05T18:00:00.000Z',
          results: [result('dumbbell-floor-press', [10, 10], [12, 12]), result('pull-ups', [8])],
        },
      ],
    },
    '2026-01-07': {
      date: '2026-01-07',
      sections: [
        {
          type: 'strength',
          savedAt: '2026-01-07T18:00:00.000Z',
          results: [result('ez-bar-curl', [10], [20])],
        },
        {
          type: 'cardio',
          savedAt: '2026-01-07T18:10:00.000Z',
          results: [{ exerciseId: 'cycling', exerciseName: 'Cycling', unit: 'mins', values: [30] }],
        },
      ],
    },
    '2025-12-31': {
      date: '2025-12-31',
      sections: [
        {
          type: 'strength',
          savedAt: '2025-12-31T18:00:00.000Z',
          results: [result('ez-bar-curl', [10], [100])],
        },
      ],
    },
  }

  it('summarises one log', () => {
    const metrics = logMetrics(logs['2026-01-05'])
    expect(metrics.sessions).toBe(1)
    expect(metrics.exercises).toBe(2)
    expect(metrics.sets).toBe(3)
    expect(metrics.volume).toBe(12 * 2 * 20)
    expect(metrics.byType.strength).toBe(1)
  })

  it('respects inclusive range bounds', () => {
    const metrics = rangeMetrics(logs, { unit: 'days', amount: 3 }, new Date(2026, 0, 7))
    // Jan 5–7 inclusive
    expect(metrics.sessions).toBe(3)
    expect(metrics.activeDays).toBe(2)
    expect(metrics.sets).toBe(5)
    expect(metrics.volume).toBe(480 + 200)
    expect(metrics.byType).toEqual({ strength: 2, cardio: 1, recovery: 0 })
  })

  it('buckets volume history by the range unit and ignores out-of-range logs', () => {
    const history = volumeHistory(logs, { unit: 'days', amount: 2 }, new Date(2026, 0, 7))
    expect(history.map((bucket) => bucket.key)).toEqual(['2026-01-06', '2026-01-07'])
    expect(history[0].volume).toBe(0)
    expect(history[1].volume).toBe(200)
  })

  it('groups strength working sets by primary muscle area', () => {
    const areas = strengthAreaSets(logs, { unit: 'days', amount: 3 }, new Date(2026, 0, 7))
    const byArea = Object.fromEntries(areas.map((entry) => [entry.area, entry.sets]))
    expect(byArea.chest).toBe(2)
    expect(byArea.back).toBe(1)
    expect(byArea.arms).toBe(1)
    expect(areas).toHaveLength(7)
  })
})

describe('plan completion and period summaries', () => {
  const start = new Date(2026, 0, 5) // Monday
  const end = new Date(2026, 0, 11) // Sunday
  const plans = {
    1: [{ type: 'strength' as const, items: [] }],
    3: [
      { type: 'strength' as const, items: [] },
      { type: 'cardio' as const, items: [] },
    ],
  }
  const datePlans = {
    '2026-01-06': [{ type: 'recovery' as const, items: [] }],
  }
  const logs: Record<string, WorkoutLog> = {
    '2026-01-05': {
      date: '2026-01-05',
      sections: [
        {
          type: 'strength',
          savedAt: 'x',
          results: [result('ez-bar-curl', [10], [20])],
        },
      ],
    },
    '2026-01-07': {
      date: '2026-01-07',
      sections: [
        {
          type: 'strength',
          savedAt: 'x',
          results: [result('ez-bar-curl', [10], [20])],
        },
      ],
    },
    '2026-01-09': {
      date: '2026-01-09',
      sections: [
        {
          type: 'recovery',
          savedAt: 'x',
          results: [{ exerciseId: 'easy-walk', exerciseName: 'Easy Walk', unit: 'mins', values: [20] }],
        },
      ],
    },
  }

  it('counts planned sessions, completed matches, and extra unplanned logs', () => {
    const completion = planCompletion({ logs, plans, datePlans }, start, end)
    expect(completion.planned).toBe(4) // Mon strength, Tue recovery, Wed strength + cardio
    expect(completion.completed).toBe(2)
    expect(completion.extra).toBe(1) // Friday recovery had no plan
    expect(completion.pct).toBe(50)
  })

  it('returns null percent when nothing was planned', () => {
    const completion = planCompletion({ logs, plans: {}, datePlans: {} }, start, end)
    expect(completion.planned).toBe(0)
    expect(completion.pct).toBeNull()
    expect(completion.extra).toBe(3)
  })

  it('aggregates workouts and body check-ins across the window', () => {
    const summary = periodSummary(
      {
        logs,
        plans,
        datePlans,
        bodyWeights: { '2026-01-05': 76.2, '2026-01-06': 0 },
        bodyMeasurements: { '2026-01-08': { waist: 82 } },
      },
      start,
      end,
    )
    expect(summary.sessions).toBe(3)
    expect(summary.activeDays).toBe(3)
    expect(summary.sets).toBe(3)
    expect(summary.volume).toBe(400)
    expect(summary.timedMinutes).toBe(20)
    expect(summary.bodyCheckIns).toBe(2)
    expect(summary.completed).toBe(2)
    expect(summary.planned).toBe(4)
  })
})

describe('exerciseProgress', () => {
  it('does not leak exercises with no valid sets', () => {
    const logs: Record<string, WorkoutLog> = {
      '2026-01-05': {
        date: '2026-01-05',
        sections: [
          {
            type: 'strength',
            savedAt: 'x',
            results: [result('pull-ups', [null, 0]), result('ez-bar-curl', [10], [20])],
          },
        ],
      },
    }
    const progress = exerciseProgress(logs)
    expect(progress.map((entry) => entry.exerciseId)).toEqual(['ez-bar-curl'])
  })

  it('adds best1RM per session and merges same-day results', () => {
    const logs: Record<string, WorkoutLog> = {
      '2026-01-05': {
        date: '2026-01-05',
        sections: [
          {
            type: 'strength',
            savedAt: 'x',
            results: [result('ez-bar-curl', [8], [24])],
          },
          {
            type: 'strength',
            savedAt: 'x',
            results: [result('ez-bar-curl', [10], [20])],
          },
        ],
      },
    }
    const progress = exerciseProgress(logs)
    expect(progress).toHaveLength(1)
    expect(progress[0].sessions).toHaveLength(1)
    const session = progress[0].sessions[0]
    expect(session.sets).toBe(2)
    expect(session.total).toBe(18)
    expect(session.topWeight).toBe(24)
    // 24 kg × 8 reps = 30.4 beats 20 kg × 10 reps ≈ 26.7
    expect(session.best1RM).toBe(30.4)
  })
})
