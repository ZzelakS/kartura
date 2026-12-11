import { useState } from 'react'
import { PRODUCT_SHIPPING_FEE } from '../../shared/pricing'
import { usd } from '@/data/products'
import { imageUrl } from '@/lib/imagekit'
import { useCart } from '@/store/cart'
import { scrollToId } from '@/lib/scroll'
import { Drawer } from './Drawer'
import { PaymentModal } from './PaymentModal'

interface CartDrawerProps { open: boolean; onClose: () => void; onNotice: (message: string) => void }

export function CartDrawer({ open, onClose, onNotice }: CartDrawerProps) {
  const { lines, subtotal, setQuantity, remove, clear } = useCart()
  const [paymentOpen, setPaymentOpen] = useState(false)
  const blocked = lines.some((line) => line.product.inStock === false)

  const checkout = () => {
    if (!lines.length) { onNotice('Your bag is empty.'); return }
    if (blocked) { onNotice('Remove sold-out pieces from your bag before checking out.'); return }
    setPaymentOpen(true)
  }

  return (
    <>
      <Drawer
        open={open && !paymentOpen}
        onClose={onClose}
        title="Your bag"
        footer={
          lines.length ? (
            <div className="space-y-5">
              <dl className="space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-mocha">Subtotal</dt><dd className="tabular-nums">{usd.format(subtotal)}</dd></div>
                <div className="flex justify-between"><dt className="text-mocha">Delivery</dt><dd className="tabular-nums">{usd.format(PRODUCT_SHIPPING_FEE)} · or free pickup</dd></div>
              </dl>
              {blocked && <p role="alert" className="text-sm text-red">Remove sold-out pieces to continue.</p>}
              <button type="button" disabled={blocked} onClick={checkout} className="btn btn-solid w-full">Checkout</button>
            </div>
          ) : null
        }
      >
        {lines.length === 0 ? (
          <div className="px-6 py-14 sm:px-8">
            <p className="display text-[2rem] leading-snug">Your bag is empty.</p>
            <p className="mt-3 text-mocha">When something catches your eye, it will wait for you here.</p>
            <button type="button" className="link mt-8" onClick={() => { onClose(); window.setTimeout(() => scrollToId('collection'), 350) }}>See the collection</button>
          </div>
        ) : (
          <ul className="px-6 sm:px-8">
            {lines.map((line) => {
              const first = line.product.image
              return (
                <li key={line.key} className="flex gap-5 border-t border-ink/10 py-6 first:border-t-0">
                  <div className="plate aspect-[4/5] w-24 shrink-0 overflow-hidden">
                    {first ? <img src={imageUrl(first, 240)} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="display flex h-full items-center justify-center text-4xl text-brass/70" aria-hidden="true">K</span>}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="display text-xl leading-tight">{line.product.name}</h3>
                      <span className="text-sm tabular-nums">{usd.format(line.lineTotal)}</span>
                    </div>
                    <p className="small mt-1">
                      {line.product.inStock === false && <strong className="mr-2 font-medium text-red">Sold out</strong>}
                      {line.option ?? line.product.tag}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-4">
                      <div className="flex items-center border border-ink/20 text-sm">
                        <button type="button" onClick={() => setQuantity(line.key, line.quantity - 1)} className="h-9 w-9 text-mocha transition-colors hover:text-ink" aria-label={`Remove one ${line.product.name}`}>−</button>
                        <span className="w-7 text-center tabular-nums">{line.quantity}</span>
                        <button type="button" onClick={() => setQuantity(line.key, line.quantity + 1)} className="h-9 w-9 text-mocha transition-colors hover:text-ink" aria-label={`Add one ${line.product.name}`}>+</button>
                      </div>
                      <button type="button" onClick={() => remove(line.key)} className="link link-quiet text-sm text-mocha">Remove</button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </Drawer>

      <PaymentModal
        open={paymentOpen}
        lines={lines}
        subtotal={subtotal}
        onClose={() => setPaymentOpen(false)}
        onSuccess={(message) => { clear(); setPaymentOpen(false); onClose(); onNotice(message) }}
      />
    </>
  )
}
