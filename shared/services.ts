export interface Variation { name: string; price: number | null; durationMinutes?: number }

export interface Service {
  /** Deposit paid at booking, deducted from the total. Either $20 or $50. */
  deposit?: number
  /** Appointment length in minutes. Falls back to two hours. */
  durationMinutes?: number
  id: string
  name: string
  category: string
  description: string
  image: string
  variations: Variation[]
}

export const DEFAULT_SERVICE_DURATION_MINUTES = 2 * 60

const validDuration = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 30 && value <= 12 * 60

export function serviceDuration(service?: Pick<Service, 'durationMinutes'>): number {
  return validDuration(service?.durationMinutes) ? service!.durationMinutes! : DEFAULT_SERVICE_DURATION_MINUTES
}

export function variationDuration(variation?: Pick<Variation, 'durationMinutes'>, service?: Pick<Service, 'durationMinutes'>): number {
  return validDuration(variation?.durationMinutes) ? variation!.durationMinutes! : serviceDuration(service)
}

export function serviceDeposit(service?: Pick<Service, 'deposit'>): number {
  return service?.deposit === 20 ? 20 : 50
}

export interface Extra { name: string; price: number }

/**
 * Templates for Admin > Appointments > Load starter appointments. They are
 * written to the database as hidden, because the prices below are placeholders
 * to replace before anything goes live. Nothing here is ever shown to customers
 * straight from this file.
 */
export const starterServices: Service[] = [
  {
    id: 'scent-consultation',
    name: 'Scent consultation',
    category: 'Consultations',
    description: 'A one-to-one session to find the fragrance that feels like you.',
    image: '',
    deposit: 20,
    durationMinutes: 60,
    variations: [{ name: 'One hour', price: 60, durationMinutes: 60 }],
  },
  {
    id: 'fragrance-bar',
    name: 'Fragrance Bar',
    category: 'Events',
    description: 'The Karturah Fragrance Bar at your celebration. Six scents to try, a scent menu and signage, one personalised bottle per guest, with setup, hosting and breakdown included.',
    image: '',
    deposit: 50,
    durationMinutes: 180,
    variations: [
      { name: 'Up to 30 guests', price: 500, durationMinutes: 180 },
      { name: 'Up to 60 guests', price: 800, durationMinutes: 180 },
      { name: 'Up to 100 guests', price: 1200, durationMinutes: 180 },
    ],
  },
  {
    id: 'custom-favors',
    name: 'Custom favors consultation',
    category: 'Consultations',
    description: 'Plan mini vials and monogrammed bottles for your celebration, personalised with your name and date.',
    image: '',
    deposit: 20,
    durationMinutes: 30,
    variations: [{ name: 'Thirty minutes', price: 30, durationMinutes: 30 }],
  },
]
