import { ConvexReactClient } from 'convex/react'
import type { Product } from '@/data/products'

const url = import.meta.env.VITE_CONVEX_URL as string | undefined

/**
 * The storefront has to work before anyone has run `npx convex dev`, so nothing
 * connects until a deployment URL exists. Without it the shop is simply empty.
 */
export const isConvexConfigured = Boolean(url)

export const convex = isConvexConfigured
  ? new ConvexReactClient(url as string)
  : null

/**
 * HTTP actions are served from `.convex.site`, while queries and mutations use
 * `.convex.cloud`. Same deployment, different host.
 */
export function convexSiteUrl(): string {
  if (!url) return ''
  return url.replace(/\.convex\.cloud$/, '.convex.site')
}

/** Arguments for `products.save`. Convex uses `slug` where the UI uses `id`. */
export function toConvexProduct(product: Product) {
  const options = product.options?.filter((option) => option.name.trim()).map((option) => ({
    name: option.name.trim(),
    price: Number(option.price) || 0,
    ...(option.salePrice && option.salePrice > 0 ? { salePrice: Number(option.salePrice) } : {}),
  }))
  return {
    slug: product.id,
    name: product.name,
    tag: product.tag,
    subtitle: product.subtitle,
    price: Number(product.price) || 0,
    salePrice: product.salePrice && product.salePrice > 0 ? product.salePrice : undefined,
    image: product.image,
    imageFileId: product.imageFileId || undefined,
    images: product.images?.filter((image) => image.url.trim()).map((image) => ({ url: image.url.trim(), fileId: image.fileId || undefined })) ?? [],
    category: product.category,
    family: product.family,
    detail: product.detail,
    specs: product.specs.filter((spec) => spec.label || spec.value),
    options: options?.length ? options : undefined,
    comingSoon: product.comingSoon === true,
    active: product.active ?? false,
    inStock: product.inStock !== false,
    order: Number(product.order) || 0,
  }
}

/** URL-safe id derived from the product name. */
export function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return base || `product-${Math.random().toString(36).slice(2, 7)}`
}
