import type { DayPlan, DayType, LogSection, PlanItem, WorkoutLog } from '../types'
import { DAY_TYPES } from './dayTypes'

export const DAILY_RECOVERY_WALK_ITEMS: PlanItem[] = [
  { exerciseId: 'incline-walk', sets: 1 },
]

export function dailyRecoveryWalkItems(): PlanItem[] {
  return DAILY_RECOVERY_WALK_ITEMS.map((item) => ({ ...item }))
}

export interface EffectiveSection {
  type: DayType
  planned: boolean
  plannedItems: PlanItem[]
  items: PlanItem[]
  logSection?: LogSection
}

export function planItemsFromLogSection(section: LogSection): PlanItem[] {
  return section.results.map((result) => ({
    exerciseId: result.exerciseId,
    sets: Math.max(1, result.values.length),
  }))
}

export function sortPlans(plans: DayPlan[]): DayPlan[] {
  return DAY_TYPES.flatMap((type) => plans.filter((plan) => plan.type === type))
}

export function sortLogSections(sections: LogSection[]): LogSection[] {
  return DAY_TYPES.flatMap((type) => sections.filter((section) => section.type === type))
}

export function setPlanForType(plans: DayPlan[], type: DayType, items: PlanItem[]): DayPlan[] {
  const next = plans.some((plan) => plan.type === type)
    ? plans.map((plan) => (plan.type === type ? { type, items } : plan))
    : [...plans, { type, items }]
  return sortPlans(next)
}

export function addPlanType(plans: DayPlan[], type: DayType): DayPlan[] {
  if (plans.some((plan) => plan.type === type)) return plans
  return sortPlans([...plans, { type, items: [] }])
}

export function removePlanType(plans: DayPlan[], type: DayType): DayPlan[] {
  return plans.filter((plan) => plan.type !== type)
}

/**
 * Overlay a date's one-off plans on top of the weekday schedule. A one-off plan for
 * a type overrides the recurring schedule plan for that date only.
 */
export function mergeDayPlans(
  schedulePlans: DayPlan[] = [],
  datePlans: DayPlan[] = [],
): DayPlan[] {
  if (datePlans.length === 0) return schedulePlans
  const dateTypes = new Set(datePlans.map((plan) => plan.type))
  return sortPlans([
    ...schedulePlans.filter((plan) => !dateTypes.has(plan.type)),
    ...datePlans,
  ])
}

export function buildDaySections(plans: DayPlan[] = [], log?: WorkoutLog): EffectiveSection[] {
  const present = new Set<DayType>()
  for (const plan of plans) present.add(plan.type)
  for (const section of log?.sections ?? []) present.add(section.type)

  return DAY_TYPES.filter((type) => present.has(type)).map((type) => {
    const plan = plans.find((entry) => entry.type === type)
    const logSection = log?.sections.find((section) => section.type === type)
    const plannedItems = plan?.items ?? []
    const items =
      plannedItems.length > 0
        ? plannedItems
        : logSection
          ? planItemsFromLogSection(logSection)
          : []
    return { type, planned: Boolean(plan), plannedItems, items, logSection }
  })
}
