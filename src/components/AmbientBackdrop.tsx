/** Soft sunset/sky glows used behind onboarding and auth screens. */
export function AmbientBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-52 left-1/2 h-[560px] w-[920px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,138,0,0.22),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(255,110,40,0.16),transparent)]" />
      <div className="absolute -bottom-56 -right-32 h-[520px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(255,45,85,0.14),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(255,45,85,0.12),transparent)]" />
      <div className="absolute -bottom-64 -left-40 h-[520px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(50,173,230,0.14),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(50,173,230,0.09),transparent)]" />
    </div>
  )
}
