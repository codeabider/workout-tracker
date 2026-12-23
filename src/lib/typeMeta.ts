import { Dumbbell, HeartPulse, Leaf, type LucideIcon } from 'lucide-react'
import type { DayType } from '../types'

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

export const DAY_TYPES: DayType[] = ['strength', 'cardio', 'recovery']

export const TYPE_META: Record<DayType, TypeMeta> = {
  strength: {
    label: 'Strength',
    Icon: Dumbbell,
    softBg: 'bg-amber-50 dark:bg-amber-400/10',
    border: 'border-amber-200 dark:border-amber-400/25',
    text: 'text-amber-700 dark:text-amber-300',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-400/15 dark:text-amber-200',
    dot: 'bg-amber-500',
    active:
      'border-amber-400 bg-amber-50 text-amber-800 ring-2 ring-amber-200 dark:border-amber-400/60 dark:bg-amber-400/15 dark:text-amber-100 dark:ring-amber-400/20',
    cellTint: 'bg-amber-50/70 dark:bg-amber-400/5',
  },
  cardio: {
    label: 'Cardio',
    Icon: HeartPulse,
    softBg: 'bg-sky-50 dark:bg-sky-400/10',
    border: 'border-sky-200 dark:border-sky-400/25',
    text: 'text-sky-700 dark:text-sky-300',
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-400/15 dark:text-sky-200',
    dot: 'bg-sky-500',
    active:
      'border-sky-400 bg-sky-50 text-sky-800 ring-2 ring-sky-200 dark:border-sky-400/60 dark:bg-sky-400/15 dark:text-sky-100 dark:ring-sky-400/20',
    cellTint: 'bg-sky-50/70 dark:bg-sky-400/5',
  },
  recovery: {
    label: 'Recovery',
    Icon: Leaf,
    softBg: 'bg-emerald-50 dark:bg-emerald-400/10',
    border: 'border-emerald-200 dark:border-emerald-400/25',
    text: 'text-emerald-700 dark:text-emerald-300',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-200',
    dot: 'bg-emerald-500',
    active:
      'border-emerald-400 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-200 dark:border-emerald-400/60 dark:bg-emerald-400/15 dark:text-emerald-100 dark:ring-emerald-400/20',
    cellTint: 'bg-emerald-50/70 dark:bg-emerald-400/5',
  },
}
