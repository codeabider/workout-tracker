import { Dumbbell } from 'lucide-react'

export function Brand() {
  return (
    <div className="mb-7 flex flex-col items-center gap-3 text-center">
      <span className="brand-gradient flex h-16 w-16 items-center justify-center rounded-[22px] text-on-brand shadow-brand ring-1 ring-white/40 dark:ring-white/10">
        <Dumbbell className="h-8 w-8" strokeWidth={2.2} />
      </span>
      <div>
        <p className="font-stat text-[28px] font-bold leading-tight tracking-[-0.005em] text-ink">
          Workout Tracker
        </p>
        <p className="mt-0.5 text-[13px] font-medium text-ink-3">
          Plan your week. Track your sets.
        </p>
      </div>
    </div>
  )
}
