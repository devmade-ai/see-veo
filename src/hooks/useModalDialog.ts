// Requirement: Dialog behaviour for the section card and the install instructions:
//   Escape closes, Tab stays inside, focus returns to the opener (WCAG 2.4.3).
// Approach: One hook with a stack, so only the top dialog reacts when the install
//   instructions open on top of the Contact card.
// Alternatives considered:
//   - Native <dialog>: Rejected — jsdom does not implement showModal.
//   - A dialog library: Rejected — a dependency for two dialogs.

import { useEffect, useRef, type RefObject } from 'react'

const stack: symbol[] = []
const FOCUSABLE =
  'button:not([disabled]), [href], input:not([tabindex="-1"]), select, textarea, [tabindex]:not([tabindex="-1"])'

export function useModalDialog(ref: RefObject<HTMLElement | null>, onClose: () => void) {
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    const id = Symbol('dialog')
    stack.push(id)
    const opener = document.activeElement
    ref.current?.querySelector<HTMLElement>(FOCUSABLE)?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !ref.current) return
      const items = ref.current.querySelectorAll<HTMLElement>(FOCUSABLE)
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      stack.splice(stack.indexOf(id), 1)
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus()
    }
  }, [ref])
}
