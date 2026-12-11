import { useRef } from 'react'
import { hero } from '@/data/media'
import { scrollToId } from '@/lib/scroll'
import { Resonance } from './Resonance'

const jump = (id: string) => (event: React.MouseEvent) => {
  event.preventDefault()
  scrollToId(id)
}

export function Hero() {
  const frame = useRef<HTMLDivElement>(null)
  const delay = (seconds: number) => ({ ['--d' as string]: `${seconds}s` }) as React.CSSProperties

  return (
    <section className="relative min-h-[100svh] overflow-hidden">
      <Resonance originRef={frame} />

      <div className="relative mx-auto grid min-h-[100svh] max-w-[1500px] grid-cols-12 items-center gap-x-6 px-6 pb-20 pt-28 md:px-10 md:pt-24">
        <div className="col-span-12 md:col-span-7 lg:col-span-6">
          <h1 className="display text-[clamp(3.4rem,7.6vw,8rem)]" aria-label="Made to resonate.">
            <span className="mask-line" aria-hidden="true"><span style={delay(0.2)}>Made to</span></span>
            <span className="mask-line" aria-hidden="true"><span style={delay(0.34)}>resonate.</span></span>
          </h1>
          <p className="lede rise-in mt-9 max-w-[26rem]" style={delay(1)}>
            Fragrance, bags and purses from Baltimore, and a Fragrance Bar for your celebration.
          </p>
          <div className="rise-in mt-11 flex flex-wrap items-center gap-x-9 gap-y-5" style={delay(1.15)}>
            <a href="#collection" onClick={jump('collection')} className="btn btn-solid">Shop the collection</a>
            <a href="#book" onClick={jump('book')} className="link text-[0.95rem]">Book an appointment</a>
          </div>
        </div>

        <div className="col-span-12 mt-16 justify-self-center md:col-span-5 md:mt-0 md:justify-self-end lg:col-start-8">
          <div ref={frame} className="relative w-[min(72vw,24rem)] md:w-[min(34vw,29rem)]">
            <div className="fade-in absolute inset-0 translate-x-4 translate-y-4 border border-brass/60 md:translate-x-5 md:translate-y-5" style={delay(1.3)} aria-hidden="true" />
            <div className="relative aspect-[2/3] overflow-hidden bg-linen" style={{ animation: 'unveil 1.9s var(--ease) 0.35s both' }}>
              <img
                src={hero.src}
                width={hero.width}
                height={hero.height}
                alt={hero.alt}
                fetchPriority="high"
                className="h-full w-full object-cover"
                style={{ animation: 'scale-settle 2.8s var(--ease) 0.35s both' }}
              />
            </div>
          </div>
        </div>
      </div>

      <span className="fade-in absolute bottom-0 left-1/2 hidden h-14 w-px -translate-x-1/2 origin-top bg-ink/30 md:block" style={{ ...delay(1.8), animation: 'fade 1.4s var(--ease) 1.8s both, grow 2.4s var(--ease) 1.8s both' }} aria-hidden="true" />
    </section>
  )
}
