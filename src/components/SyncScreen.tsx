import { AlertCircle, LoaderCircle, LogOut, RefreshCw } from 'lucide-react'
import type { Theme } from '../lib/theme'
import { primaryBtn, secondaryBtn } from '../lib/ui'
import { AmbientBackdrop } from './AmbientBackdrop'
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
    <div className="relative min-h-screen overflow-hidden bg-canvas">
      <AmbientBackdrop />
      <div className="absolute right-4 top-4 z-10 sm:right-6 sm:top-6">
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
      <div className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-12 sm:py-16">
        <Brand />
        <div className="rounded-[32px] border border-line/70 bg-surface p-6 text-center shadow-lift sm:p-8">
          {error ? (
            <>
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] bg-pastel-weight/45 text-data-weight">
                <AlertCircle className="h-7 w-7" />
              </span>
              <h1 className="mt-4 font-stat text-[28px] font-bold tracking-[-0.005em] text-ink">
                Couldn&rsquo;t load your data
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                Check your connection and try again.
                {email ? (
                  <>
                    {' '}
                    Signed in as <span className="font-semibold text-ink">{email}</span>.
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
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-[20px] bg-surface-2 text-accent">
                <LoaderCircle className="h-7 w-7 animate-spin" />
              </span>
              <h1 className="mt-4 font-stat text-[28px] font-bold tracking-[-0.005em] text-ink">
                Syncing your workouts…
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-ink-2">
                Loading your schedule and logs from the cloud.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
