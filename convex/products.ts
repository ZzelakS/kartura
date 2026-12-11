import { getAuthUserId } from '@convex-dev/auth/server'
import { v } from 'convex/values'
import { productError } from '../shared/productErrors'
import type { Doc } from './_generated/dataModel'
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server'
import { internal } from './_generated/api'
import { productFields } from './schema'

/** The shape the client works with. `_id` and `_creationTime` stay in Convex. */
function toProduct(doc: Doc<'products'>) {
  return {
    id: doc.slug,
    name: doc.name,
    tag: doc.tag,
    subtitle: doc.subtitle,
    price: doc.price,
    salePrice: doc.salePrice,
    image: doc.image,
    imageFileId: doc.imageFileId,
    images: doc.images ?? [],
    category: doc.category,
    family: doc.family,
    detail: doc.detail,
    specs: doc.specs,
    options: doc.options,
    comingSoon: doc.comingSoon === true,
    active: doc.active,
    inStock: doc.inStock !== false,
    order: doc.order,
    updatedAt: doc.updatedAt,
  }
}

function byOrder(a: { order: number; name: string }, b: { order: number; name: string }) {
  return a.order - b.order || a.name.localeCompare(b.name)
}

function allowlist(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
}

/**
 * Who is allowed to write.
 *
 * The allowlist lives in a Convex environment variable rather than the client
 * bundle, so it cannot be edited from a browser:
 *
 *   npx convex env set ADMIN_EMAILS "owner@example.com,second@example.com"
 */
export async function requireAdmin(ctx: MutationCtx | QueryCtx): Promise<Doc<'users'>> {
  const userId = await getAuthUserId(ctx)
  if (!userId) productError('SIGN_IN_REQUIRED', 'Your sign-in has expired. Sign in again, then save your changes.')

  const user = await ctx.db.get(userId)
  if (!user) productError('ACCOUNT_MISSING', 'This account is no longer available. Sign in with an active admin account.')

  const list = allowlist()
  if (!list.length) {
    productError('ADMIN_NOT_CONFIGURED', 'Editing has not been enabled yet. Ask the site administrator to set the approved admin email addresses.')
  }
  if (!user.email || !list.includes(user.email.toLowerCase())) {
    productError('ADMIN_NOT_ALLOWED', 'This email address does not have permission to manage the site. Sign in with an approved account or ask the site administrator to add your email.')
  }
  return user
}

/** Storefront: live products only. Public on purpose. */
export const listPublic = query({
  args: {},
  handler: async (ctx: QueryCtx) => {
    const docs = await ctx.db
      .query('products')
      .withIndex('by_active', (q) => q.eq('active', true))
      .collect()
    return docs.map(toProduct).sort(byOrder)
  },
})

/** Dashboard: everything, drafts included. Admins only. */
export const listAll = query({
  args: {},
  handler: async (ctx: QueryCtx) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return []
    const user = await ctx.db.get(userId)
    if (!user?.email || !allowlist().includes(user.email.toLowerCase())) return []
    const docs = await ctx.db.query('products').collect()
    return docs.map(toProduct).sort(byOrder)
  },
})

/** Whether the signed-in account may write. Drives the dashboard UI. */
export const viewer = query({
  args: {},
  handler: async (ctx: QueryCtx) => {
    const userId = await getAuthUserId(ctx)
    if (!userId) return null

    const user = await ctx.db.get(userId)
    const list = allowlist()

    return {
      email: user?.email ?? null,
      isAdmin: Boolean(list.length && user?.email && list.includes(user.email.toLowerCase())),
      allowlistConfigured: list.length > 0,
    }
  },
})

const writeArgs = {
  slug: productFields.slug,
  name: productFields.name,
  tag: productFields.tag,
  subtitle: productFields.subtitle,
  price: productFields.price,
  salePrice: productFields.salePrice,
  image: productFields.image,
  imageFileId: productFields.imageFileId,
  images: productFields.images,
  category: productFields.category,
  family: productFields.family,
  detail: productFields.detail,
  specs: productFields.specs,
  options: productFields.options,
  comingSoon: productFields.comingSoon,
  active: productFields.active,
  inStock: productFields.inStock,
  order: productFields.order,
}

