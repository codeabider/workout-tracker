import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  ChevronRight,
  Menu,
  Moon,
  Settings2,
  Sun,
  Upload,
  UserRound,
  X,
} from 'lucide-react'
import type { Theme } from '../lib/theme'
import { iconBtn } from '../lib/ui'

interface MobileHeaderMenuProps {
  theme: Theme
  needsProfileSetup: boolean
  onToggleTheme: () => void
  onImport: () => void
  onEditProfile: () => void
  onEditSchedule: () => void
}

const rowClass =
  'group flex w-full items-center gap-3 rounded-[18px] px-3 py-2.5 text-left transition duration-150 hover:bg-surface-2 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset'

const iconTileClass =
  'flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-surface-2 text-ink-2 ring-1 ring-line/60 transition duration-150 group-hover:bg-surface group-hover:text-ink'

export function MobileHeaderMenu({
  theme,
  needsProfileSetup,
  onToggleTheme,
  onImport,
  onEditProfile,
  onEditSchedule,
}: MobileHeaderMenuProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const firstItemRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    firstItemRef.current?.focus()

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      setOpen(false)
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
      triggerRef.current?.focus()
    }
    const desktopQuery = window.matchMedia('(min-width: 768px)')
    function handleBreakpoint(event: MediaQueryListEvent) {
      if (event.matches) setOpen(false)
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    desktopQuery.addEventListener('change', handleBreakpoint)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
      desktopQuery.removeEventListener('change', handleBreakpoint)
    }
  }, [open])

  function runAction(action: () => void) {
    setOpen(false)
    action()
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-label={open ? 'Close menu' : 'Open menu'}
        aria-expanded={open}
        aria-controls="mobile-header-menu"
        className={`${iconBtn} relative md:hidden`}
      >
        {open ? (
          <X className="h-[18px] w-[18px]" strokeWidth={2.2} />
        ) : (
          <Menu className="h-[18px] w-[18px]" strokeWidth={2.2} />
        )}
        {!open && needsProfileSetup && (
          <span
            className="absolute right-0.5 top-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-canvas"
            aria-hidden="true"
          />
        )}
      </button>

      {open &&
        createPortal(
          <>
            <div
              className="anim-fade-in fixed inset-x-0 bottom-0 top-16 z-40 bg-black/35 backdrop-blur-[2px] md:hidden"
              aria-hidden="true"
              onClick={() => setOpen(false)}
            />
            <div
              ref={panelRef}
              id="mobile-header-menu"
              role="dialog"
              aria-label="Quick actions"
              className="anim-pop-in fixed inset-x-3 top-[4.5rem] z-50 max-h-[calc(100dvh-5.5rem)] origin-top overflow-y-auto rounded-[26px] border border-line/70 bg-surface p-2 shadow-pop md:hidden"
            >
              <p className="px-3 pb-1.5 pt-1 text-[10px] font-bold uppercase tracking-[0.14em] text-ink-3">
                Quick actions
              </p>
              <div className="space-y-0.5">
                <button
                  ref={firstItemRef}
                  type="button"
                  onClick={() => runAction(onImport)}
                  className={rowClass}
                >
                  <span className={iconTileClass}>
                    <Upload className="h-[18px] w-[18px]" strokeWidth={2.2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold tracking-[-0.01em] text-ink">
                      Import data
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] font-medium text-ink-3">
                      CSV or pasted Notes text
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-ink-4 transition duration-150 group-hover:translate-x-0.5 group-hover:text-ink-3"
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => runAction(onEditProfile)}
                  className={rowClass}
                >
                  <span className={`${iconTileClass} relative`}>
                    <UserRound className="h-[18px] w-[18px]" strokeWidth={2.2} />
                    {needsProfileSetup && (
                      <span
                        className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-surface"
                        aria-hidden="true"
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold tracking-[-0.01em] text-ink">
                      Profile
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] font-medium text-ink-3">
                      {needsProfileSetup ? 'Add sex, age & height' : 'Sex, age & height'}
                    </span>
                  </span>
                  {needsProfileSetup ? (
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                      Set up
                    </span>
                  ) : (
                    <ChevronRight
                      className="h-4 w-4 shrink-0 text-ink-4 transition duration-150 group-hover:translate-x-0.5 group-hover:text-ink-3"
                      aria-hidden="true"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => runAction(onEditSchedule)}
                  className={rowClass}
                >
                  <span className={iconTileClass}>
                    <Settings2 className="h-[18px] w-[18px]" strokeWidth={2.2} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold tracking-[-0.01em] text-ink">
                      Edit schedule
                    </span>
                    <span className="mt-0.5 block truncate text-[11.5px] font-medium text-ink-3">
                      Weekly days &amp; workout types
                    </span>
                  </span>
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-ink-4 transition duration-150 group-hover:translate-x-0.5 group-hover:text-ink-3"
                    aria-hidden="true"
                  />
                </button>
              </div>

              <div className="mx-3 my-2 h-px bg-line/60" />

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className={rowClass}
              >
                <span className={iconTileClass}>
                  {theme === 'dark' ? (
                    <Moon className="h-[18px] w-[18px]" strokeWidth={2.2} />
                  ) : (
                    <Sun className="h-[18px] w-[18px]" strokeWidth={2.2} />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold tracking-[-0.01em] text-ink">
                    Appearance
                  </span>
                  <span className="mt-0.5 block truncate text-[11.5px] font-medium text-ink-3">
                    {theme === 'dark' ? 'Dark theme' : 'Light theme'}
                  </span>
                </span>
                <span
                  className={`relative h-6 w-11 shrink-0 rounded-full transition duration-200 ${
                    theme === 'dark' ? 'bg-ink' : 'bg-surface-3 ring-1 ring-line/70'
                  }`}
                  aria-hidden="true"
                >
                  <span
                    className={`absolute top-0.5 h-5 w-5 rounded-full shadow-sm transition duration-200 ${
                      theme === 'dark'
                        ? 'left-[1.375rem] bg-canvas'
                        : 'left-0.5 bg-surface ring-1 ring-line/60'
                    }`}
                  />
                </span>
              </button>
            </div>
          </>,
          document.body,
        )}
    </>
  )
}
