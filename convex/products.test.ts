/// <reference types="vite/client" />
import { afterEach, expect, test, vi } from 'vitest'
import { ConvexError } from 'convex/values'
import { convexTest } from 'convex-test'
import schema from './schema'
import { api } from './_generated/api'
import { readableProductError } from '../shared/productErrors'
import { fromPrice, unitPrice } from '../shared/pricing'

const modules = import.meta.glob('./**/*.ts')
const product = {
  slug: 'test-perfume', name: 'Test perfume', tag: '', subtitle: 'Amber and woods', price: 80, image: '/main.jpg',
  images: [{ url: '/extra.jpg', fileId: 'extra-id' }], category: 'perfumes' as const, family: 'Amber', detail: '', specs: [], active: true, order: 1,
}
afterEach(() => vi.unstubAllEnvs())
async function admin() {
  const t = convexTest(schema, modules)
  const id = await t.run((ctx) => ctx.db.insert('users', { email: 'admin@example.com' }))
  vi.stubEnv('ADMIN_EMAILS', 'admin@example.com')
  return { t, client: t.withIdentity({ subject: `${id}|session` }) }
}

test('admin saves and edits multiple extra images', async () => {
  const { t, client } = await admin()
  await client.mutation(api.products.save, product)
  await client.mutation(api.products.save, { ...product, images: [...product.images, { url: '/second.jpg', fileId: 'second-id' }] })
  const saved = (await t.run((ctx) => ctx.db.query('products').take(1)))[0]
  expect(saved.images).toHaveLength(2)
  expect(saved.images?.[1].url).toBe('/second.jpg')
})

test('perfume sizes carry their own prices and the listing price is the cheapest size', async () => {
  const { t, client } = await admin()
  const options = [{ name: '15 ml', price: 45 }, { name: '50 ml', price: 90, salePrice: 80 }, { name: '100 ml', price: 150 }]
  await client.mutation(api.products.save, { ...product, price: 999, salePrice: 5, options })
  const [saved] = await t.query(api.products.listPublic)
  expect(saved.price).toBe(45)
  expect(saved.salePrice).toBeUndefined()
  expect(unitPrice(saved, '15 ml')).toBe(45)
  expect(unitPrice(saved, '50 ml')).toBe(80)
  expect(unitPrice(saved, '100 ml')).toBe(150)
  expect(() => unitPrice(saved, 'nope')).toThrow('valid option')
  expect(fromPrice(saved)).toMatchObject({ amount: 45, varies: true, onSale: true })
  await expect(client.mutation(api.products.save, { ...product, options: [{ name: '50 ml', price: 90 }, { name: '50 ML', price: 95 }] })).rejects.toThrow('different name')
  await expect(client.mutation(api.products.save, { ...product, options: [{ name: '50 ml', price: 90, salePrice: 95 }] })).rejects.toThrow('sale price')
})

test('coming-soon pieces can be saved without a price or photo, but live ones cannot', async () => {
  const { t, client } = await admin()
  await client.mutation(api.products.save, { ...product, slug: 'soon', price: 0, image: '', images: [], comingSoon: true })
  expect((await t.query(api.products.listPublic))[0]).toMatchObject({ id: 'soon', comingSoon: true, price: 0 })
  await expect(client.mutation(api.products.save, { ...product, slug: 'live', image: '', images: [] })).rejects.toThrow('main photo')
  await expect(client.mutation(api.products.save, { ...product, slug: 'free', price: 0 })).rejects.toThrow('greater than $0')
})

test('drafts stay out of the storefront and only admins can list them', async () => {
  const { t, client } = await admin()
  await client.mutation(api.products.save, { ...product, active: false })
  expect(await t.query(api.products.listPublic)).toEqual([])
  expect(await client.query(api.products.listAll)).toHaveLength(1)
  expect(await t.query(api.products.listAll)).toEqual([])
  const other = await t.run((ctx) => ctx.db.insert('users', { email: 'someone@example.com' }))
  expect(await t.withIdentity({ subject: `${other}|session` }).query(api.products.listAll)).toEqual([])
})

test('the starter catalogue loads once as hidden coming-soon drafts', async () => {
  const { t, client } = await admin()
  const drafts = [
    { ...product, slug: 'a', price: 0, image: '', images: undefined, comingSoon: true, active: false },
    { ...product, slug: 'b', price: 0, image: '', images: undefined, comingSoon: true, active: false },
  ]
  expect(await client.mutation(api.products.seedMany, { products: drafts })).toBe(2)
  expect(await client.mutation(api.products.seedMany, { products: drafts })).toBe(0)
  expect(await t.query(api.products.listPublic)).toEqual([])
})

test('invalid price returns a readable structured error', async () => {
  const { client } = await admin()
  try {
    await client.mutation(api.products.save, { ...product, price: 0 })
    throw new Error('Expected validation error')
  } catch (error) {
    expect(readableProductError(error)).toBe('Enter a price greater than $0.')
  }
})

test('missing admin allowlist is explained without a deployment command', async () => {
  const { client } = await admin()
  vi.stubEnv('ADMIN_EMAILS', '')
  await expect(client.mutation(api.products.save, product)).rejects.toThrow('Editing has not been enabled')
})

test('error formatting keeps known causes and omits raw server traces', () => {
  expect(readableProductError(new ConvexError({ code: 'IMAGE_REQUIRED', message: 'Add the main photo.' }))).toBe('Add the main photo.')
  expect(readableProductError(new Error('Failed to fetch'))).toContain('internet connection')
  expect(readableProductError(new Error('ArgumentValidationError extra field'))).toContain('different formats')
  const error = readableProductError(new Error('[Request ID: abc123] Server Error\n at products.ts:12'))
  expect(error).toContain('abc123')
  expect(error).not.toContain('products.ts')
})
