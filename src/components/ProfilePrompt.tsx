import { useEffect, useState } from 'react'
import { Sparkles, X } from 'lucide-react'
import { profileNeedsSetup } from '../lib/measurements'
import { eyebrow, primaryBtn, secondaryBtn } from '../lib/ui'
import type { BodyProfile, MeasurementUnit } from '../types'
import { ProfileForm } from './ProfileForm'

interface ProfilePromptProps {
  profile?: BodyProfile
  unit: MeasurementUnit
  /** Called only when the user explicitly saves a complete profile. */
  onSave: (profile: BodyProfile) => void
  /** Called when the user skips / closes the prompt (sets promptDismissed). */
  onSkip: () => void
}

/**
 * One-time demographic prompt shown after setup until sex, age and height are
 * provided (or the user skips it). Used for body-fat estimates. Edits stay in a
 * local draft until Save so the prompt does not vanish mid-entry.
 */
export function ProfilePrompt({ profile, unit, onSave, onSkip }: ProfilePromptProps) {
  const [draft, setDraft] = useState<BodyProfile>(() => ({ ...(profile ?? {}) }))
  const complete = !profileNeedsSetup(draft)

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onSkip()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onSkip])

  function handleSave() {
    if (!complete) return
    onSave(draft)
  }

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto">
      <div
        className="anim-fade-in fixed inset-0 bg-black/45 backdrop-blur-md dark:bg-black/70"
        onClick={onSkip}
        aria-hidden="true"
      />
      <div
        className="relative z-10 flex min-h-full items-start justify-center p-4 sm:items-center sm:p-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) onSkip()
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="profile-prompt-title"
          className="anim-sheet-in w-full max-w-lg rounded-[28px] border border-line/70 bg-surface p-5 shadow-pop sm:p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <span className="brand-gradient flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] text-white shadow-[0_10px_20px_-10px_rgba(255,90,31,0.75)]">
                <Sparkles className="h-5 w-5" strokeWidth={2.2} />
              </span>
              <div>
                <p className={eyebrow}>Quick setup · one time</p>
                <h2
                  id="profile-prompt-title"
                  className="mt-1 text-[22px] font-bold leading-tight tracking-[-0.03em] text-ink"
                >
                  Tell us about you
                </h2>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                  Your sex, age and height let us estimate body fat from your weight and
                  measurements. Set once — you can edit this anytime from Profile.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onSkip}
              aria-label="Skip profile setup"
              className="-mr-1 -mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink-2 transition hover:bg-surface-3 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <X className="h-[18px] w-[18px]" />
            </button>
          </div>

          <div className="mt-5">
            <ProfileForm profile={draft} unit={unit} onSave={setDraft} showHeading={false} />
          </div>

          {!complete && (
            <p className="mt-4 text-[11.5px] leading-relaxed text-ink-3">
              Sex, age and height are needed for body-fat estimates. You can skip and add them
              later from Profile.
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={onSkip} className={secondaryBtn}>
              Skip for now
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={!complete}
              className={primaryBtn}
            >
              Save profile
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