/** Shared by save and seedMany so both enforce the same rules. */
function normalise(args: { price: number; salePrice?: number; options?: { name: string; price: number; salePrice?: number }[]; comingSoon?: boolean }) {
  const comingSoon = args.comingSoon === true
  const options = args.options?.map((option) => ({
    name: option.name.trim(),
    price: option.price,
    ...(option.salePrice !== undefined ? { salePrice: option.salePrice } : {}),
  }))

  if (options?.length) {
    if (options.length > 12) productError('OPTIONS_TOO_MANY', 'Offer 12 options or fewer.')
    const names = new Set<string>()
    for (const option of options) {
      if (!option.name || option.name.length > 100) productError('OPTION_NAME', 'Give every option a short name, such as “50 ml”.')
      if (names.has(option.name.toLowerCase())) productError('OPTION_DUPLICATE', 'Each option needs a different name.')
      names.add(option.name.toLowerCase())
      if (!comingSoon && (!Number.isFinite(option.price) || option.price <= 0)) productError('OPTION_PRICE', `Set a price above $0 for ${option.name}.`)
      if (option.salePrice !== undefined && (!Number.isFinite(option.salePrice) || option.salePrice <= 0 || option.salePrice >= option.price)) {
        productError('OPTION_SALE', `The sale price for ${option.name} must be above $0 and lower than its regular price.`)
      }
    }
    return { options, price: Math.min(...options.map((option) => option.price)), salePrice: undefined }
  }

  if (!comingSoon && (!Number.isFinite(args.price) || args.price <= 0)) productError('PRICE_INVALID', 'Enter a price greater than $0.')
  if (comingSoon && (!Number.isFinite(args.price) || args.price < 0)) productError('PRICE_INVALID', 'Enter a price of $0 or more.')
  if (args.salePrice !== undefined && (!Number.isInteger(args.salePrice) || args.salePrice <= 0 || args.salePrice >= args.price)) {
    productError('SALE_PRICE_INVALID', 'The sale price must be a whole number above $0 and lower than the regular price.')
  }
  return { options: undefined, price: args.price, salePrice: args.salePrice }
}

/** Create or update, keyed on slug. */
export const save = mutation({
  args: writeArgs,
  handler: async (ctx, args) => {
    await requireAdmin(ctx)

    const existing = await ctx.db
      .query('products')
      .withIndex('by_slug', (q) => q.eq('slug', args.slug))
      .unique()

    if (!args.name.trim()) productError('NAME_REQUIRED', 'Enter the name before saving.')
    if (!args.subtitle.trim()) productError('SUBTITLE_REQUIRED', 'Enter a short description before saving.')
    if (!Number.isFinite(args.order)) productError('ORDER_INVALID', 'Enter a valid number for the display order.')
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(args.slug)) productError('ID_INVALID', 'The link must use lowercase letters, numbers and single hyphens.')
    const images = args.images ?? existing?.images ?? []
    if ((!args.image.trim() && args.comingSoon !== true) || images.some((image) => !image.url.trim())) {
      productError('IMAGE_REQUIRED', 'Add the main photo and complete or remove any empty extra photos before saving. Only coming-soon pieces can be saved without a photo.')
    }
    const priced = normalise(args)
    const { options: _o, price: _p, salePrice: _s, ...rest } = args
    const document = {
      ...rest,
      ...priced,
      comingSoon: args.comingSoon === true,
      inStock: args.inStock ?? existing?.inStock ?? true,
      images,
      updatedAt: Date.now(),
    }

    if (existing) {
      const retained = new Set([args.imageFileId, ...images.map((image) => image.fileId)])
      const previous = new Set([existing.imageFileId, ...(existing.images ?? []).map((image) => image.fileId)])
      for (const fileId of previous) {
        if (fileId && !retained.has(fileId)) {
          await ctx.scheduler.runAfter(0, internal.imagekit.deleteFile, { fileId })
        }
      }
      await ctx.db.replace(existing._id, document)
      return existing.slug
    }

    await ctx.db.insert('products', document)
    return args.slug
  },
})

export const remove = mutation({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    await requireAdmin(ctx)

    const existing = await ctx.db
      .query('products')
      .withIndex('by_slug', (q) => q.eq('slug', slug))
      .unique()
    if (!existing) return false

    await ctx.db.delete(existing._id)
    const files = new Set([existing.imageFileId, ...(existing.images ?? []).map((image) => image.fileId)])
    for (const fileId of files) {
      if (fileId) await ctx.scheduler.runAfter(0, internal.imagekit.deleteFile, { fileId })
    }
    return true
  },
})

/** Writes the starter catalogue bundled with the build. Skips slugs that already exist. */
export const seedMany = mutation({
  args: { products: v.array(v.object(writeArgs)) },
  handler: async (ctx, { products }) => {
    await requireAdmin(ctx)

    let written = 0
    for (const product of products) {
      const existing = await ctx.db
        .query('products')
        .withIndex('by_slug', (q) => q.eq('slug', product.slug))
        .unique()
      if (existing) continue
      const priced = normalise(product)
      await ctx.db.insert('products', { ...product, ...priced, comingSoon: product.comingSoon === true, updatedAt: Date.now() })
      written += 1
    }
    return written
  },
})

/** Stock is independent of visibility: sold-out products remain browsable. */
export const setStock = mutation({
  args: { slug: v.string(), inStock: v.boolean() },
  returns: v.null(),
  handler: async (ctx, args) => {
    await requireAdmin(ctx)
    const product = await ctx.db.query('products').withIndex('by_slug', (q) => q.eq('slug', args.slug)).unique()
    if (!product) productError('PRODUCT_MISSING', 'This product no longer exists. Reload the dashboard.')
    await ctx.db.patch(product._id, { inStock: args.inStock, updatedAt: Date.now() })
    return null
  },
})
