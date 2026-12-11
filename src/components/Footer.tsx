import { Link } from 'react-router-dom'
import { credit, house, whatsappLink } from '@/data/contact'
import { scrollToId } from '@/lib/scroll'
import { StudioFooterLink } from './AdminLink'

const nav = 'text-paper/70 transition-colors duration-500 hover:text-paper'

export function Footer() {
  const jump = (id: string) => (event: React.MouseEvent) => { if (window.location.pathname === '/') { event.preventDefault(); scrollToId(id) } }
  return (
    <footer className="bg-noir text-paper">
      <div className="mx-auto max-w-[1500px] px-6 py-20 md:px-10 md:py-28">
        <div className="grid gap-16 md:grid-cols-12 md:gap-10">
          <div className="md:col-span-5">
            <img src="/brand/karturah-gold.png" alt="Karturah, made to resonate" width={889} height={900} className="w-44" loading="lazy" />
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-10 text-[0.95rem] md:col-span-7 md:grid-cols-3">
            <ul className="space-y-3">
              <li><Link to="/#collection" onClick={jump('collection')} className={nav}>Collection</Link></li>
              <li><Link to="/#events" onClick={jump('events')} className={nav}>Events</Link></li>
              <li><Link to="/#book" onClick={jump('book')} className={nav}>Appointments</Link></li>
              <li><Link to="/story" className={nav}>Story</Link></li>
              <li><Link to="/contact" className={nav}>Contact</Link></li>
            </ul>
            <ul className="space-y-3">
              <li><a href={house.instagram} target="_blank" rel="noopener noreferrer" className={nav}>Instagram</a></li>
              <li><a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={nav}>WhatsApp</a></li>
              <li><a href={`mailto:${house.email}`} className={nav}>Email</a></li>
            </ul>
            <div className="col-span-2 space-y-2 text-sm text-paper/60 md:col-span-1">
              <p>{house.city}</p>
              <p>{house.hours}</p>
            </div>
          </nav>
        </div>
        <div className="mt-20 flex flex-col gap-3 border-t border-paper/15 pt-7 text-xs text-paper/50 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Karturah. Made to resonate.</p>
          <p className="flex items-center gap-6">
            <a href={credit.href} target="_blank" rel="noopener noreferrer" className="transition-colors duration-500 hover:text-paper">{credit.label}</a>
            <StudioFooterLink />
          </p>
        </div>
      </div>
    </footer>
  )
}
