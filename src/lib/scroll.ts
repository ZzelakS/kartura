import Lenis from 'lenis'

/**
 * Smooth, inertial scrolling for mouse and trackpad users. Touch devices and
 * anyone who prefers reduced motion keep the browser's native scrolling.
 */
let instance: Lenis | null = null
let locks = 0

const NAV_OFFSET = 76

export function startSmoothScroll(): () => void {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (!fine || reduced) return () => {}

  const lenis = new Lenis({
    duration: 1.25,
    easing: (t) => 1 - Math.pow(1 - t, 4),
    smoothWheel: true,
    // Dialogs and drawers scroll on their own.
    prevent: (node) => Boolean(node.closest('[data-lenis-prevent], dialog')),
  })
  instance = lenis
  if (locks > 0) lenis.stop()
  let frame = requestAnimationFrame(function tick(time) {
    lenis.raf(time)
    frame = requestAnimationFrame(tick)
  })
  return () => {
    cancelAnimationFrame(frame)
    lenis.destroy()
    if (instance === lenis) instance = null
  }
}

/** Freezes page scrolling while a drawer or dialog is open. Returns the release function. */
export function lockScroll(): () => void {
  locks += 1
  document.body.classList.add('is-locked')
  instance?.stop()
  let released = false
  return () => {
    if (released) return
    released = true
    locks = Math.max(0, locks - 1)
    if (locks === 0) {
      document.body.classList.remove('is-locked')
      instance?.start()
    }
  }
}

export function scrollToId(id: string) {
  const target = document.getElementById(id)
  if (!target) return false
  if (instance) instance.scrollTo(target, { offset: -NAV_OFFSET + 1, duration: 1.5 })
  else target.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  return true
}

export function scrollToTop(immediate = false) {
  if (instance) instance.scrollTo(0, { immediate, duration: 1.2 })
  else window.scrollTo({ top: 0, behavior: immediate ? 'auto' : 'smooth' })
}
