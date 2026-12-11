import { useEffect, useState } from 'react'
import { house, whatsappLink } from '@/data/contact'
import { Reveal } from './Reveal'

const faqs = [
  { q: 'What does Made to Resonate mean?', a: 'A beautiful fragrance does not simply sit on your skin. It can remind you of a person, a season, a place, or even a version of yourself you had almost forgotten.' },
  { q: 'How does the Fragrance Bar work?', a: 'Guests smell, choose, and leave with a bottle made for the occasion, personalised with the celebration name and date. Karturah sets up, hosts the bar, and packs it down.' },
  { q: 'Can I order custom favors for my celebration?', a: 'Yes. Mini vials and monogrammed bottles can be personalised for birthdays and celebrations. Tell us the occasion and the number of guests, and we will work out the rest with you.' },
  { q: 'What sizes do the perfumes come in?', a: '15 ml, 50 ml, and 100 ml. The 15 ml is refillable, so you can live with a scent before committing to a full bottle.' },
  { q: 'What does “coming soon” mean?', a: 'Those pieces are not on sale yet. Message us and we will tell you when they arrive.' },
  { q: 'How do I book or enquire?', a: 'Book an appointment on the site, or message us on WhatsApp or Instagram. Both links are on this page.' },
]

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="border-b border-ink/15">
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full items-center justify-between gap-6 py-6 text-left">
          <span className="display text-[1.35rem] leading-snug">{q}</span>
          <span aria-hidden="true" className="relative h-3.5 w-3.5 shrink-0">
            <span className="absolute left-0 top-1/2 h-px w-full bg-ink" />
            <span className={`absolute left-1/2 top-0 h-full w-px bg-ink transition-transform duration-500 ease-silk ${open ? 'scale-y-0' : ''}`} />
          </span>
        </button>
      </h3>
      <div className="grid transition-[grid-template-rows] duration-700 ease-silk" style={{ gridTemplateRows: open ? '1fr' : '0fr' }}>
        <div className="overflow-hidden"><p className="max-w-2xl pb-7 leading-7 text-mocha">{a}</p></div>
      </div>
    </div>
  )
}

export default function ContactPage() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Contact | Karturah'
    return () => { document.title = previous }
  }, [])

  return (
    <div className="route-in">
      <header className="mx-auto max-w-[1500px] px-6 pb-20 pt-40 md:px-10 md:pt-48">
        <h1 className="display text-[clamp(2.8rem,7vw,6.4rem)]">Contact</h1>
        <p className="lede mt-8 max-w-xl">Ask about a piece, plan your celebration, or just say hello. We reply in the order messages arrive.</p>
      </header>

      <section className="mx-auto grid max-w-[1500px] gap-16 px-6 pb-28 md:grid-cols-12 md:gap-10 md:px-10 md:pb-40">
        <Reveal className="md:col-span-4">
          <dl className="space-y-9 border-t border-ink/15 pt-8">
            <div><dt className="small">WhatsApp</dt><dd className="mt-1.5"><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="link">Send a message</a></dd></div>
            <div><dt className="small">Email</dt><dd className="mt-1.5"><a href={`mailto:${house.email}`} className="link break-all">{house.email}</a></dd></div>
            <div><dt className="small">Instagram</dt><dd className="mt-1.5"><a href={house.instagram} target="_blank" rel="noopener noreferrer" className="link">{house.instagramHandle}</a></dd></div>
            <div><dt className="small">Based in</dt><dd className="mt-1.5">{house.city}</dd></div>
            <div><dt className="small">Appointment hours</dt><dd className="mt-1.5">{house.hours}</dd></div>
          </dl>
        </Reveal>
        <div className="md:col-span-7 md:col-start-6">
          <Reveal><h2 className="display text-[clamp(1.9rem,3vw,2.8rem)]">Questions</h2></Reveal>
          <Reveal delay={0.1} className="mt-8 border-t border-ink/15">
            {faqs.map((item) => <Faq key={item.q} {...item} />)}
          </Reveal>
        </div>
      </section>
    </div>
  )
}
