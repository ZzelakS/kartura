import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AdminNavLink } from './AdminLink'
import { lockScroll, scrollToId } from '@/lib/scroll'

const left = [
  { label: 'Collection', to: '/#collection' },
  { label: 'Events', to: '/#events' },
  { label: 'Appointments', to: '/#book' },
]
const right = [
  { label: 'Story', to: '/story' },
  { label: 'Contact', to: '/contact' },
]

interface NavProps { cartCount: number; onOpenCart: () => void }

export function Nav({ cartCount, onOpenCart }: NavProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [menu, setMenu] = useState(false)

  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = window.scrollY
      setScrolled(y > 24)
      if (Math.abs(y - last) > 8) {
        setHidden(y > 480 && y > last)
        last = y
      }
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => { setMenu(false) }, [pathname])

  useEffect(() => {
    if (!menu) return
    const release = lockScroll()
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenu(false) }
    document.addEventListener('keydown', onKey)
    return () => { release(); document.removeEventListener('keydown', onKey) }
  }, [menu])

  const go = useCallback((to: string) => (event: React.MouseEvent) => {
    const hash = to.split('#')[1]
    if (hash && pathname === '/') {
      event.preventDefault()
      setMenu(false)
      scrollToId(hash)
      window.history.replaceState(null, '', `/#${hash}`)
    } else if (!hash && pathname === to) {
      event.preventDefault()
      setMenu(false)
      navigate(to)
    }
  }, [pathname, navigate])

  const linkClass = 'link link-quiet text-[0.9rem]'

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-50 transition-[transform,background-color,box-shadow] duration-700 ease-silk ${hidden && !menu ? '-translate-y-full' : 'translate-y-0'} ${scrolled || menu ? 'bg-paper/90 shadow-[0_1px_0_rgba(33,27,26,0.08)] backdrop-blur-md' : 'bg-transparent'}`}
      >
        <nav aria-label="Main" className="mx-auto grid h-[76px] max-w-[1500px] grid-cols-[1fr_auto_1fr] items-center px-6 md:px-10">
          <ul className="hidden items-center gap-9 md:flex">
            {left.map((item) => (
              <li key={item.label}><Link to={item.to} onClick={go(item.to)} className={linkClass}>{item.label}</Link></li>
            ))}
          </ul>
          <button type="button" onClick={() => setMenu((value) => !value)} aria-expanded={menu} aria-controls="mobile-menu" className="link link-quiet justify-self-start text-[0.9rem] md:hidden">
            {menu ? 'Close' : 'Menu'}
          </button>

          <Link to="/" onClick={go('/')} aria-label="Karturah, home" className="wordmark text-[0.82rem] sm:text-[0.95rem]">KARTURAH</Link>

          <ul className="flex items-center justify-end gap-9">
            {right.map((item) => (
              <li key={item.label} className="hidden md:block"><Link to={item.to} onClick={go(item.to)} className={linkClass}>{item.label}</Link></li>
            ))}
            <li className="hidden empty:hidden md:block"><AdminNavLink /></li>
            <li>
              <button type="button" onClick={onOpenCart} className="link link-quiet text-[0.9rem]" aria-label={`Open bag, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}>
                Bag{cartCount > 0 && <span className="ml-1.5 text-gold">({cartCount})</span>}
              </button>
            </li>
          </ul>
        </nav>
      </header>

      <div
        id="mobile-menu"
        aria-hidden={!menu}
        className={`fixed inset-0 z-40 flex flex-col justify-center bg-paper px-8 transition-[opacity,visibility] duration-700 ease-silk md:hidden ${menu ? 'visible opacity-100' : 'invisible opacity-0'}`}
      >
        <ul className="space-y-1">
          {[...left, ...right].map((item, index) => (
            <li key={item.label} className="overflow-hidden">
              <Link
                to={item.to}
                onClick={go(item.to)}
                tabIndex={menu ? 0 : -1}
                className="display block py-2 text-[2.6rem]"
                style={menu ? { animation: 'rise 1s var(--ease) both', animationDelay: `${0.12 + index * 0.07}s` } : undefined}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
