import { readableProductError } from '../../shared/productErrors'
import { useEffect, useState } from 'react'
import { categoryLabels, type Category, type Product, type ProductOption } from '@/data/products'
import { slugify } from '@/lib/convex'
import { ImageField } from './ImageField'

interface ProductFormProps {
  product: Product | null
  existingIds: string[]
  onCancel: () => void
  onSave: (product: Product) => Promise<void>
}

function blank(order: number): Product {
  return { id: '', name: '', tag: '', subtitle: '', price: 0, image: '', category: 'perfumes', family: '', detail: '', specs: [], options: [], comingSoon: false, active: true, inStock: true, order }
}

const field = 'booking-input mt-1.5'
const label = 'text-sm text-mocha'
const help = 'mt-1.5 text-xs text-mocha/80'

export function ProductForm({ product, existingIds, onCancel, onSave }: ProductFormProps) {
  const [draft, setDraft] = useState<Product>(product ?? blank((existingIds.length + 1) * 10))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setDraft(product ?? blank((existingIds.length + 1) * 10))
    setError(null)
  }, [product, existingIds.length])

  const isNew = !product
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setDraft((current) => ({ ...current, [key]: value }))
  const options = draft.options ?? []
  const hasOptions = options.length > 0
  const setOption = (index: number, patch: Partial<ProductOption>) =>
    set('options', options.map((option, i) => (i === index ? { ...option, ...patch } : option)))

  const submit = async () => {
    setError(null)
    const id = draft.id || slugify(draft.name)
    const soon = draft.comingSoon === true
    if (!draft.name.trim()) return setError('The product needs a name.')
    if (!draft.subtitle.trim()) return setError('Add a short description. It shows under the name.')
    if (hasOptions) {
      for (const option of options) {
        if (!option.name.trim()) return setError('Give every size or option a name, such as “50 ml”.')
        if (!soon && (!Number.isFinite(option.price) || option.price <= 0)) return setError(`Set a price above zero for ${option.name}.`)
        if (option.salePrice != null && (option.salePrice <= 0 || option.salePrice >= option.price)) return setError(`The sale price for ${option.name} must be above zero and lower than its price.`)
      }
    } else {
      if (!soon && (!Number.isFinite(draft.price) || draft.price <= 0)) return setError('Set a price above zero.')
      if (draft.salePrice != null && (!Number.isInteger(draft.salePrice) || draft.salePrice <= 0 || draft.salePrice >= draft.price)) return setError('The sale price must be a whole number above zero and lower than the regular price.')
    }
    if (!draft.image.trim() && !soon) return setError('Add a main photo before saving. Only coming-soon pieces can be saved without one.')
    if (draft.images?.some((image) => !image.url.trim())) return setError('Add a photo to each extra photo slot, or remove the empty one.')
    if (isNew && existingIds.includes(id)) return setError('A product with this name or link already exists. Edit that product, or choose a different name.')

    setSaving(true)
    try {
      await onSave({
        ...draft,
        id,
        name: draft.name.trim(),
        specs: draft.specs.filter((spec) => spec.label.trim() || spec.value.trim()),
        options: hasOptions ? options.map((option) => ({ ...option, name: option.name.trim() })) : undefined,
        price: hasOptions ? Math.min(...options.map((option) => Number(option.price) || 0)) : draft.price,
        salePrice: hasOptions ? undefined : draft.salePrice,
      })
    } catch (failure) {
      setError(readableProductError(failure))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="border border-ink/15 bg-linen/60 p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="display text-3xl">{isNew ? 'New product' : `Editing ${product?.name}`}</h2>
        <button type="button" onClick={onCancel} className="link link-quiet text-sm">Close</button>
      </div>

      <div className="mt-7 grid gap-6 md:grid-cols-2">
        <div>
          <label className={label} htmlFor="name">Name</label>
          <input id="name" value={draft.name} onChange={(e) => set('name', e.target.value)} className={field} placeholder="Flaming Star" />
          <p className={help}>link · {draft.id || slugify(draft.name) || '—'}{isNew ? '' : ' (fixed)'}</p>
        </div>
        <div>
          <label className={label} htmlFor="type">Type</label>
          <select id="type" value={draft.category} onChange={(e) => set('category', e.target.value as Category)} className={field}>
            {(Object.keys(categoryLabels) as Category[]).map((id) => <option key={id} value={id}>{categoryLabels[id]}</option>)}
          </select>
          <p className={help}>For your own organising. The shop shows everything as one collection.</p>
        </div>

        <div className="md:col-span-2">
          <label className={label} htmlFor="subtitle">Short description</label>
          <input id="subtitle" value={draft.subtitle} onChange={(e) => set('subtitle', e.target.value)} className={field} placeholder="Powerful, warm, commanding, unforgettable." />
        </div>

        <div>
          <label className={label} htmlFor="family">{draft.category === 'perfumes' ? 'Fragrance family' : 'Material'}</label>
          <input id="family" value={draft.family} onChange={(e) => set('family', e.target.value)} className={field} placeholder={draft.category === 'perfumes' ? 'Amber, woods' : 'Full-grain leather'} />
        </div>
        <div>
          <label className={label} htmlFor="tag">Small label (optional)</label>
          <input id="tag" value={draft.tag} onChange={(e) => set('tag', e.target.value)} className={field} placeholder="Refillable" />
        </div>

        <div className="md:col-span-2">
          <label className={label} htmlFor="detail">Longer description</label>
          <textarea id="detail" rows={4} value={draft.detail} onChange={(e) => set('detail', e.target.value)} className={field} placeholder="What it is, how it wears, who it suits." />
        </div>

        <fieldset className="md:col-span-2 border border-ink/15 p-5">
          <legend className="px-2 text-sm text-ink">Pricing</legend>
          <p className="text-sm text-mocha">{draft.category === 'perfumes' ? 'Perfumes are sold in sizes, each with its own price. ' : ''}Add options for sizes or colours that cost different amounts. Leave them out for a single price.</p>
          {hasOptions ? (
            <div className="mt-4 space-y-3">
              {options.map((option, index) => (
                <div key={index} className="grid gap-3 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                  <label className={label}>Name<input value={option.name} onChange={(e) => setOption(index, { name: e.target.value })} className={field} placeholder="50 ml" /></label>
                  <label className={label}>Price (USD)<input type="number" min={0} step="0.01" value={option.price || ''} onChange={(e) => setOption(index, { price: Number(e.target.value) })} className={field} /></label>
                  <label className={label}>Sale price<input type="number" min={0} step="0.01" value={option.salePrice ?? ''} onChange={(e) => setOption(index, { salePrice: e.target.value === '' ? undefined : Number(e.target.value) })} className={field} placeholder="Optional" /></label>
                  <button type="button" className="link link-quiet self-end pb-3 text-sm" aria-label={`Remove option ${index + 1}`} onClick={() => set('options', options.filter((_, i) => i !== index))}>Remove</button>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-6 sm:grid-cols-2">
              <div>
                <label className={label} htmlFor="price">Price (USD)</label>
                <input id="price" type="number" min={0} step={1} value={draft.price || ''} onChange={(e) => set('price', Number(e.target.value))} className={field} />
              </div>
              <div>
                <label className={label} htmlFor="salePrice">Sale price (USD)</label>
                <input id="salePrice" type="number" min={0} step={1} value={draft.salePrice ?? ''} onChange={(e) => set('salePrice', e.target.value === '' ? undefined : Number(e.target.value))} className={field} placeholder="Leave empty for no sale" />
                <p className={help}>Shows the regular price crossed out. Clear it to end the sale.</p>
              </div>
            </div>
          )}
          <button type="button" className="btn mt-5" onClick={() => set('options', [...options, { name: '', price: 0 }])}>{hasOptions ? 'Add another option' : draft.category === 'perfumes' ? 'Add sizes' : 'Add options'}</button>
        </fieldset>

        <div>
          <label className={label} htmlFor="order">Sort order</label>
          <input id="order" type="number" value={draft.order} onChange={(e) => set('order', Number(e.target.value))} className={field} />
          <p className={help}>Low numbers show first.</p>
        </div>

        <div className="md:col-span-2">
          <p className={label}>Details (shown as a list)</p>
          <div className="mt-3 space-y-2">
            {draft.specs.map((spec, index) => (
              <div key={index} className="flex gap-2">
                <input value={spec.label} onChange={(e) => set('specs', draft.specs.map((s, i) => (i === index ? { ...s, label: e.target.value } : s)))} placeholder="Notes" className="booking-input w-1/3" />
                <input value={spec.value} onChange={(e) => set('specs', draft.specs.map((s, i) => (i === index ? { ...s, value: e.target.value } : s)))} placeholder="Frankincense, amber, oud, cedar" className="booking-input flex-1" />
                <button type="button" onClick={() => set('specs', draft.specs.filter((_, i) => i !== index))} className="px-3 text-mocha hover:text-ink" aria-label={`Remove detail ${index + 1}`}>×</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => set('specs', [...draft.specs, { label: '', value: '' }])} className="btn mt-3">Add a detail</button>
        </div>

        <div className="md:col-span-2">
          <ImageField value={draft.image} fileId={draft.imageFileId} onChange={(url, fileId) => setDraft((current) => ({ ...current, image: url, imageFileId: fileId }))} />
          <p className="mt-3 text-sm text-mocha">Main photo above. Extra photos appear when someone hovers the card and in the product gallery.</p>
          <div className="mt-5 space-y-5">
            {(draft.images ?? []).map((image, index) => (
              <div key={index} className="border-t border-ink/10 pt-4">
                <p className="mb-3 text-sm">Extra photo {index + 1}</p>
                <ImageField value={image.url} fileId={image.fileId} onChange={(url, fileId) => setDraft((current) => ({ ...current, images: (current.images ?? []).map((photo, i) => (i === index ? { url, fileId } : photo)) }))} />
                <button type="button" className="link link-quiet mt-3 text-sm text-mocha" onClick={() => setDraft((current) => ({ ...current, images: (current.images ?? []).filter((_, i) => i !== index) }))}>Remove extra photo {index + 1}</button>
              </div>
            ))}
          </div>
          <button type="button" className="btn mt-4" onClick={() => setDraft((current) => ({ ...current, images: [...(current.images ?? []), { url: '' }] }))}>Add another photo</button>
        </div>

        <div className="space-y-4 md:col-span-2">
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.active} onChange={(e) => set('active', e.target.checked)} className="h-4 w-4 accent-ink" /><span>Visible in the shop <span className="text-mocha">(uncheck to keep it as a draft)</span></span></label>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.comingSoon === true} onChange={(e) => set('comingSoon', e.target.checked)} className="h-4 w-4 accent-ink" /><span>Coming soon <span className="text-mocha">(shows the piece without a price or a buy button)</span></span></label>
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={draft.inStock !== false} onChange={(e) => set('inStock', e.target.checked)} className="h-4 w-4 accent-ink" /><span>In stock <span className="text-mocha">(uncheck to show Sold out and block purchases)</span></span></label>
        </div>
      </div>

      {error ? <p role="alert" className="mt-6 text-sm text-red">{error}</p> : null}

      <div className="mt-8 flex items-center gap-4">
        <button type="button" onClick={submit} disabled={saving} className="btn btn-solid">{saving ? 'Saving…' : isNew ? 'Create product' : 'Save changes'}</button>
        <button type="button" onClick={onCancel} className="link link-quiet text-sm">Cancel</button>
      </div>
    </div>
  )
}
