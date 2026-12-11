import { createPortal } from 'react-dom'
import { useEffect, useRef } from 'react'
import { lockScroll } from '@/lib/scroll'

interface ImageViewerProps {
  open: boolean
  photos: string[]
  name: string
  index: number
  onIndexChange: (index: number) => void
  onClose: () => void
}

export function ImageViewer({ open, photos, name, index, onIndexChange, onClose }: ImageViewerProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const gesture = useRef<{ x: number; y: number; id: number } | null>(null)
  const current = Math.max(0, Math.min(index, photos.length - 1))
  const navigate = (step: number) => { if (photos.length > 1) onIndexChange((current + step + photos.length) % photos.length) }

  useEffect(() => {
    const node = dialog.current
    if (!open || !node || !photos.length) return
    const previous = document.activeElement as HTMLElement | null
    const release = lockScroll()
    node.showModal()
    return () => {
      node.close()
      release()
      if (previous?.isConnected) previous.focus({ preventScroll: true })
      gesture.current = null
    }
  }, [open, photos.length])

  const control = 'absolute z-10 flex h-12 w-12 items-center justify-center rounded-full border border-ink/20 bg-paper/80 text-xl backdrop-blur transition-colors duration-500 hover:bg-ink hover:text-paper'

  return createPortal(
    <dialog
      ref={dialog}
      aria-label={`${name} image viewer`}
      className="viewer"
      onCancel={(event) => { event.preventDefault(); event.stopPropagation(); onClose() }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); onClose() }
        if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); event.stopPropagation(); navigate(event.key === 'ArrowRight' ? 1 : -1) }
      }}
    >
      <div
        className="flex h-full w-full items-center justify-center p-4 sm:p-14"
        onPointerDown={(event) => {
          if (event.pointerType !== 'touch' || !event.isPrimary) { gesture.current = null; return }
          gesture.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerUp={(event) => {
          const start = gesture.current
          gesture.current = null
          if (!start || start.id !== event.pointerId) return
          const dx = event.clientX - start.x, dy = event.clientY - start.y
          if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) navigate(dx < 0 ? 1 : -1)
        }}
        onPointerCancel={() => { gesture.current = null }}
      >
        {photos[current] && <img key={photos[current]} src={photos[current]} alt={`${name}, photo ${current + 1} of ${photos.length}`} className="fade-in max-h-full max-w-full object-contain" draggable={false} />}
      </div>
      <button type="button" autoFocus aria-label="Close image viewer" onClick={onClose} className={`${control} right-4 top-4 sm:right-8 sm:top-8`}>×</button>
      {photos.length > 1 && (
        <>
          <button type="button" aria-label="Previous image" onClick={() => navigate(-1)} className={`${control} left-3 top-1/2 -translate-y-1/2 sm:left-8`}>‹</button>
          <button type="button" aria-label="Next image" onClick={() => navigate(1)} className={`${control} right-3 top-1/2 -translate-y-1/2 sm:right-8`}>›</button>
          <p className="absolute bottom-6 left-0 right-0 text-center text-xs text-mocha" aria-live="polite">{current + 1} / {photos.length}</p>
        </>
      )}
    </dialog>,
    document.body,
  )
}
