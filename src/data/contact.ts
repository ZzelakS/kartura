/**
 * Contact details used across the site. The WhatsApp number can be set without
 * touching code: add VITE_WHATSAPP_NUMBER (digits only, with country code) to
 * .env.local or the Vercel project settings.
 */
const whatsappNumber = (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, '') || '14105550142'

export const house = {
  name: 'Karturah',
  tagline: 'Made to resonate.',
  email: 'simisolashitta@yahoo.com',
  city: 'Baltimore, Maryland',
  hours: 'Tuesday to Saturday, 11am to 7pm',
  instagram: 'https://instagram.com/karturahofficial',
  instagramHandle: '@karturahofficial',
  site: 'karturah.com',
}

export const whatsappLink = (topic?: string) =>
  `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(topic ? `Hi Karturah, I have a question about ${topic}.` : 'Hi Karturah, I have a question.')}`

export const credit = { label: 'Lamar', href: 'https://simon-portfolio-yd81.vercel.app' }
