/** Soft Butter & Plum ambient wash used behind onboarding and auth screens. */
export function AmbientBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-52 left-1/2 h-[560px] w-[920px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,var(--ambient-a),transparent)] blur-2xl" />
      <div className="absolute -bottom-56 -right-32 h-[520px] w-[640px] rounded-full bg-[radial-gradient(closest-side,var(--ambient-b),transparent)] blur-2xl" />
      <div className="absolute -bottom-64 -left-40 h-[520px] w-[640px] rounded-full bg-[radial-gradient(closest-side,var(--ambient-c),transparent)] blur-2xl" />
    </div>
  )
}
