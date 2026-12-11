import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { ResolvedLine } from '../store/cart'
import type { BookingDetails } from '../../shared/checkout'
import { useServices } from '../store/services'
import { serviceDeposit, variationDuration } from '../../shared/services'
import { PRODUCT_SHIPPING_FEE } from '../../shared/pricing'
import { AFFIRM_MIN_CENTS, AFFIRM_MAX_CENTS } from '../../shared/stripe'
import { usd } from '../data/products'
import { affirmEnabled, startStripeCheckout, readPendingStripe, pendingStripeUrl } from '../lib/stripe'
import { CustomerFields, readCustomer } from './CustomerFields'
import { Lightbox } from './Lightbox'

interface PaymentModalProps {
  open: boolean
  lines?: ResolvedLine[]
  subtotal: number
  booking?: BookingDetails
  onClose: () => void
  onSuccess: (message: string) => void
}

const hours = (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60} hour${minutes === 60 ? '' : 's'}` : `${minutes} minutes`)

export function PaymentModal({ open, lines = [], subtotal, booking, onClose }: PaymentModalProps) {
  const { services, extras } = useServices()
  const service = services.find((item) => item.id === booking?.serviceId)
  const variation = service?.variations.find((item) => item.name === booking?.variation)
  const [fulfillment, setFulfillment] = useState<'shipping' | 'pickup'>('shipping')
  const [method, setMethod] = useState<'card' | 'affirm'>('card')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [uncertain, setUncertain] = useState(false)
  const submitting = useRef(false)
  const requestId = useRef('')
  const pending = readPendingStripe()

  const amount = booking ? serviceDeposit(service) : subtotal + (fulfillment === 'shipping' ? PRODUCT_SHIPPING_FEE : 0)
  const serviceTotal = booking ? (variation?.price || 0) + extras.filter((extra) => booking.extras.includes(extra.name)).reduce((sum, extra) => sum + extra.price, 0) : 0

  useEffect(() => {
    if (!open) return
    let previous = ''
    try { previous = sessionStorage.getItem('karturah.pendingPayment') || '' } catch { /* a new checkout will ask for storage */ }
    const stripe = readPendingStripe()
    previous = previous || stripe?.requestId || ''
    requestId.current = previous || crypto.randomUUID()
    setMethod('card'); setFulfillment('shipping'); setBusy(false); submitting.current = false; setUncertain(Boolean(previous))
    setError(previous ? `An earlier checkout needs review. Check its status before paying again. Reference: ${previous}` : '')
  }, [open])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting.current || uncertain) return
    let customer
    try { customer = readCustomer(new FormData(event.currentTarget), !booking && fulfillment === 'shipping') }
    catch (problem) { setError(problem instanceof Error ? problem.message : 'Check your contact and address details.'); return }
    submitting.current = true; setBusy(true); setError('')
    try {
      const result = await startStripeCheckout(lines, customer, requestId.current, booking ? 'card' : method, booking, fulfillment)
      if (result.ok) return
      setError(result.message); setUncertain(!result.retryable)
      if (result.retryable) requestId.current = crypto.randomUUID()
    } catch (problem) { setError(problem instanceof Error ? problem.message : 'Checkout could not be opened.') }
    setBusy(false); submitting.current = false
  }

  const legend = 'display mb-4 text-[1.6rem]'

  return (
    <Lightbox open={open} onClose={() => { if (!busy) onClose() }} title={booking ? 'Pay your deposit' : 'Checkout'}>
      <form onSubmit={submit} className="space-y-9">
        <div className="bg-linen p-6 text-sm">
          {booking ? (
            <>
              <p className="display text-xl">{service?.name} · {booking.variation}</p>
              <p className="mt-1 text-mocha">{hours(variationDuration(variation, service))} · {booking.date} at {booking.time}, Baltimore time</p>
              <dl className="mt-5 space-y-2.5">
                <div className="flex justify-between"><dt className="text-mocha">Total</dt><dd className="tabular-nums">{usd.format(serviceTotal)}</dd></div>
                <div className="flex justify-between"><dt>Deposit due now</dt><dd className="tabular-nums">{usd.format(amount)}</dd></div>
                <div className="flex justify-between"><dt className="text-mocha">Balance at your appointment</dt><dd className="tabular-nums">{usd.format(serviceTotal - amount)}</dd></div>
              </dl>
              <p className="mt-4 text-xs leading-6 text-mocha">Your time is reserved once the deposit is paid. The deposit is deducted from your total, not added to it.</p>
            </>
          ) : (
            <dl className="space-y-2.5">
              <div className="flex justify-between"><dt className="text-mocha">Subtotal</dt><dd className="tabular-nums">{usd.format(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-mocha">{fulfillment === 'pickup' ? 'Pickup' : 'Delivery'}</dt><dd className="tabular-nums">{fulfillment === 'pickup' ? 'Free' : usd.format(PRODUCT_SHIPPING_FEE)}</dd></div>
              <div className="flex justify-between border-t border-ink/15 pt-3 text-base"><dt>Total</dt><dd className="tabular-nums">{usd.format(amount)}</dd></div>
            </dl>
          )}
        </div>

        {!booking && (
          <fieldset disabled={busy || uncertain}>
            <legend className={legend}>Receive your order</legend>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="pill" aria-pressed={fulfillment === 'shipping'} onClick={() => setFulfillment('shipping')}>Delivery · {usd.format(PRODUCT_SHIPPING_FEE)}</button>
              <button type="button" className="pill" aria-pressed={fulfillment === 'pickup'} onClick={() => { setFulfillment('pickup'); setMethod('card') }}>Pickup in Baltimore · Free</button>
            </div>
            {fulfillment === 'pickup' && <p className="small mt-3">We will message you with pickup details when your order is ready.</p>}
          </fieldset>
        )}

        <CustomerFields disabled={busy || uncertain} collectShipping={!booking && fulfillment === 'shipping'} />

        {!booking && affirmEnabled && (
          <fieldset disabled={busy || uncertain}>
            <legend className={legend}>Payment method</legend>
            <div className="flex flex-wrap gap-3">
              <button type="button" className="pill" aria-pressed={method === 'card'} onClick={() => { setMethod('card'); setError('') }}>Card</button>
              <button type="button" className="pill" aria-pressed={method === 'affirm'} disabled={fulfillment === 'pickup' || amount * 100 < AFFIRM_MIN_CENTS || amount * 100 > AFFIRM_MAX_CENTS} onClick={() => { setMethod('affirm'); setError('') }}>Pay over time with Affirm</button>
            </div>
            <p className="small mt-3">Affirm is available for eligible US deliveries from $35 to $30,000.</p>
          </fieldset>
        )}

        {error && <p role="alert" className="border border-red/30 bg-red/5 p-4 text-sm text-red">{error}</p>}
        {pending && uncertain && <a href={pendingStripeUrl(pending)} className="link block w-fit text-sm">Review pending checkout</a>}

        <div>
          <button type="submit" disabled={busy || uncertain} className="btn btn-solid w-full">
            {busy ? 'Opening secure checkout…' : method === 'affirm' && !booking ? `Continue with Affirm · ${usd.format(amount)}` : `Continue to payment · ${usd.format(amount)}`}
          </button>
          <p className="small mt-4 text-center">Payment is handled on Stripe’s secure page. Supported wallets appear there when available.</p>
        </div>
      </form>
    </Lightbox>
  )
}
