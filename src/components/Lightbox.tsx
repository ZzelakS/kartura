import { createPortal } from 'react-dom'
import { useEffect, useRef, type ReactNode } from 'react'
import { lockScroll } from '@/lib/scroll'

export function Lightbox({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = ref.current
    if (!node || !open) return
    const previous = document.activeElement as HTMLElement | null
    const release = lockScroll()
    node.showModal()
    return () => { node.close(); release(); previous?.focus({ preventScroll: true }) }
  }, [open])
  return createPortal(
    <dialog
      ref={ref}
      aria-label={title}
      onKeyDown={(event) => { if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose() } }}
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose() }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose() }}
      className="lightbox"
      style={wide ? { width: 'min(64rem, calc(100% - 2rem))' } : undefined}
    >
      <div className="flex items-center justify-between gap-4 px-6 py-5 sm:px-8">
        <h2 className="display text-2xl">{title}</h2>
        <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="link link-quiet text-sm">Close</button>
      </div>
      <div data-lenis-prevent className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-8 sm:px-8">{children}</div>
    </dialog>,
    document.body,
  )
}
