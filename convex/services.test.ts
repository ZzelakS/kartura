/// <reference types="vite/client" />
import { afterEach, expect, test, vi } from 'vitest'
import { convexTest } from 'convex-test'
import schema from './schema'
import { api } from './_generated/api'
import { starterServices } from '../shared/services'

const modules = import.meta.glob('./**/*.ts')
afterEach(() => vi.unstubAllEnvs())

async function admin() {
  const t = convexTest(schema, modules)
  const id = await t.run((ctx) => ctx.db.insert('users', { email: 'admin@example.com' }))
  vi.stubEnv('ADMIN_EMAILS', 'admin@example.com')
  return { t, client: t.withIdentity({ subject: `${id}|session` }) }
}

const service = {
  slug: 'bag-consult', name: 'Bag consultation', category: 'Consultations', description: 'Plan a custom bag.', image: '/bag.jpg',
  variations: [{ name: 'Thirty minutes', price: 40, durationMinutes: 30 }], durationMinutes: 30, active: true, order: 5, creating: true,
}

test('nothing is bookable until appointments are created: the public catalogue starts empty', async () => {
  const { t, client } = await admin()
  expect((await t.query(api.services.listPublic)).services).toEqual([])
  expect((await client.query(api.services.listAll)).services).toEqual([])
})

test('starter appointments load as hidden drafts, once, and stay hidden until switched on', async () => {
  const { t, client } = await admin()
  expect(await client.mutation(api.services.loadStarter, {})).toEqual({ added: starterServices.length, skipped: 0 })
  expect(await client.mutation(api.services.loadStarter, {})).toEqual({ added: 0, skipped: starterServices.length })
  expect((await t.query(api.services.listPublic)).services).toEqual([])
  const all = await client.query(api.services.listAll)
  expect(all.services).toHaveLength(starterServices.length)
  expect(all.services.every((s) => s.active === false)).toBe(true)

  const first = all.services[0]
  await client.mutation(api.services.save, {
    slug: first.id, name: first.name, category: first.category, description: first.description, image: '', durationMinutes: first.durationMinutes,
    variations: first.variations, deposit: 20, active: true, order: first.order, creating: false,
  })
  expect((await t.query(api.services.listPublic)).services.map((s) => s.id)).toEqual([first.id])
})

test('services can be created, edited and removed; deposits must be covered and options unique', async () => {
  const { t, client } = await admin()
  await client.mutation(api.services.save, { ...service, deposit: 20 })
  await client.mutation(api.services.save, { ...service, name: 'Bag design consultation', creating: false })
  const listed = (await t.query(api.services.listPublic)).services[0]
  expect(listed).toMatchObject({ name: 'Bag design consultation', deposit: 20 })
  await expect(client.mutation(api.services.save, { ...service, creating: true })).rejects.toThrow('already exists')
  await expect(client.mutation(api.services.save, { ...service, creating: false, deposit: 50 })).rejects.toThrow('cover the deposit')
  await expect(client.mutation(api.services.save, { ...service, creating: false, variations: [{ name: 'Half', price: 40, durationMinutes: 30 }, { name: 'half', price: 50, durationMinutes: 30 }] })).rejects.toThrow('different name')
  await expect(client.mutation(api.services.save, { ...service, slug: 'Bad Slug', creating: true })).rejects.toThrow('lowercase')
  await client.mutation(api.services.remove, { slug: service.slug })
  expect((await t.query(api.services.listPublic)).services).toEqual([])
})

test('add-ons and buffer settings are validated', async () => {
  const { t, client } = await admin()
  await client.mutation(api.services.saveExtras, { extras: [{ name: 'Gift wrapping', price: 10 }] })
  await client.mutation(api.services.saveBookingSettings, { bufferMinutes: 30 })
  expect(await t.query(api.services.listPublic)).toMatchObject({ extras: [{ name: 'Gift wrapping', price: 10 }], bufferMinutes: 30 })
  await expect(client.mutation(api.services.saveExtras, { extras: [{ name: 'A', price: 1 }, { name: 'a', price: 2 }] })).rejects.toThrow('different name')
  await expect(client.mutation(api.services.saveBookingSettings, { bufferMinutes: 999 })).rejects.toThrow('buffer')
})

test('service and appointment management require approved admin access', async () => {
  const t = convexTest(schema, modules)
  await expect(t.query(api.services.listAll)).rejects.toThrow('sign-in')
  await expect(t.mutation(api.services.save, service)).rejects.toThrow('sign-in')
  await expect(t.mutation(api.services.loadStarter, {})).rejects.toThrow('sign-in')
  await expect(t.query(api.appointments.list, { paginationOpts: { numItems: 25, cursor: null } })).rejects.toThrow('sign-in')
})

test('appointment amendments keep the original booking, payment status and deposit', async () => {
  const { t, client } = await admin()
  const payload = { customer: { billing: { firstName: 'Jane', lastName: 'Doe' }, email: 'jane@example.com', phone: '555' }, booking: { serviceId: 'fragrance-bar', variation: 'Up to 30 guests', extras: [], date: '2099-01-06', time: '12:00', notes: '' }, serviceTotal: 500 }
  const id = await t.run((ctx) => ctx.db.insert('paymentRecords', { requestId: 'booking', kind: 'booking', status: 'paid', amount: 50, payload: JSON.stringify(payload), updatedAt: Date.now() }))
  await client.mutation(api.appointments.update, { id, date: '2099-01-07', time: '13:00', status: 'cancelled', notes: 'Client requested cancellation.' })
  const record = await t.run((ctx) => ctx.db.get(id))
  expect(record).toMatchObject({ amount: 50, status: 'paid', appointmentDate: '2099-01-07', appointmentTime: '13:00', appointmentStatus: 'cancelled' })
  expect(JSON.parse(record!.payload).booking).toMatchObject({ date: '2099-01-06', time: '12:00' })
  await expect(client.mutation(api.appointments.update, { id, date: '2099-01-11', time: '12:00', status: 'confirmed', notes: '' })).rejects.toThrow('within our hours')
})

test('incomplete and malformed historical bookings remain visible without breaking the list', async () => {
  const { t, client } = await admin()
  const payloads = ['not-json', '{}', 'null', JSON.stringify({ booking: { serviceId: 'old-style' } })]
  for (const [i, payload] of payloads.entries()) await t.run((ctx) => ctx.db.insert('paymentRecords', { requestId: `old-${i}`, kind: 'booking', status: 'paid', amount: 50, payload, updatedAt: Date.now() }))
  const list = await client.query(api.appointments.list, { paginationOpts: { numItems: 25, cursor: null } })
  expect(list.page).toHaveLength(4)
  expect(list.page.every((row) => row.needsReview)).toBe(true)
  expect(list.page.every((row) => typeof row.customer.billing.firstName === 'string')).toBe(true)
  const originals = await t.run((ctx) => ctx.db.query('paymentRecords').collect())
  expect(originals.map((record) => record.payload)).toEqual(payloads)
})
