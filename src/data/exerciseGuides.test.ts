import { describe, expect, it } from 'vitest'
import { EXERCISES } from './exercises'
import { EXERCISE_GUIDES } from './exerciseGuides'
import { EXERCISE_MUSCLE_AREA, MUSCLE_AREAS } from '../lib/metrics'

const ALL_EXERCISES = Object.values(EXERCISES).flat()
const CAMERA_WORDING = /\bcamera\b|\bframe\b|workout-buddy/i

describe('exercise form guides', () => {
  it('covers every catalog exercise and nothing else', () => {
    const catalogIds = ALL_EXERCISES.map((exercise) => exercise.id).sort()
    expect(Object.keys(EXERCISE_GUIDES).sort()).toEqual(catalogIds)
  })

  it.each(ALL_EXERCISES.map((exercise) => [exercise.id] as const))(
    'has complete, camera-free guidance for %s',
    (id) => {
      const guide = EXERCISE_GUIDES[id]
      expect(guide).toBeDefined()
      expect(guide.why.trim().length).toBeGreaterThan(20)
      expect(guide.equipment.trim().length).toBeGreaterThan(10)
      expect(guide.setup.trim().length).toBeGreaterThan(30)
      expect(guide.standard.trim().length).toBeGreaterThan(20)
      expect(guide.breathing.trim().length).toBeGreaterThan(10)
      expect(guide.steps.length).toBeGreaterThanOrEqual(2)
      expect(guide.mistakes.length).toBeGreaterThanOrEqual(2)
      for (const step of guide.steps) expect(step.trim().length).toBeGreaterThan(10)
      for (const mistake of guide.mistakes) expect(mistake.trim().length).toBeGreaterThan(5)

      const text = [
        guide.why,
        guide.equipment,
        guide.setup,
        guide.standard,
        guide.breathing,
        ...guide.steps,
        ...guide.mistakes,
      ].join(' ')
      expect(text).not.toMatch(CAMERA_WORDING)

      if (id in EXERCISE_MUSCLE_AREA) {
        expect(guide.area).toBe(EXERCISE_MUSCLE_AREA[id])
      } else {
        expect(guide.area).toBeUndefined()
      }
    },
  )

  it('only assigns valid muscle areas to strength exercises', () => {
    const strengthIds = new Set(EXERCISES.strength.map((exercise) => exercise.id))
    for (const [id, guide] of Object.entries(EXERCISE_GUIDES)) {
      if (strengthIds.has(id)) {
        expect(guide.area).toBeDefined()
        expect(MUSCLE_AREAS).toContain(guide.area)
        expect(guide.area).toBe(EXERCISE_MUSCLE_AREA[id])
      } else {
        expect(guide.area).toBeUndefined()
      }
    }
    expect(Object.keys(EXERCISE_MUSCLE_AREA).sort()).toEqual([...strengthIds].sort())
  })
})
