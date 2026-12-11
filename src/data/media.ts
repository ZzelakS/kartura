/**
 * Every photograph on the site, listed once. Each file is used in exactly one
 * place; scripts/check-media.mjs fails the build if one is ever referenced twice.
 */
export interface Photo { src: string; width: number; height: number; alt: string }
export interface Film { film: string; poster: string; width: number; height: number; alt: string }

export const hero: Photo = { src: '/images/hero-bottle.webp', width: 1024, height: 1536, alt: 'A Karturah perfume bottle with a gold cap and a black and gold label' }
export const fragranceBar: Photo = { src: '/images/fragrance-bar.webp', width: 1200, height: 1600, alt: 'The Karturah Fragrance Bar set up in an event hall, with a banner and a rack of fragrance dispensers' }
export const favors: Photo = { src: '/images/favors.webp', width: 1200, height: 1600, alt: 'Rows of peach favor bags tied with thank-you cards on a long table' }
export const portrait: Photo = { src: '/images/portrait.webp', width: 1086, height: 1448, alt: 'A woman in a champagne satin blouse holding a Karturah bottle' }

/** The gallery on the home page: nine photographs and two short films. */
export const moments: (Photo | Film)[] = [
  { src: '/images/moment-guests.webp', width: 1200, height: 1600, alt: 'Guests choosing a fragrance at the bar' },
  { src: '/images/moment-navy.webp', width: 1086, height: 1448, alt: 'A Karturah bottle with a navy label resting on peach silk' },
  { film: '/films/setup.mp4', poster: '/films/setup-poster.webp', width: 480, height: 640, alt: 'The Fragrance Bar being set up in the hall' },
  { src: '/images/moment-card.webp', width: 941, height: 1672, alt: 'A hand holding two fragrance vials beside a thank-you card' },
  { src: '/images/moment-row.webp', width: 1400, height: 1050, alt: 'A row of personalised bottles on a wooden table' },
  { src: '/images/moment-bundle.webp', width: 1200, height: 1200, alt: 'A wicker basket holding three Karturah bottles' },
  { src: '/images/moment-gold.webp', width: 1200, height: 1600, alt: 'A hand holding a gold-capped bottle with a monogram' },
  { film: '/films/boxes.mp4', poster: '/films/boxes-poster.webp', width: 480, height: 854, alt: 'Boxed bottles laid out and ready for guests' },
  { src: '/images/moment-basket.webp', width: 768, height: 1024, alt: 'A basket of favor bags tied with a gold bow' },
  { src: '/images/moment-bottle.webp', width: 1087, height: 1447, alt: 'A personalised bottle of golden fragrance in front of favor bags' },
  { src: '/images/moment-favors.webp', width: 1200, height: 1200, alt: 'Fragrance favors with a thank-you card and two vials' },
]

export const isFilm = (item: Photo | Film): item is Film => 'film' in item
