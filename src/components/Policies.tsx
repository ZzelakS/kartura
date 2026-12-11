import { useState } from 'react'
import { policySections } from '@/data/policies'
import { Lightbox } from './Lightbox'

export function PolicyText() {
  return (
    <div className="space-y-7 text-[0.95rem] leading-7 text-mocha">
      {policySections.map((section) => (
        <section key={section.title}>
          <h3 className="display text-xl text-ink">{section.title}</h3>
          <div className="mt-2 space-y-3">{section.body.map((line) => <p key={line}>{line}</p>)}</div>
        </section>
      ))}
    </div>
  )
}

export function Policies({ className = 'link' }: { className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={className}>Policies and guidelines</button>
      <Lightbox open={open} onClose={() => setOpen(false)} title="Policies and guidelines"><PolicyText /></Lightbox>
    </>
  )
}
