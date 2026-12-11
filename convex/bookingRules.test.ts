/// <reference types="vite/client" />
import { expect, test } from 'vitest'
import { validateBookingHours } from '../shared/bookingHours'
import { validateBooking } from '../shared/booking'
import { serviceDeposit, starterServices } from '../shared/services'

// 2099-01-04 Sunday, 05 Monday, 06 Tuesday ... 10 Saturday, 11 Sunday.
const catalog = { services: starterServices, extras: [{ name: 'Gift wrapping', price: 10 }] }
const consult = starterServices[0]
const bar = starterServices[1]
const base = { serviceId: consult.id, variation: consult.variations[0].name, extras: [], date: '2099-01-06', time: '11:00', notes: '', policyAccepted: true }

test('Tuesday to Saturday are open 11:00 to 19:00; Sunday and Monday are closed', () => {
  for (const day of ['2099-01-06', '2099-01-07', '2099-01-08', '2099-01-09', '2099-01-10']) {
    for (const time of ['11:00', '15:30', '19:00']) expect(() => validateBookingHours(day, time)).not.toThrow()
    for (const time of ['00:00', '10:59', '19:01', '23:59']) expect(() => validateBookingHours(day, time)).toThrow('within our hours')
  }
  for (const day of ['2099-01-04', '2099-01-05', '2099-01-11']) expect(() => validateBookingHours(day, '12:00')).toThrow('within our hours')
  for (const date of ['2099-02-30', 'invalid', '2099-13-01']) expect(() => validateBookingHours(date, '12:00')).toThrow('valid appointment')
})

test('totals, deposits and durations come from the server-side catalogue', () => {
  const one = validateBooking(base, new Date('2098-12-01T12:00:00Z'), catalog)
  expect(one).toMatchObject({ total: 60, deposit: 20, durationMinutes: 60, serviceName: 'Scent consultation' })
  const event = validateBooking({ ...base, serviceId: bar.id, variation: 'Up to 60 guests', extras: ['Gift wrapping'] }, new Date('2098-12-01T12:00:00Z'), catalog)
  expect(event).toMatchObject({ total: 810, deposit: 50, durationMinutes: 180 })
  expect(serviceDeposit(bar)).toBe(50)
  expect(serviceDeposit(consult)).toBe(20)
})

test('unknown services, variations, add-ons and unaccepted policies are rejected', () => {
  const now = new Date('2098-12-01T12:00:00Z')
  for (const patch of [{ serviceId: 'nope' }, { variation: 'Nope' }, { extras: ['Fake'] }, { extras: ['Gift wrapping', 'Gift wrapping'] }, { policyAccepted: false }, { notes: 'x'.repeat(1001) }]) {
    expect(() => validateBooking({ ...base, ...patch }, now, catalog)).toThrow()
  }
  expect(() => validateBooking(base, now)).toThrow('valid appointment')
})

test('past times are rejected using Baltimore time', () => {
  expect(() => validateBooking({ ...base, date: '2099-01-06', time: '11:00' }, new Date('2099-01-06T16:30:00Z'), catalog)).toThrow('future')
  expect(() => validateBooking({ ...base, date: '2099-01-06', time: '11:00' }, new Date('2099-01-06T15:30:00Z'), catalog)).not.toThrow()
})
