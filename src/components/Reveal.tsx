import { createElement, type CSSProperties, type ReactNode } from 'react'
import { useReveal } from '@/hooks/useReveal'

interface RevealProps {
  children: ReactNode
  /** Seconds to wait once the element is in view. */
  delay?: number
  /** `image` unveils the picture inside with a slow wipe instead of fading text. */
  variant?: 'text' | 'image'
  as?: 'div' | 'section' | 'li' | 'p' | 'h2' | 'h3' | 'figure' | 'article'
  className?: string
}

/** Shows its children the first time they scroll into view. Once, never again. */
export function Reveal({ children, delay = 0, variant = 'text', as = 'div', className = '' }: RevealProps) {
  const { ref, shown } = useReveal<HTMLElement>(0.12)
  return createElement(
    as,
    { ref, className: `${variant === 'image' ? 'rv-img' : 'rv'} ${shown ? 'in' : ''} ${className}`, style: { '--d': `${delay}s` } as CSSProperties },
    children,
  )
}
