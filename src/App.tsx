import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ConvexAuthProvider } from '@convex-dev/auth/react'
import { Appointments } from '@/components/Appointments'
import { CartDrawer } from '@/components/CartDrawer'
import { Collection } from '@/components/Collection'
import { Events } from '@/components/Events'
import { Footer } from '@/components/Footer'
import { Hero } from '@/components/Hero'
import { Moments } from '@/components/Moments'
import { Nav } from '@/components/Nav'
import { Newsletter } from '@/components/Newsletter'
import { Notice } from '@/components/Notice'
import { QuickView } from '@/components/QuickView'
import { StoryTeaser } from '@/components/StoryTeaser'
import { WhatsAppButton } from '@/components/WhatsAppButton'
import type { Product } from '@/data/products'
import { convex, isConvexConfigured } from '@/lib/convex'
import { scrollToId, scrollToTop, startSmoothScroll } from '@/lib/scroll'
import { CartProvider, useCart } from '@/store/cart'
import { CatalogueProvider, useCatalogue } from '@/store/catalogue'
import { ServicesProvider } from '@/store/services'

// Everything except the storefront loads on demand.
const StripeReturn = lazy(() => import('./components/StripeReturn'))
const ContactPage = lazy(() => import('./components/ContactPage'))
const StoryPage = lazy(() => import('./components/StoryPage'))
const NewsletterConfirm = lazy(() => import('./components/NewsletterConfirm'))
const AppointmentConfirm = lazy(() => import('./components/AppointmentConfirm'))
const AdminApp = lazy(() => import('@/admin/AdminApp'))

const Pending = ({ label }: { label: string }) => <p className="px-6 py-40 text-center text-mocha">{label}</p>

function Home({ onOpen, onNotice }: { onOpen: (product: Product) => void; onNotice: (message: string) => void }) {
  return (
    <>
      <Hero />
      <Collection onOpen={onOpen} />
      <Events />
      <Appointments onNotice={onNotice} />
      <Moments />
      <StoryTeaser />
    </>
  )
}

function Store({ page }: { page: 'home' | 'story' | 'contact' }) {
  const catalogue = useCatalogue()
  const cart = useCart()
  const [cartOpen, setCartOpen] = useState(false)
  const [viewing, setViewing] = useState<Product | null>(null)
  const [quickOpen, setQuickOpen] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const open = useCallback((product: Product) => { setViewing(product); setQuickOpen(true) }, [])
  const dismiss = useCallback(() => setNotice(null), [])

  const add = useCallback((product: Product, option?: string) => {
    const current = catalogue.find(product.id)
    if (!current || current.inStock === false || current.comingSoon) { setNotice('This piece is sold out or no longer available.'); return }
    cart.add(product.id, option)
    setNotice(`${product.name}${option ? `, ${option},` : ''} is in your bag.`)
  }, [cart, catalogue])

  return (
    <>
      <Nav cartCount={cart.count} onOpenCart={() => setCartOpen(true)} />
      <main id="top">
        {page === 'home' && <Home onOpen={open} onNotice={setNotice} />}
        {page === 'story' && <Suspense fallback={<Pending label="Loading…" />}><StoryPage /></Suspense>}
        {page === 'contact' && <Suspense fallback={<Pending label="Loading…" />}><ContactPage /></Suspense>}
        <Newsletter />
      </main>
      <Footer />

      <QuickView
        product={viewing ? catalogue.find(viewing.id) ?? { ...viewing, inStock: false } : null}
        open={quickOpen}
        onClose={() => setQuickOpen(false)}
        onAdd={add}
      />
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} onNotice={setNotice} />
      <Notice message={notice} onDismiss={dismiss} />
      <WhatsAppButton />
    </>
  )
}

/** Scrolls to the top on a new page, or to the section named in the link. */
function RouteScroll() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (hash) { if (!scrollToId(hash.slice(1))) scrollToTop(true) }
      else scrollToTop(true)
    }, 60)
    return () => window.clearTimeout(timer)
  }, [pathname, hash])
  return null
}

function SmoothScroll() {
  useEffect(() => startSmoothScroll(), [])
  return null
}

function Routed() {
  return (
    <BrowserRouter>
      <SmoothScroll />
      <RouteScroll />
      <ServicesProvider>
        <CatalogueProvider>
          <CartProvider>
            <Routes>
              <Route path="/stripe-return" element={<Suspense fallback={<Pending label="Checking payment…" />}><StripeReturn /></Suspense>} />
              <Route path="/subscribe/confirm" element={<Suspense fallback={<Pending label="Loading…" />}><NewsletterConfirm /></Suspense>} />
              <Route path="/appointment/confirm" element={<Suspense fallback={<Pending label="Loading…" />}><AppointmentConfirm /></Suspense>} />
              <Route path="/admin" element={<Suspense fallback={<Pending label="Loading the dashboard…" />}><AdminApp /></Suspense>} />
              <Route path="/story" element={<Store page="story" />} />
              <Route path="/contact" element={<Store page="contact" />} />
              <Route path="*" element={<Store page="home" />} />
            </Routes>
          </CartProvider>
        </CatalogueProvider>
      </ServicesProvider>
    </BrowserRouter>
  )
}

export function App() {
  // The live catalogue, appointments and the dashboard need a connected Convex deployment.
  if (!isConvexConfigured || !convex) return <Routed />
  return (
    <ConvexAuthProvider client={convex}>
      <Routed />
    </ConvexAuthProvider>
  )
}
