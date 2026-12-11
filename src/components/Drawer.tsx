import { useEffect, useRef, useState, type ReactNode } from 'react'
import { lockScroll } from '@/lib/scroll'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  /** Wider panel for product detail. */
  wide?: boolean
}

/**
 * A panel that slides in from the right. It stays mounted so the exit can play,
 * and is removed from the tab order the moment it has finished leaving.
 */
export function Drawer({ open, onClose, title, children, footer, wide = false }: DrawerProps) {
  const panel = useRef<HTMLElement | null>(null)
  const closeButton = useRef<HTMLButtonElement | null>(null)
  const [rendered, setRendered] = useState(open)

  useEffect(() => {
    if (open) {
      setRendered(true)
      return
    }
    const timer = window.setTimeout(() => setRendered(false), 700)
    return () => window.clearTimeout(timer)
  }, [open])

  useEffect(() => {
    if (!open) return
    const previous = document.activeElement as HTMLElement | null
    const release = lockScroll()
    const onKey = (event: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return
      if (event.key === 'Escape') onClose()
      if (event.key !== 'Tab') return
      const items = panel.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]')
      if (!items?.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    document.addEventListener('keydown', onKey)
    closeButton.current?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener('keydown', onKey)
      release()
      previous?.focus({ preventScroll: true })
    }
  }, [open, onClose])

  if (!rendered && !open) return null

  return (
    <div className="fixed inset-0 z-[60]" aria-hidden={!open}>
      <div
        onClick={onClose}
        className="absolute inset-0 bg-noir/40 backdrop-blur-[3px] transition-opacity duration-700 ease-silk"
        style={{ opacity: open ? 1 : 0 }}
      />
      <aside
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`absolute right-0 top-0 flex h-full w-full flex-col bg-paper shadow-[-30px_0_80px_-40px_rgba(23,18,15,0.5)] transition-transform duration-700 ease-silk ${wide ? 'max-w-[34rem]' : 'max-w-[28rem]'}`}
        style={{ transform: open ? 'none' : 'translateX(100%)' }}
      >
        <header className="flex items-center justify-between px-6 py-5 sm:px-8">
          <h2 className="display text-2xl">{title}</h2>
          <button ref={closeButton} type="button" onClick={onClose} className="link link-quiet text-sm" aria-label={`Close ${title.toLowerCase()}`}>
            Close
          </button>
        </header>
        <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
        {footer ? <footer className="border-t border-ink/10 p-6 sm:px-8">{footer}</footer> : null}
      </aside>
    </div>
  )
}
