import { useLayoutEffect, useRef } from 'react'

// Close before React removes the native dialog so the opener regains keyboard focus.
export function useModal() {
  const box = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = box.current!
    const opener = document.activeElement
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
      if (opener instanceof HTMLElement && opener.isConnected && !opener.closest('dialog:not([open])')) {
        opener.focus({ preventScroll: true })
      }
    }
  }, [])
  return box
}
