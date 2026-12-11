import { useState, type FormEvent } from 'react'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { isConvexConfigured } from '@/lib/convex'
import { useServices } from '@/store/services'
import { serviceDeposit, variationDuration, type Service } from '../../shared/services'
import { BOOKING_HOURS, CLOSED_DAYS_NOTE } from '../../shared/bookingHours'
import { validateBooking } from '../../shared/booking'
import type { BookingDetails } from '../../shared/checkout'
import { whatsappLink } from '@/data/contact'
import { usd } from '@/data/products'
import { imageUrl } from '@/lib/imagekit'
import { Calendar } from './Calendar'
import { ImageViewer } from './ImageViewer'
import { Lightbox } from './Lightbox'
import { PaymentModal } from './PaymentModal'
import { Policies } from './Policies'
import { Reveal } from './Reveal'

const money = (value: number) => usd.format(value)
const clock = (time: string) => {
  const [h, m] = time.split(':').map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`
}
const length = (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60} hr` : minutes > 60 ? `${Math.floor(minutes / 60)} hr ${minutes % 60} min` : `${minutes} min`)

function easternToday() {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const part = (type: string) => parts.find((item) => item.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

function Slots({ date, durationMinutes, bufferMinutes, value, onChange, disabled }: { date: string; durationMinutes: number; bufferMinutes: number; value: string; onChange: (time: string) => void; disabled: boolean }) {
  const availability = useQuery(api.scheduling.availability, date ? { date, durationMinutes, bufferMinutes } : 'skip')
  if (!date) return <p className="small">Choose a day to see the times that are free.</p>
  if (availability === undefined) return <p className="small">Checking availability…</p>
  if (!availability.open || !availability.slots.length) return <p role="alert" className="text-sm text-red">No times are free for this appointment on that day. Please choose another.</p>
  return (
    <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Available start times">
      {availability.slots.map((time: string) => (
        <button key={time} type="button" role="radio" aria-checked={time === value} disabled={disabled} onClick={() => onChange(time)} className="pill">{clock(time)}</button>
      ))}
    </div>
  )
}

export function Appointments({ onNotice }: { onNotice: (message: string) => void }) {
  const { services, extras, bufferMinutes = 60, loading, error } = useServices()
  const [selected, setSelected] = useState<Service | null>(null)
  const [variationIndex, setVariationIndex] = useState(0)
  const [addOns, setAddOns] = useState<string[]>([])
  const [date, setDate] = useState('')
  const [time, setTime] = useState('')
  const [notes, setNotes] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [booking, setBooking] = useState<BookingDetails | undefined>()
  const [photo, setPhoto] = useState<Service | null>(null)

  const variation = selected?.variations[variationIndex]
  const deposit = serviceDeposit(selected ?? undefined)
  const extrasTotal = extras.filter((extra) => addOns.includes(extra.name)).reduce((sum, extra) => sum + extra.price, 0)
  const total = variation?.price == null ? null : variation.price + extrasTotal
  const minutes = selected ? variationDuration(variation, selected) : 0
  const today = easternToday()
  const withPhotos = services.filter((service) => service.image)

  const choose = (service: Service) => {
    setSelected(service); setVariationIndex(0); setAddOns([]); setDate(''); setTime(''); setNotes(''); setAgreed(false)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!selected || !variation || !agreed) return
    if (!date || !time) { onNotice('Choose a day and a time for your appointment.'); return }
    const details: BookingDetails = { serviceId: selected.id, variation: variation.name, extras: addOns, date, time, notes, policyAccepted: agreed }
    try { validateBooking(details, new Date(), { services, extras }) }
    catch (problem) { onNotice(problem instanceof Error ? problem.message : 'Please check your appointment details.'); return }
    setBooking(details)
    setPaymentOpen(true)
  }

  return (
    <section id="book" className="bg-linen">
      <div className="mx-auto max-w-[1500px] px-6 py-28 md:px-10 md:py-40">
        <div className="grid gap-8 md:grid-cols-12">
          <Reveal className="md:col-span-7">
            <h2 className="display text-[clamp(2.7rem,6vw,5.6rem)]">Book an appointment</h2>
          </Reveal>
          <Reveal delay={0.12} className="md:col-span-4 md:col-start-9">
            <p className="lede">Choose a service, pick a day and a time, and secure it with a small deposit that comes off your total.</p>
            <p className="small mt-5">{BOOKING_HOURS}</p>
            <p className="mt-1 text-sm"><Policies /></p>
          </Reveal>
        </div>

        <div className="mt-16 md:mt-24">
          {error && <p role="alert" className="border border-ink/20 p-5 text-mocha">{error}</p>}
          {loading && <div className="shimmer h-40" aria-hidden="true" />}
          {!loading && !error && services.length === 0 && (
            <Reveal className="max-w-xl border-t border-ink/20 pt-10">
              <p className="display text-[1.9rem] leading-snug">Online booking opens soon.</p>
              <p className="mt-4 text-mocha">To reserve the Fragrance Bar, a consultation or custom favors, message us and we will find a time together.</p>
              <a href={whatsappLink('an appointment')} target="_blank" rel="noopener noreferrer" className="link mt-7 inline-block">Message us on WhatsApp</a>
            </Reveal>
          )}

          <ul className="border-t border-ink/20">
            {services.map((service, index) => {
              const prices = service.variations.map((item) => item.price).filter((price): price is number => price != null)
              const from = prices.length ? Math.min(...prices) : null
              return (
                <Reveal as="li" key={service.id} delay={index * 0.05} className="border-b border-ink/20">
                  <div className="grid items-start gap-6 py-10 md:grid-cols-12 md:gap-10 md:py-14">
                    {service.image && (
                      <button type="button" onClick={() => setPhoto(service)} aria-label={`Enlarge ${service.name} photo`} className="zoom plate overflow-hidden md:col-span-3">
                        <img src={imageUrl(service.image, 700)} alt={service.name} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                      </button>
                    )}
                    <div className={service.image ? 'md:col-span-5' : 'md:col-span-8'}>
                      <p className="small">{service.category}</p>
                      <h3 className="display mt-2 text-[clamp(1.8rem,3vw,2.6rem)]">{service.name}</h3>
                      {service.description && <p className="mt-4 max-w-xl leading-7 text-mocha">{service.description}</p>}
                    </div>
                    <div className="md:col-span-4">
                      <ul className="space-y-2 text-sm">
                        {service.variations.map((item) => (
                          <li key={item.name} className="flex justify-between gap-4 border-b border-ink/10 pb-2">
                            <span>{item.name}</span>
                            <span className="tabular-nums text-mocha">{item.price == null ? 'Quote' : money(item.price)}</span>
                          </li>
                        ))}
                      </ul>
                      <p className="small mt-4">{from != null && <>From {money(from)} · </>}{money(serviceDeposit(service))} deposit</p>
                      <button type="button" onClick={() => choose(service)} className="btn mt-6 w-full sm:w-auto">Book {service.name}</button>
                    </div>
                  </div>
                </Reveal>
              )
            })}
          </ul>
        </div>
      </div>

      <Lightbox open={Boolean(selected) && !paymentOpen} onClose={() => setSelected(null)} title={selected ? selected.name : 'Book'} wide>
        {selected && (
          <form onSubmit={submit} className="grid gap-12 pt-2 lg:grid-cols-2">
            <div className="space-y-9">
              <fieldset>
                <legend className="label mb-3">Option</legend>
                <div className="flex flex-col gap-2.5" role="radiogroup" aria-label="Option">
                  {selected.variations.map((item, index) => (
                    <button key={item.name} type="button" role="radio" aria-checked={index === variationIndex} onClick={() => { setVariationIndex(index); setTime('') }} className="pill flex w-full items-center justify-between text-left">
                      <span>{item.name}</span>
                      <span className="opacity-75">{item.price == null ? 'Quote' : money(item.price)} · {length(variationDuration(item, selected))}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              {extras.length > 0 && (
                <fieldset>
                  <legend className="label mb-3">Add to your appointment</legend>
                  <div className="grid gap-2.5">
                    {extras.map((extra) => (
                      <label key={extra.name} className="flex cursor-pointer items-center gap-3 border border-ink/20 px-4 py-3 text-sm transition-colors duration-300 hover:border-ink">
                        <input type="checkbox" className="accent-ink" checked={addOns.includes(extra.name)} onChange={(event) => setAddOns((current) => event.target.checked ? [...current, extra.name] : current.filter((name) => name !== extra.name))} />
                        {extra.name}<span className="ml-auto text-mocha">+{money(extra.price)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}

              <label className="label block">Notes (occasion, guest count, venue)
                <textarea className="field mt-1" rows={3} maxLength={1000} value={notes} onChange={(event) => setNotes(event.target.value)} />
              </label>
            </div>

            <div className="space-y-9">
              <div>
                <p className="label mb-4">Choose a day</p>
                <Calendar value={date} onChange={(next) => { setDate(next); setTime('') }} min={today} />
                <p className="small mt-3">{CLOSED_DAYS_NOTE}</p>
              </div>
              <div>
                <p className="label mb-3">Start time · Baltimore time</p>
                {isConvexConfigured ? <Slots date={date} durationMinutes={minutes} bufferMinutes={bufferMinutes} value={time} onChange={setTime} disabled={paymentOpen} /> : <p className="small">Booking is not connected yet.</p>}
              </div>

              <div className="bg-linen p-6 text-sm">
                <dl className="space-y-2.5">
                  <div className="flex justify-between"><dt className="text-mocha">Total</dt><dd className="tabular-nums">{total == null ? 'Quote required' : money(total)}</dd></div>
                  <div className="flex justify-between"><dt>Deposit today</dt><dd className="tabular-nums">{money(deposit)}</dd></div>
                  <div className="flex justify-between"><dt className="text-mocha">Balance at your appointment</dt><dd className="tabular-nums">{total == null ? 'After quote' : money(total - deposit)}</dd></div>
                </dl>
                <p className="small mt-4">{length(minutes)} is reserved for you, followed by a {bufferMinutes}-minute buffer. The deposit comes off your total.</p>
              </div>

              <div className="space-y-5 text-sm">
                <label className="flex cursor-pointer items-start gap-3">
                  <input className="mt-1 accent-ink" type="checkbox" required checked={agreed} onChange={(event) => setAgreed(event.target.checked)} />
                  <span>I agree to the <Policies className="link" /> and the {money(deposit)} deposit. My time is booked once the deposit is paid.</span>
                </label>
                <button type="submit" className="btn btn-solid w-full">Continue · pay {money(deposit)} deposit</button>
              </div>
            </div>
          </form>
        )}
      </Lightbox>

      <PaymentModal open={paymentOpen} booking={booking} subtotal={deposit} onClose={() => setPaymentOpen(false)} onSuccess={() => { setPaymentOpen(false); setSelected(null) }} />
      <ImageViewer open={Boolean(photo)} name={photo?.name || 'Appointment'} photos={withPhotos.map((s) => s.image)} index={Math.max(0, withPhotos.findIndex((s) => s.id === photo?.id))} onIndexChange={(index) => setPhoto(withPhotos[index])} onClose={() => setPhoto(null)} />
    </section>
  )
}
