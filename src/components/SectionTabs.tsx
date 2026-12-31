import { Dumbbell, Ruler } from 'lucide-react'

export type TrackerSection = 'workout' | 'body'

interface SectionTabsProps {
  value: TrackerSection
  onChange: (section: TrackerSection) => void
  /** `sm` for day cards/dialog headers, `xs` for compact week cards. */
  size?: 'md' | 'sm' | 'xs'
  className?: string
  ariaLabel?: string
}

const SECTIONS = [
  { id: 'workout', label: 'Workout', Icon: Dumbbell },
  { id: 'body', label: 'Body', Icon: Ruler },
] as const

/** Shared Workout / Body two-tab control used where a day has both kinds of data. */
export function SectionTabs({
  value,
  onChange,
  size = 'md',
  className = '',
  ariaLabel = 'Section',
}: SectionTabsProps) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-1 rounded-full border border-line/70 bg-surface-2 p-1 ${className}`}
    >
      {SECTIONS.map(({ id, label, Icon }) => {
        const active = value === id
        return (
          <button
            key={id}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              size === 'xs'
                ? 'min-h-8 px-2.5 py-1.5 text-[11px]'
                : size === 'sm'
                  ? 'min-h-8 px-3 py-1.5 text-xs'
                  : 'px-4 py-2 text-sm'
            } ${
              active
                ? 'bg-accent text-on-accent shadow-sm'
                : 'text-ink-2 hover:bg-surface/70 hover:text-ink'
            }`}
          >
            {size !== 'xs' && (
              <Icon
                aria-hidden="true"
                className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'}
              />
            )}
            {label}
          </button>
        )
      })}
    </div>
  )
}
