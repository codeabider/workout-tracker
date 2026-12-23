import { useEffect, useRef, useState, type FormEvent } from 'react'
import { KeyRound, LoaderCircle, LogOut, Trash2 } from 'lucide-react'
import type { SyncStatus } from '../hooks/useCloudSync'
import { supabase } from '../lib/supabase'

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
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
        setPanel('menu')
        resetPasswordForm()
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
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
  }, [open])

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
    if (!supabase) {
      setPasswordError('Password sign-in is not available in local mode.')
      return
    }
    setPasswordError(null)
    setSavingPassword(true)
    try {
      const { error } = await supabase.auth.updateUser({ password })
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
      ? 'bg-emerald-500'
      : status === 'syncing'
        ? 'animate-pulse bg-amber-400'
        : 'bg-rose-500'

  function deleteAllData() {
    if (!window.confirm(DELETE_CONFIRM_MESSAGE)) return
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
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white dark:focus-visible:ring-offset-slate-900"
      >
        {initial}
      </button>
      {open && (
        <div
          role={panel === 'menu' ? 'menu' : 'dialog'}
          aria-label={panel === 'password' ? 'Set password' : undefined}
          className="absolute right-0 top-full z-40 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
        >
          {panel === 'password' ? (
            <form onSubmit={(event) => void handleSavePassword(event)} noValidate>
              <p className="px-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Account
              </p>
              <h2 className="mt-0.5 px-1 text-sm font-bold text-slate-900 dark:text-white">
                Set password
              </h2>
              <p className="mt-1 px-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Use email and password to sign in on new devices, including home-screen web apps.
              </p>

              {passwordError && (
                <p
                  role="alert"
                  className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300"
                >
                  {passwordError}
                </p>
              )}

              {passwordSaved ? (
                <>
                  <p
                    role="status"
                    className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700 dark:border-emerald-400/25 dark:bg-emerald-400/10 dark:text-emerald-300"
                  >
                    Password saved. Sign in with your email and password on your other devices.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPasswordSaved(false)
                      setPanel('menu')
                    }}
                    className="mt-3 flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    Back to account menu
                  </button>
                </>
              ) : (
                <>
                  <label
                    htmlFor="account-new-password"
                    className="mt-3 block px-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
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
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
                  />
                  <label
                    htmlFor="account-confirm-password"
                    className="mt-3 block px-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Confirm password
                  </label>
                  <input
                    id="account-confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-950/60 dark:text-white dark:placeholder:text-slate-500"
                  />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetPasswordForm()
                        setPanel('menu')
                      }}
                      className="rounded-xl px-2.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingPassword}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/25 transition hover:bg-indigo-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:focus-visible:ring-offset-slate-900"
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
              <p className="px-1 text-[11px] font-bold uppercase tracking-widest text-slate-400">
                Signed in as
              </p>
              <p
                className="mt-1 truncate px-1 text-sm font-semibold text-slate-900 dark:text-white"
                title={email}
              >
                {email}
              </p>
              <p className="mt-1 flex items-center gap-1.5 px-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className={`h-1.5 w-1.5 rounded-full ${statusDot}`} />
                {statusLabel}
              </p>
              <div className="my-3 h-px bg-slate-100 dark:bg-slate-800" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  resetPasswordForm()
                  setPanel('password')
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <KeyRound className="h-4 w-4" />
                Set password
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={deleteAllData}
                className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:text-rose-400 dark:hover:bg-rose-500/10"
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
                className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
