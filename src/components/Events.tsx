import { favors, fragranceBar } from '@/data/media'
import { whatsappLink } from '@/data/contact'
import { scrollToId } from '@/lib/scroll'
import { Reveal } from './Reveal'

export function Events() {
  return (
    <section id="events" className="mx-auto max-w-[1500px] px-6 py-28 md:px-10 md:py-40">
      <Reveal>
        <h2 className="display max-w-3xl text-[clamp(2.7rem,6vw,5.6rem)]">For your celebration</h2>
      </Reveal>

      <div className="mt-20 grid gap-y-24 md:grid-cols-12 md:gap-x-10 md:gap-y-0">
        <article className="md:col-span-6 lg:col-span-5">
          <Reveal variant="image" className="zoom plate aspect-[3/4]">
            <img src={fragranceBar.src} width={fragranceBar.width} height={fragranceBar.height} alt={fragranceBar.alt} loading="lazy" className="h-full w-full object-cover" />
          </Reveal>
          <Reveal delay={0.1} className="mt-9 max-w-md">
            <h3 className="display text-[2.1rem]">The Fragrance Bar</h3>
            <p className="mt-4 leading-7 text-mocha">
              Guests smell, choose and leave with a bottle made for the occasion, personalised with the celebration name and date. We set up, host the bar and pack it down.
            </p>
            <a href="#book" onClick={(event) => { event.preventDefault(); scrollToId('book') }} className="link mt-7 inline-block">Book the Fragrance Bar</a>
          </Reveal>
        </article>

        <article className="md:col-span-6 md:mt-40 lg:col-span-5 lg:col-start-8">
          <Reveal variant="image" className="zoom plate aspect-[3/4]">
            <img src={favors.src} width={favors.width} height={favors.height} alt={favors.alt} loading="lazy" className="h-full w-full object-cover" />
          </Reveal>
          <Reveal delay={0.1} className="mt-9 max-w-md">
            <h3 className="display text-[2.1rem]">Custom favors</h3>
            <p className="mt-4 leading-7 text-mocha">
              Mini vials and monogrammed bottles, personalised for birthdays and celebrations. Tell us the occasion and the number of guests, and we will work out the rest with you.
            </p>
            <a href={whatsappLink('custom favors')} target="_blank" rel="noopener noreferrer" className="link mt-7 inline-block">Enquire about favors</a>
          </Reveal>
        </article>
      </div>
    </section>
  )
}
