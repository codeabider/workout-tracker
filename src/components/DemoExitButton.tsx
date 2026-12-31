import { Sparkles } from 'lucide-react'

/** Shown in the header/onboarding while the app runs in localStorage-only demo mode. */
export function DemoExitButton({ onExit }: { onExit: () => void }) {
  return (
    <button
      type="button"
      onClick={onExit}
      aria-label="Leave demo mode and go to sign in"
      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-data-strength/25 bg-pastel-strength/80 px-3.5 text-[13px] font-semibold text-ink shadow-card transition duration-200 hover:bg-pastel-strength active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas"
    >
      <Sparkles className="h-3.5 w-3.5 text-data-strength" aria-hidden="true" />
      Demo · Sign in
    </button>
  )
}
