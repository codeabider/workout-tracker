import { TYPE_META } from '../lib/typeMeta'
import type { DayType } from '../types'

export function TypeBadge({ type, size = 'sm' }: { type: DayType; size?: 'sm' | 'md' }) {
  const meta = TYPE_META[type]
  const Icon = meta.Icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-semibold ${meta.badge} ${
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'
      }`}
    >
      <Icon className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} strokeWidth={2.2} />
      {meta.label}
    </span>
  )
}
