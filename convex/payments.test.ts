import { expect, test } from 'vitest'
import { validateBooking } from '../shared/booking'
import { parseCustomer } from '../shared/checkout'
import { starterServices } from '../shared/services'

const address = { firstName: 'Jane', lastName: 'Doe', company: '', address: '10 Main St', address2: '', city: 'Baltimore', state: 'MD', zip: '21201', country: 'US' }
const catalog = { services: starterServices, extras: [{ name: 'Gift wrapping', price: 10 }] }
const booking = { serviceId: 'fragrance-bar', variation: 'Up to 30 guests', extras: ['Gift wrapping'], date: '2099-10-20', time: '12:00', notes: '', policyAccepted: true }

test('customer address limits are enforced', () => {
  expect(() => parseCustomer({ email: 'jane@example.com', phone: '5550100200', billing: { ...address, address: 'A'.repeat(60), address2: 'Suite 1' }, shipping: address })).toThrow()
  expect(parseCustomer({ email: 'jane@example.com', phone: '5550100200', billing: address, shipping: address }).email).toBe('jane@example.com')
})

test('appointment checks reject past dates, unaccepted policy and bad add-ons', () => {
  expect(() => validateBooking(booking, new Date('2098-01-01'), catalog)).not.toThrow()
  for (const patch of [{ date: '2020-01-01' }, { policyAccepted: false }, { extras: ['Gift wrapping', 'Gift wrapping'] }, { extras: ['fake'] }, { variation: 'Thigh length' }]) {
    expect(() => validateBooking({ ...booking, ...patch }, new Date('2098-01-01'), catalog)).toThrow()
  }
})
