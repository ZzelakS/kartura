import { useEffect, useRef, useState, type RefObject } from 'react'
import { useReducedMotion } from '@/hooks/useReducedMotion'

/**
 * The hero's moving lines. Three.js is loaded only when this mounts, after the
 * headline has painted. If WebGL is unavailable, a still set of rings stands in.
 */
export function Resonance({ originRef }: { originRef: RefObject<HTMLElement> }) {
  const host = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const node = host.current
    if (!node) return
    let dispose = () => {}
    let cancelled = false

    import('@/three/resonance')
      .then(({ mountResonance }) => {
        if (cancelled) return
        const handle = mountResonance(node, reduced)
        if (!handle) { setFailed(true); return }
        const place = () => {
          const target = originRef.current?.getBoundingClientRect()
          const box = node.getBoundingClientRect()
          if (target) handle.setOrigin(target.left - box.left + target.width / 2, target.top - box.top + target.height / 2)
        }
        place()
        const observer = new ResizeObserver(place)
        observer.observe(node)
        if (originRef.current) observer.observe(originRef.current)
        setReady(true)
        dispose = () => { observer.disconnect(); handle.dispose() }
      })
      .catch(() => setFailed(true))

    return () => { cancelled = true; dispose() }
  }, [originRef, reduced])

  return (
    <div
      ref={host}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 transition-opacity duration-[2400ms] ease-silk ${ready || failed ? 'opacity-100' : 'opacity-0'}`}
      style={failed ? { backgroundImage: 'repeating-radial-gradient(circle at 72% 50%, rgba(184,150,63,0.30) 0 1px, transparent 1px 58px)', maskImage: 'radial-gradient(circle at 72% 50%, #000 0, transparent 70%)', WebkitMaskImage: 'radial-gradient(circle at 72% 50%, #000 0, transparent 70%)' } : { maskImage: 'linear-gradient(to bottom, #000 62%, transparent 100%)', WebkitMaskImage: 'linear-gradient(to bottom, #000 62%, transparent 100%)' }}
    />
  )
}
