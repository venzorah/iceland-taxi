import type { PublishedListing, CatalogueService } from './listings'
export async function fetchPublishedCatalogue(signal?: AbortSignal, transport: typeof fetch = fetch): Promise<{listings:PublishedListing[];services:CatalogueService[]}> {
  const response = await transport('/api/listings', { signal, cache: 'no-store' })
  if (!response.ok) throw new Error('LISTINGS_UNAVAILABLE')
  const data = await response.json().catch(() => null)
  if (!data?.ok || !Array.isArray(data.listings)) throw new Error('LISTINGS_UNAVAILABLE')
  return {listings:data.listings,services:Array.isArray(data.services)?data.services:[]}
}

export async function fetchPublishedListings(signal?:AbortSignal,transport:typeof fetch=fetch):Promise<PublishedListing[]> { return (await fetchPublishedCatalogue(signal,transport)).listings }
