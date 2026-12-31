import { useEffect, useRef, type RefObject } from 'react'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

// Module-level stack so only the topmost dialog handles Escape and Tab.
const dialogStack: symbol[] = []

interface UseDialogOptions {
  /** Whether the dialog is currently mounted/open. Defaults to true. */
  active?: boolean
  /** Lock body scroll while open. Defaults to true. */
  lockScroll?: boolean
}

/**
 * Shared modal dialog behavior: initial focus, Tab trap, Escape close and
 * focus restore, with stacking support for confirmation dialogs.
 *
 * Attach the returned ref to the element with `role="dialog"` (or
 * `alertdialog`). The first focusable element receives focus unless an element
 * inside the dialog carries `data-autofocus`.
 */
export function useDialog<T extends HTMLElement>(
  onClose: () => void,
  { active = true, lockScroll = true }: UseDialogOptions = {},
): RefObject<T | null> {
  const ref = useRef<T>(null)
  const onCloseRef = useRef(onClose)
  const idRef = useRef<symbol>(Symbol('dialog'))

  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!active) return
    const container = ref.current
    if (!container) return
    const dialog = container

    const id = idRef.current
    dialogStack.push(id)
    const previousFocus = document.activeElement as HTMLElement | null

    const focusable = () =>
      Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((element) => {
        if (element.getAttribute('aria-hidden') === 'true') return false
        const rect = element.getBoundingClientRect()
        return rect.width > 0 || rect.height > 0 || element === document.activeElement
      })

    const initial =
      container.querySelector<HTMLElement>('[data-autofocus]') ?? focusable()[0] ?? container
    if (initial === container && !container.hasAttribute('tabindex')) container.tabIndex = -1
    initial.focus({ preventScroll: true })

    const previousOverflow = lockScroll ? document.body.style.overflow : null
    if (lockScroll) document.body.style.overflow = 'hidden'

    function handleKeyDown(event: KeyboardEvent) {
      if (dialogStack[dialogStack.length - 1] !== id) return
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const items = focusable()
      if (items.length === 0) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      const activeElement = document.activeElement
      const inside = activeElement instanceof Node && dialog.contains(activeElement)
      if (event.shiftKey) {
        if (!inside || activeElement === first) {
          event.preventDefault()
          last.focus()
        }
      } else if (!inside || activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      const index = dialogStack.indexOf(id)
      if (index >= 0) dialogStack.splice(index, 1)
      if (lockScroll) document.body.style.overflow = previousOverflow ?? ''
      if (
        previousFocus &&
        document.contains(previousFocus) &&
        typeof previousFocus.focus === 'function'
      ) {
        previousFocus.focus({ preventScroll: true })
      }
    }
  }, [active, lockScroll])

  return ref
}
