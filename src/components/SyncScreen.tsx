import { AlertCircle, LoaderCircle, LogOut, RefreshCw } from 'lucide-react'
import type { Theme } from '../lib/theme'
import { primaryBtn, secondaryBtn } from '../lib/ui'
import { Brand } from './Brand'
import { ThemeToggle } from './ThemeToggle'

interface SyncScreenProps {
  theme: Theme
  onToggleTheme: () => void
  error: boolean
  email?: string
  onRetry: () => void
  onSignOut: () => void
}

export function SyncScreen({
  theme,
  onToggleTheme,
  error,
  email,
  onRetry,
  onSignOut,
}: SyncScreenProps) {
  return (
    <div className="relative min-h-screen bg-gradient-to-b from-indigo-50 via-slate-50 to-slate-100 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div className="mx-auto max-w-md px-4 py-8 sm:py-14">
        <Brand />
        <div className="rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-xl shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40 sm:p-8">
          {error ? (
            <>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                <AlertCircle className="h-6 w-6" />
              </span>
              <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Couldn't load your data
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Check your connection and try again.
                {email ? (
                  <>
                    {' '}
                    Signed in as{' '}
                    <span className="font-semibold text-slate-700 dark:text-slate-200">
                      {email}
                    </span>
                    .
                  </>
                ) : null}
              </p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                <button type="button" onClick={onRetry} className={primaryBtn}>
                  <RefreshCw className="h-4 w-4" />
                  Try again
                </button>
                <button type="button" onClick={onSignOut} className={secondaryBtn}>
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            </>
          ) : (
            <>
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                <LoaderCircle className="h-6 w-6 animate-spin" />
              </span>
              <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Syncing your workouts…
              </h1>
              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                Loading your schedule and logs from the cloud.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
