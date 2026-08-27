import type { MarketCatalog } from '../../lib/api/marketData'

export function getInitialMarketListing(catalog: MarketCatalog, requestedListingId: string | null) {
  return catalog.symbols.find((listing) => listing.id === requestedListingId)
    ?? catalog.symbols.find((listing) => listing.id === catalog.defaultListingId)
    ?? catalog.symbols[0]
}
