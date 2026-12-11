/**
 * Shown from the booking form and the footer. This is a starting draft written
 * for the new site: the owner should read it and change anything that does not
 * match how the business actually works.
 */
export const policySections: { title: string; body: string[] }[] = [
  {
    title: 'Appointments and deposits',
    body: [
      'A deposit of $20 or $50 (shown when you book) holds your time and is deducted from your total. The balance is paid at your appointment.',
      'Appointments are available Tuesday to Saturday, 11am to 7pm, Baltimore time (Eastern). Your time is reserved once the deposit has been paid.',
      'Please arrive on time. If we have not heard from you 15 minutes after your start time, we may need to release the appointment.',
    ],
  },
  {
    title: 'Changing or cancelling',
    body: [
      'Message us at least 24 hours before your appointment to move it. Your deposit transfers to the new time at no charge.',
      'Deposits are not refundable when an appointment is cancelled with less than 24 hours’ notice or missed.',
    ],
  },
  {
    title: 'Fragrance Bar and events',
    body: [
      'For the Fragrance Bar, the deposit secures your date. We will confirm your guest count, venue access and setup time with you after booking.',
    ],
  },
  {
    title: 'Orders, delivery and pickup',
    body: [
      'Delivery is a flat $10 per order. Local pickup in Baltimore is free, and we will message you when your order is ready.',
      'Fragrance is personal, so opened bottles cannot be returned. If something arrives damaged or is not what you ordered, contact us within 7 days of delivery and we will put it right.',
    ],
  },
  {
    title: 'Your information',
    body: ['We use your details only to take payment, prepare your order or appointment, and contact you about it.'],
  },
]
