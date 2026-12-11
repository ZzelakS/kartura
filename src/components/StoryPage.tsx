import { useEffect } from 'react'
import story from '@/data/story.json'
import { portrait } from '@/data/media'
import { Reveal } from './Reveal'

interface Section { title: string | null; paragraphs: string[] }

export default function StoryPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'The journey to Karturah'
    return () => { document.title = previous }
  }, [])

  const sections = story.sections as Section[]
  // The final section ends with the brand sign-off, kept as the owner wrote it.
  const signoff = 'KARTURAH\nMade to Resonate.'

  return (
    <article className="route-in">
      <header className="mx-auto max-w-[1500px] px-6 pb-20 pt-40 md:px-10 md:pb-28 md:pt-48">
        <h1 className="display max-w-5xl text-[clamp(2.8rem,7vw,6.4rem)]">{story.title}</h1>
        <p className="lede mt-8 max-w-xl">{story.subtitle}</p>
      </header>

      <div className="mx-auto max-w-[1500px] px-6 pb-28 md:px-10 md:pb-40">
        {sections.map((section, index) => (
          <div key={section.title ?? 'opening'} className="grid gap-8 border-t border-ink/12 py-14 md:grid-cols-12 md:gap-10 md:py-20">
            <div className="md:col-span-4">
              {section.title && <Reveal><h2 className="display text-[clamp(1.7rem,2.6vw,2.4rem)] md:sticky md:top-28">{section.title}</h2></Reveal>}
              {index === 0 && (
                <Reveal variant="image" className="plate mt-2 hidden aspect-[3/4] max-w-[22rem] md:block">
                  <img src={portrait.src} width={portrait.width} height={portrait.height} alt={portrait.alt} className="h-full w-full object-cover" />
                </Reveal>
              )}
            </div>
            <div className="space-y-6 text-[1.075rem] leading-[1.85] text-ink/85 md:col-span-7 md:col-start-6">
              {section.paragraphs.map((paragraph) =>
                paragraph === signoff ? (
                  <p key="signoff" className="pt-8">
                    <span className="wordmark block text-[0.95rem] text-ink">KARTURAH</span>
                    <span className="display mt-3 block text-2xl">Made to resonate.</span>
                  </p>
                ) : (
                  <p key={paragraph}>{paragraph}</p>
                ),
              )}
            </div>
          </div>
        ))}
      </div>
    </article>
  )
}
