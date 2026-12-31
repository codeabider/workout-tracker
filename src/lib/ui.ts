const focus =
  'focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas'

export const focusRing = focus

export const primaryBtn = `inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold tracking-[-0.01em] text-canvas shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] transition duration-200 hover:opacity-85 active:scale-[0.97] ${focus} disabled:pointer-events-none disabled:opacity-35 disabled:shadow-none`

export const primaryBtnSm = `inline-flex items-center justify-center gap-1.5 rounded-full bg-ink px-4 py-2 text-sm font-semibold tracking-[-0.01em] text-canvas shadow-[0_8px_18px_-10px_rgba(0,0,0,0.5)] transition duration-200 hover:opacity-85 active:scale-[0.97] ${focus} disabled:pointer-events-none disabled:opacity-35 disabled:shadow-none`

export const secondaryBtn = `inline-flex items-center justify-center gap-2 rounded-full bg-surface-2 px-5 py-2.5 text-sm font-semibold text-ink transition duration-200 hover:bg-surface-3 active:scale-[0.97] ${focus} disabled:pointer-events-none disabled:opacity-40`

export const secondaryBtnSm = `inline-flex items-center justify-center gap-1.5 rounded-full bg-surface-2 px-4 py-2 text-sm font-semibold text-ink transition duration-200 hover:bg-surface-3 active:scale-[0.97] ${focus} disabled:pointer-events-none disabled:opacity-40`

/** Floating hairline-bordered pill for toolbars sitting directly on the canvas. */
export const chipBtn = `inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink shadow-card transition duration-200 hover:bg-surface-2 active:scale-[0.97] ${focus} disabled:pointer-events-none disabled:opacity-40`

export const chipBtnSm = `inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[13px] font-semibold text-ink shadow-card transition duration-200 hover:bg-surface-2 active:scale-[0.97] ${focus} disabled:pointer-events-none disabled:opacity-40`

export const iconBtn = `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-2 shadow-card transition duration-200 hover:bg-surface-2 hover:text-ink active:scale-95 ${focus} disabled:pointer-events-none disabled:opacity-40`

export const dangerBtn = `inline-flex items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-semibold text-rose-600 transition duration-200 hover:bg-rose-500/10 active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas dark:text-rose-400`

/** Large grouped card. */
export const card = 'rounded-[28px] border border-line/70 bg-surface shadow-card'

/** Standard form field. */
export const field =
  'w-full rounded-2xl border border-line bg-surface-2 px-4 py-3 text-sm text-ink outline-none transition placeholder:text-ink-4 focus:border-ink/20 focus:bg-surface focus:ring-4 focus:ring-ink/5'

/** Section eyebrow label. */
export const eyebrow = 'text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3'
