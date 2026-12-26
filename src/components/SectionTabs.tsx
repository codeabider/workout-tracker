import { Dumbbell, Ruler } from 'lucide-react'

export type TrackerSection = 'workout' | 'body'

interface SectionTabsProps {
  value: TrackerSection
  onChange: (section: TrackerSection) => void
  /** Compact variant for dialog headers. */
  size?: 'md' | 'sm'
  className?: string
}

const SECTIONS = [
  { id: 'workout', label: 'Workout', Icon: Dumbbell },
  { id: 'body', label: 'Body', Icon: Ruler },
] as const

/** The shared Workout / Body two-tab control used by every view and the day dialog. */
export function SectionTabs({ value, onChange, size = 'md', className = '' }: SectionTabsProps) {
  return (
    <div
      role="group"
      aria-label="Section"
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
            className={`inline-flex items-center gap-1.5 rounded-full font-semibold transition duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
              size === 'sm' ? 'px-3 py-1.5 text-[12px]' : 'px-4 py-2 text-sm'
            } ${
              active
                ? 'bg-ink text-canvas shadow-sm'
                : 'text-ink-2 hover:bg-surface/70 hover:text-ink'
            }`}
          >
            <Icon aria-hidden="true" className={size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
            {label}
          </button>
        )
      })}
    </div>
  )
}
