/** Soft pastel dawn glow used behind onboarding and auth screens. */
export function AmbientBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-52 left-1/2 h-[560px] w-[920px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,190,150,0.42),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(255,170,190,0.22),transparent)]" />
      <div className="absolute -bottom-56 -right-32 h-[520px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(255,170,200,0.34),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(255,170,200,0.16),transparent)]" />
      <div className="absolute -bottom-64 -left-40 h-[520px] w-[640px] rounded-full bg-[radial-gradient(closest-side,rgba(200,175,255,0.34),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(190,170,255,0.2),transparent)]" />
    </div>
  )
}
