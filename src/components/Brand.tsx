import { Dumbbell } from 'lucide-react'

export function Brand() {
  return (
    <div className="mb-7 flex flex-col items-center gap-3 text-center">
      <span className="brand-gradient flex h-16 w-16 items-center justify-center rounded-[22px] text-white ring-1 ring-white/25 shadow-[0_18px_36px_-12px_rgba(255,90,31,0.65)] dark:ring-white/10">
        <Dumbbell className="h-8 w-8" strokeWidth={2.2} />
      </span>
      <div>
        <p className="text-[22px] font-bold leading-tight tracking-[-0.03em] text-ink">
          Workout Tracker
        </p>
        <p className="mt-0.5 text-[13px] font-medium text-ink-3">
          Plan your week. Track your sets.
        </p>
      </div>
    </div>
  )
}
