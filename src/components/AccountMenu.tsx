import { useEffect, useRef, useState, type FormEvent } from 'react'
import { KeyRound, LoaderCircle, LogOut, Trash2 } from 'lucide-react'
import type { SyncStatus } from '../hooks/useCloudSync'
import { getSupabase } from '../lib/supabase'
import { eyebrow, field } from '../lib/ui'
import { ConfirmDialog } from './ConfirmDialog'

interface AccountMenuProps {
  email: string
  status: SyncStatus
  onSignOut: () => void
  onDeleteAllData: () => void
}

const DELETE_CONFIRM_MESSAGE =
  'Delete all workout data? This removes your schedule, plans, and logs from every signed-in device. This cannot be undone.'

export function AccountMenu({ email, status, onSignOut, onDeleteAllData }: AccountMenuProps) {
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState<'menu' | 'password'>('menu')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [savingPassword, setSavingPassword] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [passwordSaved, setPasswordSaved] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  function resetPasswordForm() {
    setPassword('')
    setConfirmPassword('')
    setSavingPassword(false)
    setPasswordError(null)
    setPasswordSaved(false)
  }

  function openMenu() {
    setPanel('menu')
    resetPasswordForm()
    setOpen(true)
  }

  function closeMenu() {
    setOpen(false)
    setPanel('menu')
    resetPasswordForm()
  }

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      // The confirmation is portalled outside this container; leave the menu open.
      if (confirmDelete) return
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
        setPanel('menu')
        resetPasswordForm()
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !confirmDelete) {
        setOpen(false)
        setPanel('menu')
        resetPasswordForm()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, confirmDelete])

  async function handleSavePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (password.length < 8) {
      setPasswordError('Password must be at least 8 characters.')
      return
    }
    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.')
      return
    }
    setPasswordError(null)
    setSavingPassword(true)
    try {
      const client = await getSupabase()
      if (!client) {
        setPasswordError('Password sign-in is not available in local mode.')
        return
      }
      const { error } = await client.auth.updateUser({ password })
      if (error) {
        setPasswordError(error.message)
        return
      }
      setPassword('')
      setConfirmPassword('')
      setPasswordSaved(true)
    } catch {
      setPasswordError('Could not reach the sign-in service. Check your connection and try again.')
    } finally {
      setSavingPassword(false)
    }
  }

  const initial = (email.trim().charAt(0) || '?').toUpperCase()
  const statusLabel =
    status === 'synced'
      ? 'Synced'
      : status === 'syncing'
        ? 'Syncing…'
        : navigator.onLine
          ? 'Sync failed — retrying'
          : 'Offline — saved on this device'
  const statusDot =
    status === 'synced'
      ? 'bg-data-recovery'
      : status === 'syncing'
        ? 'animate-pulse bg-data-strength'
        : 'bg-data-weight'

  function confirmDeleteAllData() {
    setConfirmDelete(false)
    closeMenu()
    onDeleteAllData()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => (open ? closeMenu() : openMenu())}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        title={email}
        className="brand-gradient inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-on-brand shadow-brand ring-1 ring-white/25 transition duration-200 hover:opacity-90 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-canvas dark:ring-white/10"
      >
        {initial}
      </button>
      {open && (
        <div
          role={panel === 'menu' ? 'menu' : 'dialog'}
          aria-label={panel === 'password' ? 'Set password' : undefined}
          className="anim-pop-in absolute right-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-[24px] border border-line/70 bg-surface p-3.5 shadow-pop"
        >
          {panel === 'password' ? (
            <form onSubmit={(event) => void handleSavePassword(event)} noValidate>
              <h2 className="px-1 font-stat text-[18px] font-bold tracking-[0em] text-ink">
                Set password
              </h2>
              <p className="mt-1 px-1 text-xs leading-relaxed text-ink-2">
                Use email and password to sign in on new devices, including home-screen web apps.
              </p>

              {passwordError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-data-weight/25 bg-pastel-weight/40 px-3 py-2 text-xs leading-relaxed text-data-weight"
                >
                  {passwordError}
                </p>
              )}

              {passwordSaved ? (
                <>
                  <p
                    role="status"
                    className="mt-3 rounded-xl border border-data-recovery/25 bg-pastel-recovery/40 px-3 py-2 text-xs leading-relaxed text-data-recovery"
                  >
                    Password saved. Sign in with your email and password on your other devices.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordSaved(false)
                      setPanel('menu')
                    }}
                    className="mt-3 flex w-full items-center justify-center rounded-full bg-surface-2 px-3 py-2 text-xs font-semibold text-ink transition hover:bg-surface-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  >
                    Back to account menu
                  </button>
                </>
              ) : (
                <>
                  <label
                    htmlFor="account-new-password"
                    className="mt-3 block px-1 text-xs font-semibold text-ink"
                  >
                    New password
                  </label>
                  <input
                    id="account-new-password"
                    type="password"
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="At least 8 characters"
                    className={`${field} mt-1 px-3.5 py-2.5 text-xs`}
                  />
                  <label
                    htmlFor="account-confirm-password"
                    className="mt-3 block px-1 text-xs font-semibold text-ink"
                  >
                    Confirm password
                  </label>
                  <input
                    id="account-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className={`${field} mt-1 px-3.5 py-2.5 text-xs`}
                  />
                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetPasswordForm()
                        setPanel('menu')
                      }}
                      className="rounded-full px-3 py-2 text-xs font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="inline-flex items-center justify-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-semibold text-on-accent shadow-[0_8px_18px_-10px_rgba(0,0,0,0.5)] transition hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:opacity-40"
                    >
                      {savingPassword && <LoaderCircle className="h-3.5 w-3.5 animate-spin" />}
                      Save password
                    </button>
                  </div>
                </>
              )}
            </form>
          ) : (
            <>
              <p className={`px-1 ${eyebrow}`}>Signed in as</p>
              <p
                className="mt-1 truncate px-1 text-sm font-semibold text-ink"
                title={email}
              >
                {email}
              </p>
              <p className="mt-1 flex items-center gap-1.5 px-1 text-xs font-medium text-ink-2">
                <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                {statusLabel}
              </p>
              <div className="my-3 h-px bg-line/70" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetPasswordForm()
                  setPanel('password')
                }}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[13px] font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <KeyRound className="h-4 w-4" />
                Set password
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => setConfirmDelete(true)}
                className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[13px] font-semibold text-data-weight transition hover:bg-data-weight/10 focus:outline-none focus-visible:ring-2 focus-visible:ring-data-weight"
              >
                <Trash2 className="h-4 w-4" />
                Delete all data
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  closeMenu()
                  onSignOut()
                }}
                className="mt-0.5 flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2.5 text-[13px] font-semibold text-ink-2 transition hover:bg-surface-2 hover:text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          )}
        </div>
      )}
      {confirmDelete && (
        <ConfirmDialog
          title="Delete all data?"
          message={DELETE_CONFIRM_MESSAGE}
          confirmLabel="Delete all data"
          onCancel={() => setConfirmDelete(false)}
          onConfirm={confirmDeleteAllData}
        />
      )}
    </div>
  )
}
