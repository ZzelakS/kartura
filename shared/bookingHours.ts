/**
 * Hours in which appointments can be booked, in Baltimore time (America/New_York).
 * Change them here and both the booking form and the server follow.
 *
 * `bookingHours` returns the earliest start and the latest finish for a date, or
 * null on closed days. The server also requires the service plus its buffer to
 * finish before the closing time.
 */
export const BOOKING_HOURS = 'Tuesday to Saturday, 11am to 7pm (Eastern time)'
export const CLOSED_DAYS_NOTE = 'Appointments are not available on Sundays and Mondays.'

export function bookingHours(date: string) {
  const day = new Date(`${date}T12:00:00Z`).getUTCDay()
  return Number.isNaN(day) || day === 0 || day === 1 ? null : { min: '11:00', max: '19:00' }
}

export function validateBookingHours(date: string, time: string) {
  const parsed = new Date(`${date}T12:00:00Z`)
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
    throw new Error('Choose a valid appointment date and time.')
  }
  const hours = bookingHours(date)
  if (!hours || time < hours.min || time > hours.max) {
    throw new Error(`Choose an appointment within our hours: ${BOOKING_HOURS}.`)
  }
}
