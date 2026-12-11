import { v } from 'convex/values'
import { mutation, query, type MutationCtx, type QueryCtx } from './_generated/server'
import { requireAdmin } from './products'
import { serviceFields } from './schema'
import { starterServices, serviceDeposit, serviceDuration, variationDuration } from '../shared/services'
import { productError } from '../shared/productErrors'
import { internal } from './_generated/api'

const key = 'catalog'

async function settings(ctx: QueryCtx | MutationCtx) {
  return ctx.db.query('serviceSettings').withIndex('by_key', (q) => q.eq('key', key)).unique()
}

/** Creates the settings row (empty add-ons, 60 minute buffer) the first time anything is saved. */
async function initialize(ctx: MutationCtx) {
  if (await settings(ctx)) return
  await ctx.db.insert('serviceSettings', { key, extras: [], bufferMinutes: 60, updatedAt: Date.now() })
}

type Row = {
  deposit?: number
  durationMinutes?: number
  slug: string
  name: string
  category: string
  description: string
  image: string
  variations: { name: string; price: number; durationMinutes?: number }[]
}

function publicService(s: Row) {
  return {
    id: s.slug,
    name: s.name,
    category: s.category,
    description: s.description,
    image: s.image,
    deposit: serviceDeposit(s),
    durationMinutes: serviceDuration(s),
    variations: s.variations.map((variation) => ({ ...variation, durationMinutes: variationDuration(variation, s) })),
  }
}

/** Customers see only what has been created and switched on. Nothing is bundled into the public site. */
export const listPublic = query({
  args: {},
  handler: async (ctx) => {
    const config = await settings(ctx)
    const rows = await ctx.db.query('services').withIndex('by_active', (q) => q.eq('active', true)).collect()
    return {
      services: rows.sort((a, b) => a.order - b.order).map(publicService),
      extras: config?.extras ?? [],
      bufferMinutes: config?.bufferMinutes ?? 60,
    }
  },
})

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx)
    const config = await settings(ctx)
    const rows = (await ctx.db.query('services').collect()).sort((a, b) => a.order - b.order)
    return {
      services: rows.map((s) => ({ ...publicService(s), imageFileId: s.imageFileId, active: s.active, order: s.order })),
      extras: config?.extras ?? [],
      bufferMinutes: config?.bufferMinutes ?? 60,
    }
  },
})

function validateService(s: { deposit?: number; durationMinutes?: number; name: string; category: string; variations: { name: string; price: number; durationMinutes?: number }[]; order: number }) {
  if (!s.name.trim() || !s.category.trim()) productError('SERVICE_REQUIRED', 'Enter a name and a category.')
  if (!Number.isFinite(s.order)) productError('ORDER_INVALID', 'Enter a valid display order.')
  if (!Number.isInteger(s.durationMinutes) || s.durationMinutes! < 30 || s.durationMinutes! > 720) productError('DURATION_INVALID', 'Set a duration from 30 minutes to 12 hours.')
  if (!s.variations.length || s.variations.some((l) => !l.name.trim() || !Number.isFinite(l.price) || l.price < serviceDeposit(s))) {
    productError('VARIATION_INVALID', `Add at least one option priced at $${serviceDeposit(s)} or more to cover the deposit.`)
  }
  if (s.variations.some((l) => !Number.isInteger(l.durationMinutes) || l.durationMinutes! < 30 || l.durationMinutes! > 720)) {
    productError('VARIATION_DURATION_INVALID', 'Set each option’s duration from 30 minutes to 12 hours.')
  }
  if (new Set(s.variations.map((l) => l.name.trim().toLowerCase())).size !== s.variations.length) {
    productError('DUPLICATE_VARIATION', 'Each option needs a different name.')
  }
}

