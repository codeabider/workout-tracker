import { Dumbbell } from 'lucide-react'

export function Brand() {
  return (
    <div className="mb-6 flex items-center justify-center gap-3">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 dark:bg-indigo-500 dark:shadow-indigo-500/30">
        <Dumbbell className="h-6 w-6" />
      </span>
      <div>
        <p className="text-lg font-bold tracking-tight text-slate-900 dark:text-white">
          Workout Tracker
        </p>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Plan your week. Track your sets.
        </p>
      </div>
    </div>
  )
}
