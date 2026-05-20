export type AssetClass = 'crypto' | 'equity' | 'etf' | 'forex' | 'index'

export type MarketDataProvider = 'binance'

export type MarketInstrumentType = 'coinm_perpetual' | 'common_stock' | 'perpetual' | 'spot'

export type MarketTimeframe = '5m' | '15m' | '30m' | '1h' | '2h' | '4h' | '6h' | '8h' | '12h' | '1d' | '3d' | '1w'

export type MarketListing = {
  assetClass: AssetClass
  baseSymbol: string
  dataProvider: MarketDataProvider
  displayName: string
  exchange: string
  id: string
  instrumentType: MarketInstrumentType
  market: string
  quoteSymbol?: string
  symbol: string
  supportedTimeframes: MarketTimeframe[]
}

export type MarketCatalogAssetClass = {
  id: AssetClass
  label: string
}

export type MarketCatalogExchange = {
  assetClasses: AssetClass[]
  id: string
  label: string
}

export type MarketCatalogInstrumentType = {
  assetClass: AssetClass
  exchange: string
  id: MarketInstrumentType
  label: string
  market: string
}

export type MarketCatalog = {
  assetClasses: MarketCatalogAssetClass[]
  exchanges: MarketCatalogExchange[]
  instrumentTypes: MarketCatalogInstrumentType[]
  symbols: MarketListing[]
}

export type MarketCandle = {
  close: number
  high: number
  low: number
  open: number
  time: number
  volume: number
}

export type MarketCandleRequest = {
  endTime: number
  listingId: string
  startTime: number
  timeframe: MarketTimeframe
}

export type MarketCandleResponse = {
  assetClass: AssetClass
  candles: MarketCandle[]
  dataProvider: MarketDataProvider
  exchange: string
  instrumentType: MarketInstrumentType
  listingId: string
  market: string
  symbol: string
  timeframe: MarketTimeframe
}

export const timeframeStepSeconds: Record<MarketTimeframe, number> = {
  '5m': 5 * 60,
  '15m': 15 * 60,
  '30m': 30 * 60,
  '1h': 60 * 60,
  '2h': 2 * 60 * 60,
  '4h': 4 * 60 * 60,
  '6h': 6 * 60 * 60,
  '8h': 8 * 60 * 60,
  '12h': 12 * 60 * 60,
  '1d': 24 * 60 * 60,
  '3d': 3 * 24 * 60 * 60,
  '1w': 7 * 24 * 60 * 60,
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''

export async function fetchMarketCatalog(): Promise<MarketCatalog> {
  const response = await fetch(`${apiBaseUrl}/api/v1/market/catalog`)

  if (!response.ok) {
    throw new Error('Failed to load market catalog')
  }

  return (await response.json()) as MarketCatalog
}

export async function fetchMarketCandles(request: MarketCandleRequest): Promise<MarketCandleResponse> {
  const params = new URLSearchParams({
    endTime: String(request.endTime),
    listingId: request.listingId,
    startTime: String(request.startTime),
    timeframe: request.timeframe,
  })

  const response = await fetch(`${apiBaseUrl}/api/v1/market/candles?${params.toString()}`)

  if (!response.ok) {
    throw new Error('Failed to load market candles')
  }

  return (await response.json()) as MarketCandleResponse
}
