import { useId } from 'react'
import { createPortal } from 'react-dom'
import { AlertTriangle } from 'lucide-react'
import { useDialog } from '../hooks/useDialog'
import { focusRing, secondaryBtn } from '../lib/ui'

interface ConfirmDialogProps {
  title: string
  message: string
  confirmLabel: string
  cancelLabel?: string
  tone?: 'danger' | 'default'
  onConfirm: () => void
  onCancel: () => void
}

const confirmBase = `inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold shadow-[0_10px_24px_-12px_rgba(0,0,0,0.5)] transition duration-200 active:scale-[0.97] ${focusRing}`
const confirmDangerBtn = `${confirmBase} bg-danger text-white hover:bg-danger-strong`
const confirmPrimaryBtn = `${confirmBase} bg-ink text-canvas hover:opacity-85`

/** In-app replacement for `window.confirm`: alertdialog with focus trap and safe initial focus. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId()
  const messageId = useId()
  const dialogRef = useDialog<HTMLDivElement>(onCancel)

  return createPortal(
    <div className="fixed inset-0 z-[80] overflow-y-auto">
      <div
        className="anim-fade-in fixed inset-0 bg-black/50 dark:bg-black/75"
        onClick={onCancel}
        aria-hidden="true"
      />
      <div
        className="relative z-10 flex min-h-full items-start justify-center p-4 sm:items-center sm:p-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) onCancel()
        }}
      >
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={messageId}
          className="anim-sheet-in w-full max-w-sm rounded-[26px] border border-line/70 bg-surface p-5 shadow-pop sm:p-6"
        >
          <div className="flex items-start gap-3">
            {tone === 'danger' && (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[14px] bg-data-weight/10 text-data-weight">
                <AlertTriangle className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <h2
                id={titleId}
                className="font-stat text-[21px] font-bold leading-tight tracking-[-0.005em] text-ink"
              >
                {title}
              </h2>
              <p id={messageId} className="mt-1.5 text-[13px] leading-relaxed text-ink-2">
                {message}
              </p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
            <button type="button" onClick={onCancel} data-autofocus className={secondaryBtn}>
              {cancelLabel}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className={tone === 'danger' ? confirmDangerBtn : confirmPrimaryBtn}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
