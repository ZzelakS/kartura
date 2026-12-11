/** Flat delivery fee added once per product order. Pickup is free. */
export const PRODUCT_SHIPPING_FEE = 10

export interface PricedOption { name: string; price: number; salePrice?: number }
export interface Priced { price: number; salePrice?: number; options?: PricedOption[] }

type Flat = { price: number; salePrice?: number }

export function isOnSale(p: Flat): boolean {
  return typeof p.salePrice === 'number' && p.salePrice > 0 && p.salePrice < p.price
}

export function effectivePrice(p: Flat): number {
  return isOnSale(p) ? (p.salePrice as number) : p.price
}

/** The option a shopper picked, or undefined when the product has none. */
export function optionFor(p: Priced, name?: string): PricedOption | undefined {
  return p.options?.find((option) => option.name === name)
}

/**
 * What one unit costs. Products with options (a perfume's 15 / 50 / 100 ml, say)
 * are priced by the chosen option; everything else by its own price.
 */
export function unitPrice(p: Priced, optionName?: string): number {
  if (p.options?.length) {
    const option = optionFor(p, optionName)
    if (!option) throw new Error('Choose a valid option.')
    return effectivePrice(option)
  }
  return effectivePrice(p)
}

/** For listings: the lowest price a shopper can pay, and whether prices vary. */
export function fromPrice(p: Priced): { amount: number; was?: number; varies: boolean; onSale: boolean } {
  if (p.options?.length) {
    const effective = p.options.map(effectivePrice)
    const amount = Math.min(...effective)
    const cheapest = p.options.find((option) => effectivePrice(option) === amount)!
    return {
      amount,
      was: isOnSale(cheapest) ? cheapest.price : undefined,
      varies: new Set(effective).size > 1,
      onSale: p.options.some(isOnSale),
    }
  }
  return { amount: effectivePrice(p), was: isOnSale(p) ? p.price : undefined, varies: false, onSale: isOnSale(p) }
}
