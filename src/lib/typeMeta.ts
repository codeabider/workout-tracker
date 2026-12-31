import { Dumbbell, HeartPulse, Leaf, type LucideIcon } from 'lucide-react'
import type { DayType } from '../types'
import { DAY_TYPES } from './dayTypes'

export { DAY_TYPES }

interface TypeMeta {
  label: string
  Icon: LucideIcon
  softBg: string
  border: string
  text: string
  badge: string
  dot: string
  active: string
  cellTint: string
}

/** Butter & Plum type palette: pastel fills, AA-contrast ink for text, mid-tone chart dots. */
export const TYPE_META: Record<DayType, TypeMeta> = {
  strength: {
    label: 'Strength',
    Icon: Dumbbell,
    softBg: 'bg-pastel-strength/30',
    border: 'border-data-strength/30',
    text: 'text-data-strength',
    badge: 'bg-pastel-strength/55 text-data-strength',
    dot: 'bg-chart-strength',
    active: 'border-data-strength/50 bg-pastel-strength/70 text-data-strength',
    cellTint: 'bg-pastel-strength/25',
  },
  cardio: {
    label: 'Cardio',
    Icon: HeartPulse,
    softBg: 'bg-pastel-cardio/30',
    border: 'border-data-cardio/30',
    text: 'text-data-cardio',
    badge: 'bg-pastel-cardio/55 text-data-cardio',
    dot: 'bg-chart-cardio',
    active: 'border-data-cardio/50 bg-pastel-cardio/70 text-data-cardio',
    cellTint: 'bg-pastel-cardio/25',
  },
  recovery: {
    label: 'Recovery',
    Icon: Leaf,
    softBg: 'bg-pastel-recovery/30',
    border: 'border-data-recovery/30',
    text: 'text-data-recovery',
    badge: 'bg-pastel-recovery/55 text-data-recovery',
    dot: 'bg-chart-recovery',
    active: 'border-data-recovery/50 bg-pastel-recovery/70 text-data-recovery',
    cellTint: 'bg-pastel-recovery/25',
  },
}
