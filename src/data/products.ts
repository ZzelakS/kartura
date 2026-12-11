import { fromPrice, type PricedOption } from '../../shared/pricing'
import { starterScents } from './starterScents'

export type Category = 'perfumes' | 'bags' | 'purses'

export const categoryLabels: Record<Category, string> = {
  perfumes: 'Perfumes',
  bags: 'Bags',
  purses: 'Purses',
}

export type ProductOption = PricedOption

export interface Product {
  /** URL-safe slug. Also the cart and checkout id. */
  id: string
  name: string
  /** A size, count or colour shown beside the name. */
  tag: string
  subtitle: string
  /** Whole dollars. With options this equals the cheapest option. */
  price: number
  salePrice?: number
  image: string
  imageFileId?: string
  images?: { url: string; fileId?: string }[]
  category: Category
  family: string
  detail: string
  specs: { label: string; value: string }[]
  options?: ProductOption[]
  comingSoon?: boolean
  active?: boolean
  inStock?: boolean
  order?: number
  updatedAt?: number
}

export const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2, minimumFractionDigits: 0 })

export const gallery = (product: Product): string[] => [product.image, ...(product.images ?? []).map((i) => i.url)].filter(Boolean)

/** What to print on a card: "$120", "From $58", or a struck-through sale pair. */
export function priceLabel(product: Product) {
  const p = fromPrice(product)
  return { text: `${p.varies ? 'From ' : ''}${usd.format(p.amount)}`, was: p.was ? usd.format(p.was) : undefined, onSale: p.onSale }
}

export const slugify = (value: string) =>
  value.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60)

/**
 * Carried over from the previous site so the owner does not have to retype it.
 * Written to the database as hidden "coming soon" drafts, with no prices.
 */
export const starterProducts: Product[] = starterScents.map((s) => ({
  id: s.slug,
  name: s.name,
  tag: '',
  subtitle: s.subtitle,
  price: 0,
  image: '',
  category: 'perfumes',
  family: '',
  detail: '',
  specs: [{ label: 'Notes', value: s.notes }],
  comingSoon: true,
  active: false,
  inStock: true,
  order: s.order,
}))
