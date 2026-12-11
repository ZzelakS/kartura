import { useEffect, useRef, useState } from 'react'
import { isFilm, moments, type Film, type Photo } from '@/data/media'
import { ImageViewer } from './ImageViewer'
import { Reveal } from './Reveal'

/** Plays only while it is on screen, muted, and never when motion is reduced. */
function FilmTile({ film }: { film: Film }) {
  const video = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const node = video.current
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) node.play().catch(() => {})
      else node.pause()
    }, { threshold: 0.35 })
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return (
    <video ref={video} muted loop playsInline preload="none" poster={film.poster} width={film.width} height={film.height} aria-label={film.alt} className="h-auto w-full">
      <source src={film.film} type="video/mp4" />
    </video>
  )
}

export function Moments() {
  const photos = moments.filter((item): item is Photo => !isFilm(item))
  const [open, setOpen] = useState<number | null>(null)

  return (
    <section id="moments" className="mx-auto max-w-[1500px] px-6 py-28 md:px-10 md:py-40">
      <div className="grid items-end gap-8 md:grid-cols-12">
        <Reveal className="md:col-span-7"><h2 className="display text-[clamp(2.7rem,6vw,5.6rem)]">Moments</h2></Reveal>
        <Reveal delay={0.12} className="md:col-span-4 md:col-start-9"><p className="lede">From the Fragrance Bar and the favors we have made.</p></Reveal>
      </div>

      <ul className="mt-16 columns-2 gap-4 md:columns-3 md:gap-8 [&>li]:mb-4 md:[&>li]:mb-8">
        {moments.map((item, index) => (
          <li key={isFilm(item) ? item.film : item.src} className="break-inside-avoid">
            <Reveal variant="image" delay={(index % 3) * 0.08} className="zoom plate">
              {isFilm(item) ? (
                <FilmTile film={item} />
              ) : (
                <button type="button" className="block w-full" aria-label={`Enlarge: ${item.alt}`} onClick={() => setOpen(photos.indexOf(item))}>
                  <img src={item.src} width={item.width} height={item.height} alt={item.alt} loading="lazy" decoding="async" className="h-auto w-full" />
                </button>
              )}
            </Reveal>
          </li>
        ))}
      </ul>

      <ImageViewer open={open !== null} name="Karturah moments" photos={photos.map((photo) => photo.src)} index={open ?? 0} onIndexChange={setOpen} onClose={() => setOpen(null)} />
    </section>
  )
}
