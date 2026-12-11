import type { FunctionReturnType } from 'convex/server'
import { useState } from 'react'
import { useMutation, useQueries } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { serviceDeposit, serviceDuration, variationDuration } from '../../shared/services'
import { readableProductError } from '../../shared/productErrors'
import { slugify } from '../data/products'
import { ImageField } from './ImageField'

type Catalog = FunctionReturnType<typeof api.services.listAll>
type Existing = Catalog['services'][number]
interface Editable {
  id: string
  name: string
  category: string
  description: string
  image: string
  imageFileId?: string
  deposit: number
  durationMinutes: number
  variations: { name: string; price: number | null; durationMinutes?: number }[]
  active: boolean
  order: number
}

const input = 'booking-input'
const catalogQuery = { catalog: { query: api.services.listAll, args: {} } }
const fresh = (order: number): Editable => ({
  id: '', name: '', category: 'Consultations', description: '', image: '', deposit: 20, durationMinutes: 60,
  variations: [{ name: 'Standard', price: 40, durationMinutes: 60 }], active: true, order,
})

export function ServicesAdmin() {
  const { catalog: raw } = useQueries(catalogQuery)
  const catalog = raw as Catalog | Error | undefined
  const save = useMutation(api.services.save)
  const remove = useMutation(api.services.remove)
  const saveExtras = useMutation(api.services.saveExtras)
  const saveSettings = useMutation(api.services.saveBookingSettings)
  const loadStarter = useMutation(api.services.loadStarter)
  const [draft, setDraft] = useState<Editable | null>(null)
  const [creating, setCreating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [extraDraft, setExtraDraft] = useState<{ name: string; price: number }[] | null>(null)

  const attempt = async (fn: () => Promise<unknown>, success: string) => {
    setBusy(true); setMessage('')
    try { await fn(); setMessage(success); return true }
    catch (error) { setMessage(readableProductError(error)); return false }
    finally { setBusy(false) }
  }

  if (catalog instanceof Error) {
    return (
      <section>
        <h1 className="display text-4xl">Appointments unavailable</h1>
        <p role="alert" className="mt-4">The appointment list could not be loaded. Ask the site administrator to check the Convex logs and deploy the latest backend.</p>
        <button className="btn mt-6" onClick={() => window.location.reload()}>Reload dashboard</button>
      </section>
    )
  }
  if (!catalog) return <p>Loading appointments…</p>

  const change = (patch: Partial<Editable>) => setDraft((current) => (current ? { ...current, ...patch } : null))
  const editVariation = (index: number, patch: Partial<Editable['variations'][number]>) =>
    change({ variations: draft!.variations.map((item, i) => (i === index ? { ...item, ...patch } : item)) })
  const open = (service: Existing) => {
    setDraft({ ...service, variations: service.variations.map((item) => ({ ...item })) })
    setCreating(false); setMessage(''); window.scrollTo({ top: 0 })
  }
  const hasHidden = catalog.services.some((service) => !service.active)

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="display text-4xl">Appointments</h1>
          <p className="mt-3 max-w-xl text-sm text-mocha">Each appointment has one or more options, such as a length or a guest count. Every option has its own price and duration, and clients only see times that fit.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {catalog.services.length === 0 && (
            <button disabled={busy} className="btn" onClick={() => void attempt(async () => { await loadStarter(); setDraft(null) }, 'Starter appointments added as hidden. Set your real prices, then turn each one on.')}>Load starter appointments</button>
          )}
          <button className="btn btn-solid" onClick={() => { setCreating(true); setDraft(fresh(catalog.services.length * 10)); setMessage('') }}>New appointment</button>
        </div>
      </div>

      {hasHidden && <p className="mt-6 border border-gold/40 bg-gold/5 p-4 text-sm">Some appointments are hidden from customers. Starter appointments use placeholder prices. Open each one, set your real prices and turn on “Available to book”.</p>}
      {message && <p role="status" className="my-5 border border-ink/20 p-4 text-sm">{message}</p>}

      <form
        className="mt-6 flex flex-wrap items-end gap-4 border border-ink/15 p-4"
        onSubmit={async (event) => { event.preventDefault(); await attempt(() => saveSettings({ bufferMinutes: Number(new FormData(event.currentTarget).get('bufferMinutes')) }), 'Buffer saved.') }}
      >
        <div><h2 className="display text-xl">Time kept free after each appointment</h2><p className="text-sm text-mocha">Setup, breakdown and travel.</p></div>
        <label className="text-sm">Minutes<input className={input} name="bufferMinutes" type="number" min={0} max={240} step={15} defaultValue={catalog.bufferMinutes ?? 60} /></label>
        <button disabled={busy} className="btn">Save</button>
      </form>

      {draft && (
        <form
          className="my-8 space-y-5 border border-ink/20 p-6"
          onSubmit={async (event) => {
            event.preventDefault()
            const slug = draft.id || slugify(draft.name)
            const saved = await attempt(() => save({
              slug,
              deposit: serviceDeposit(draft) as 20 | 50,
              durationMinutes: serviceDuration(draft),
              name: draft.name,
              category: draft.category,
              description: draft.description,
              image: draft.image,
              ...(draft.imageFileId ? { imageFileId: draft.imageFileId } : {}),
              variations: draft.variations.map((item) => ({ name: item.name, price: item.price ?? 0, durationMinutes: variationDuration(item, draft) })),
              active: draft.active,
              order: draft.order,
              creating,
            }), `${draft.name} saved.`)
            if (saved) setDraft(null)
          }}
        >
          <h2 className="display text-2xl">{creating ? 'New appointment' : `Edit ${draft.name}`}</h2>
          <fieldset disabled={busy} className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label>Name<input className={input} value={draft.name} required onChange={(e) => change({ name: e.target.value })} /></label>
              <label>Group
                <input className={input} list="service-groups" value={draft.category} required onChange={(e) => change({ category: e.target.value })} />
                <datalist id="service-groups"><option>Consultations</option><option>Events</option></datalist>
              </label>
              <label className="sm:col-span-2">Short description<textarea className={input} rows={3} value={draft.description} onChange={(e) => change({ description: e.target.value })} /></label>
              <label>Display order<input className={input} type="number" value={draft.order} onChange={(e) => change({ order: Number(e.target.value) })} /></label>
              <label>Deposit paid at booking
                <select className={input} value={serviceDeposit(draft)} onChange={(e) => change({ deposit: Number(e.target.value) })}>
                  <option value={20}>$20</option>
                  <option value={50}>$50</option>
                </select>
              </label>
            </div>
            <p className="text-sm text-mocha">The deposit is deducted from the option’s price. It is not an extra charge.</p>
            <ImageField value={draft.image} fileId={draft.imageFileId} onChange={(image, imageFileId) => change({ image, imageFileId })} />

            <h3 className="display text-xl">Options</h3>
            {draft.variations.map((item, index) => (
              <div key={index} className="grid gap-3 border border-ink/10 p-4 sm:grid-cols-[1fr_130px_160px_auto]">
                <label>Option name<input className={input} required value={item.name} onChange={(e) => editVariation(index, { name: e.target.value })} /></label>
                <label>Price ($)<input className={input} type="number" min={serviceDeposit(draft)} step="0.01" required value={item.price ?? ''} onChange={(e) => editVariation(index, { price: Number(e.target.value) })} /></label>
                <label>Duration (minutes)<input className={input} type="number" min={30} max={720} step={30} required value={variationDuration(item, draft)} onChange={(e) => editVariation(index, { durationMinutes: Number(e.target.value) })} /></label>
                <button type="button" aria-label={`Remove option ${index + 1}`} className="btn self-end" onClick={() => change({ variations: draft.variations.filter((_, i) => i !== index) })}>Remove</button>
              </div>
            ))}
            <button type="button" className="btn" onClick={() => change({ variations: [...draft.variations, { name: '', price: 50, durationMinutes: 60 }] })}>Add option</button>

            <label className="flex items-center gap-3"><input type="checkbox" className="accent-ink" checked={draft.active} onChange={(e) => change({ active: e.target.checked })} /> Available to book</label>
            <div className="flex items-center gap-6">
              <button type="submit" className="btn btn-solid">{busy ? 'Saving…' : 'Save appointment'}</button>
              <button type="button" className="link link-quiet" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </fieldset>
        </form>
      )}

      <div className="my-8 space-y-3">
        {catalog.services.map((service) => (
          <div key={service.id} className="flex flex-wrap items-center justify-between gap-4 border border-ink/15 p-4">
            <div>
              <h2 className="display text-xl">{service.name}</h2>
              <p className="text-sm text-mocha">{service.category} · {service.active ? 'Available' : 'Hidden'} · {service.variations.length} {service.variations.length === 1 ? 'option' : 'options'} · ${serviceDeposit(service)} deposit</p>
              <p className="mt-1 text-xs text-mocha">{service.variations.map((item) => `${item.name} ($${item.price}, ${variationDuration(item, service) / 60}h)`).join(' · ')}</p>
            </div>
            <div className="flex gap-6">
              <button disabled={busy} className="link link-quiet" onClick={() => open(service)}>Edit</button>
              <button disabled={busy} className="link link-quiet" onClick={() => { if (window.confirm(`Remove ${service.name} from new bookings? Existing paid appointments remain.`)) void attempt(() => remove({ slug: service.id }), `${service.name} removed.`) }}>Delete</button>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-ink/20 pt-6">
        <h2 className="display text-2xl">Add-ons</h2>
        <p className="mt-2 text-sm text-mocha">Optional extras customers can add to any appointment, such as gift wrapping.</p>
        {extraDraft === null ? (
          <>
            <ul className="my-4 space-y-2 text-sm">{catalog.extras.length === 0 ? <li className="text-mocha">No add-ons yet.</li> : catalog.extras.map((e) => <li key={e.name}>{e.name} · ${e.price}</li>)}</ul>
            <button className="btn" onClick={() => setExtraDraft(catalog.extras.map((e) => ({ ...e })))}>Edit add-ons</button>
          </>
        ) : (
          <form onSubmit={async (e) => { e.preventDefault(); if (await attempt(() => saveExtras({ extras: extraDraft }), 'Add-ons saved.')) setExtraDraft(null) }} className="mt-4 space-y-3">
            <fieldset disabled={busy} className="space-y-3">
              {extraDraft.map((extra, index) => (
                <div className="flex gap-3" key={index}>
                  <input aria-label={`Add-on ${index + 1} name`} className={input} value={extra.name} required onChange={(e) => setExtraDraft(extraDraft.map((x, i) => (i === index ? { ...x, name: e.target.value } : x)))} />
                  <input aria-label={`Add-on ${index + 1} price`} className={input} type="number" min={0} step="0.01" value={extra.price} required onChange={(e) => setExtraDraft(extraDraft.map((x, i) => (i === index ? { ...x, price: Number(e.target.value) } : x)))} />
                  <button type="button" className="link link-quiet" aria-label={`Remove add-on ${index + 1}`} onClick={() => setExtraDraft(extraDraft.filter((_, i) => i !== index))}>Remove</button>
                </div>
              ))}
              <button type="button" className="btn" onClick={() => setExtraDraft([...extraDraft, { name: '', price: 0 }])}>Add an add-on</button>
              <div className="flex items-center gap-6"><button className="btn btn-solid" type="submit">Save add-ons</button><button type="button" className="link link-quiet" onClick={() => setExtraDraft(null)}>Cancel</button></div>
            </fieldset>
          </form>
        )}
      </div>
    </section>
  )
}
