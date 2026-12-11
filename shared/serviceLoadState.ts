import type { Extra, Service } from './services'

export interface ServiceCatalog { services: Service[]; extras: Extra[]; bufferMinutes?: number }
export interface ServiceLoadState extends ServiceCatalog { loading: boolean; error: string | null }

export function serviceLoadState(result: ServiceCatalog | Error | undefined): ServiceLoadState {
  if (result instanceof Error) {
    return { services: [], extras: [], bufferMinutes: 60, loading: false, error: 'Booking is temporarily unavailable. Please message us or try again shortly.' }
  }
  if (result === undefined) return { services: [], extras: [], loading: true, error: null }
  return { ...result, loading: false, error: null }
}
