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

export const TYPE_META: Record<DayType, TypeMeta> = {
  strength: {
    label: 'Strength',
    Icon: Dumbbell,
    softBg: 'bg-amber-500/5 dark:bg-amber-400/10',
    border: 'border-amber-500/20 dark:border-amber-400/20',
    text: 'text-amber-700 dark:text-amber-300',
    badge: 'bg-amber-500/10 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
    dot: 'bg-amber-500 dark:bg-amber-400',
    active:
      'border-amber-500/60 bg-amber-500/10 text-amber-900 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-100',
    cellTint: 'bg-amber-500/5 dark:bg-amber-400/5',
  },
  cardio: {
    label: 'Cardio',
    Icon: HeartPulse,
    softBg: 'bg-sky-500/5 dark:bg-sky-400/10',
    border: 'border-sky-500/20 dark:border-sky-400/20',
    text: 'text-sky-700 dark:text-sky-300',
    badge: 'bg-sky-500/10 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200',
    dot: 'bg-sky-500 dark:bg-sky-400',
    active:
      'border-sky-500/60 bg-sky-500/10 text-sky-900 dark:border-sky-400/50 dark:bg-sky-400/15 dark:text-sky-100',
    cellTint: 'bg-sky-500/5 dark:bg-sky-400/5',
  },
  recovery: {
    label: 'Recovery',
    Icon: Leaf,
    softBg: 'bg-emerald-500/5 dark:bg-emerald-400/10',
    border: 'border-emerald-500/20 dark:border-emerald-400/20',
    text: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-500/10 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
    active:
      'border-emerald-500/60 bg-emerald-500/10 text-emerald-900 dark:border-emerald-400/50 dark:bg-emerald-400/15 dark:text-emerald-100',
    cellTint: 'bg-emerald-500/5 dark:bg-emerald-400/5',
  },
}
