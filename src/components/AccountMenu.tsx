import { useEffect, useRef, useState } from 'react'
import { LogOut, Trash2 } from 'lucide-react'
import type { SyncStatus } from '../hooks/useCloudSync'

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
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function onPointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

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
    setOpen(false)
    onDeleteAllData()
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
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
          role="menu"
          className="absolute right-0 top-full z-40 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/40"
        >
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
            onClick={deleteAllData}
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 dark:text-rose-400 dark:hover:bg-rose-500/10"
          >
            <Trash2 className="h-4 w-4" />
            Delete all data
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
            className="mt-0.5 flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