export const save = mutation({
  args: {
    deposit: serviceFields.deposit,
    durationMinutes: v.number(),
    slug: v.string(),
    name: v.string(),
    category: v.string(),
    description: v.string(),
    image: v.string(),
    imageFileId: v.optional(v.string()),
    variations: serviceFields.variations,
    active: v.boolean(),
    order: v.number(),
    creating: v.boolean(),
  },
  handler: async (ctx, { creating, ...s }) => {
    await requireAdmin(ctx)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.slug)) productError('LINK_INVALID', 'The link must use lowercase letters, numbers and single hyphens.')
    await initialize(ctx)
    const existing = await ctx.db.query('services').withIndex('by_slug', (q) => q.eq('slug', s.slug)).unique()
    if (creating && existing) productError('DUPLICATE_SERVICE', 'An appointment with this name already exists. Edit it or choose another name.')
    if (!creating && !existing) productError('SERVICE_MISSING', 'This appointment was removed. Reload the dashboard before editing.')
    const deposit = s.deposit ?? existing?.deposit ?? 50
    validateService({ ...s, deposit })
    const data = {
      ...s,
      deposit,
      name: s.name.trim(),
      category: s.category.trim(),
      variations: s.variations.map((l) => ({ ...l, name: l.name.trim(), durationMinutes: variationDuration(l, s) })),
      updatedAt: Date.now(),
    }
    if (existing) {
      await ctx.db.patch(existing._id, data)
      if (existing.imageFileId && existing.imageFileId !== s.imageFileId) {
        await ctx.scheduler.runAfter(0, internal.imagekit.deleteFile, { fileId: existing.imageFileId })
      }
    } else {
      await ctx.db.insert('services', data)
    }
    return s.slug
  },
})

export const remove = mutation({
  args: { slug: v.string() },
  handler: async (ctx, { slug }) => {
    await requireAdmin(ctx)
    await initialize(ctx)
    const service = await ctx.db.query('services').withIndex('by_slug', (q) => q.eq('slug', slug)).unique()
    if (service) {
      await ctx.db.delete(service._id)
      if (service.imageFileId) await ctx.scheduler.runAfter(0, internal.imagekit.deleteFile, { fileId: service.imageFileId })
    }
    return null
  },
})

export const saveExtras = mutation({
  args: { extras: v.array(v.object({ name: v.string(), price: v.number() })) },
  handler: async (ctx, { extras }) => {
    await requireAdmin(ctx)
    if (extras.some((e) => !e.name.trim() || !Number.isFinite(e.price) || e.price < 0)) productError('EXTRA_INVALID', 'Every add-on needs a name and a price of $0 or more.')
    if (new Set(extras.map((e) => e.name.trim().toLowerCase())).size !== extras.length) productError('EXTRA_DUPLICATE', 'Each add-on needs a different name.')
    await initialize(ctx)
    const config = await settings(ctx)
    await ctx.db.patch(config!._id, { extras: extras.map((e) => ({ ...e, name: e.name.trim() })), updatedAt: Date.now() })
    return null
  },
})

export const saveBookingSettings = mutation({
  args: { bufferMinutes: v.number() },
  handler: async (ctx, { bufferMinutes }) => {
    await requireAdmin(ctx)
    if (!Number.isInteger(bufferMinutes) || bufferMinutes < 0 || bufferMinutes > 240) productError('BUFFER_INVALID', 'Set a buffer from 0 minutes to 4 hours.')
    await initialize(ctx)
    const config = await settings(ctx)
    await ctx.db.patch(config!._id, { bufferMinutes, updatedAt: Date.now() })
    return null
  },
})

/**
 * Adds the starter templates as hidden appointments. Their prices are
 * placeholders, so nothing becomes bookable until the owner edits and enables it.
 * Safe to repeat: existing entries are left untouched.
 */
export const loadStarter = mutation({
  args: {},
  returns: v.object({ added: v.number(), skipped: v.number() }),
  handler: async (ctx) => {
    await requireAdmin(ctx)
    await initialize(ctx)
    let added = 0
    let skipped = 0
    for (const [index, s] of starterServices.entries()) {
      const existing = await ctx.db.query('services').withIndex('by_slug', (q) => q.eq('slug', s.id)).unique()
      if (existing) { skipped++; continue }
      await ctx.db.insert('services', {
        slug: s.id,
        name: s.name,
        category: s.category,
        description: s.description,
        image: s.image,
        durationMinutes: serviceDuration(s),
        deposit: serviceDeposit(s) as 20 | 50,
        variations: s.variations.map((l) => ({ name: l.name, price: l.price!, durationMinutes: variationDuration(l, s) })),
        active: false,
        order: index * 10,
        updatedAt: Date.now(),
      })
      added++
    }
    return { added, skipped }
  },
})
