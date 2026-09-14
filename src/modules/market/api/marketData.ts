import { sessionFetch } from '../../../shared/api/client.ts'

export type AssetClass = string

export type MarketDataProvider = string

export type MarketInstrumentType = string

export type MarketProductForm = string

export type MarketTimeframe = string

export const marketListingStatuses = [
  'TRADING',
  'BREAK',
  'HALT',
  'DELISTED',
  'UNKNOWN',
] as const

export type MarketListingStatus = typeof marketListingStatuses[number]

export type MarketListing = {
  assetClass: AssetClass
  baseSymbol: string | null
  currency: string | null
  dataProvider: MarketDataProvider
  displayName: string
  exchange: string
  id: string
  instrumentType: MarketInstrumentType
  market: string | null
  marketType: string
  productForm: MarketProductForm
  quoteSymbol: string | null
  status: MarketListingStatus
  symbol: string
  supportedTimeframes: MarketTimeframe[]
  tradingSupported: boolean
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
  market: string | null
  productForm: MarketProductForm
}

export type MarketCatalog = {
  assetClasses: MarketCatalogAssetClass[]
  defaultListingId: string | null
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

export type MarketLatestCandleRequest = {
  endTime?: number
  limit: number
  listingId: string
  timeframe: MarketTimeframe
}

export type MarketCandleResponse = {
  assetClass: AssetClass
  candles: MarketCandle[]
  dataProvider: MarketDataProvider
  exchange: string
  instrumentType: MarketInstrumentType
  listingId: string
  market: string | null
  symbol: string
  timeframe: MarketTimeframe
}

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''

export async function fetchMarketCatalog(): Promise<MarketCatalog> {
  const response = await sessionFetch(`${apiBaseUrl}/api/v1/market/catalog`)

  if (!response.ok) {
    throw new Error('Failed to load market catalog')
  }

  return parseMarketCatalog(await response.json())
}

export function parseMarketCatalog(value: unknown): MarketCatalog {
  const catalog = asRecord(value)

  if (!catalog) {
    throw new Error('Invalid market catalog')
  }

  return {
    assetClasses: readArray(catalog.assetClasses).flatMap((item) => {
      const record = asRecord(item)
      const id = readString(record?.id)
      const label = readString(record?.label)
      return id && label ? [{ id, label }] : []
    }),
    exchanges: readArray(catalog.exchanges).flatMap((item) => {
      const record = asRecord(item)
      const id = readString(record?.id)
      const label = readString(record?.label)
      return id && label
        ? [{ assetClasses: readStringArray(record?.assetClasses), id, label }]
        : []
    }),
    defaultListingId: readString(catalog.defaultListingId),
    instrumentTypes: readArray(catalog.instrumentTypes).flatMap((item) => {
      const record = asRecord(item)
      const id = readString(record?.id)
      const label = readString(record?.label)
      const assetClass = readString(record?.assetClass)
      const exchange = readString(record?.exchange)
      const productForm = readString(record?.productForm)
      const market = readString(record?.market)

      return id && label && assetClass && exchange && productForm
        ? [{ assetClass, exchange, id, label, market, productForm }]
        : []
    }),
    symbols: readArray(catalog.symbols).flatMap(readMarketListing),
  }
}

function readMarketListing(value: unknown): MarketListing[] {
  const listing = asRecord(value)

  if (!listing) {
    return []
  }

  const id = readString(listing.id)
  const assetClass = readString(listing.assetClass)
  const exchange = readString(listing.exchange)
  const instrumentType = readString(listing.instrumentType)
  const productForm = readString(listing.productForm)
  const marketType = readString(listing.marketType)
  const market = readString(listing.market)
  const symbol = readString(listing.symbol)
  const displayName = readString(listing.displayName)
  const dataProvider = readString(listing.dataProvider)
  const supportedTimeframes = readStringArray(listing.supportedTimeframes)
  const status = readMarketListingStatus(listing.status)
  const tradingSupported = readBoolean(listing.tradingSupported)

  if (
    !id
    || !assetClass
    || !exchange
    || !instrumentType
    || !productForm
    || !marketType
    || !symbol
    || !displayName
    || !dataProvider
    || tradingSupported === null
    || supportedTimeframes.length === 0
  ) {
    return []
  }

  return [{
    assetClass,
    baseSymbol: readString(listing.baseSymbol),
    currency: readString(listing.currency),
    dataProvider,
    displayName,
    exchange,
    id,
    instrumentType,
    market,
    marketType,
    productForm,
    quoteSymbol: readString(listing.quoteSymbol),
    status,
    symbol,
    supportedTimeframes,
    tradingSupported,
  }]
}

export async function fetchMarketCandles(
  request: MarketCandleRequest,
  options: { signal?: AbortSignal } = {},
): Promise<MarketCandleResponse> {
  const params = new URLSearchParams({
    endTime: String(request.endTime),
    listingId: request.listingId,
    startTime: String(request.startTime),
    timeframe: request.timeframe,
  })

  const response = await sessionFetch(`${apiBaseUrl}/api/v1/market/candles?${params.toString()}`, {
    signal: options.signal,
  })

  if (!response.ok) {
    throw new Error('Failed to load market candles')
  }

  return (await response.json()) as MarketCandleResponse
}

export async function fetchLatestMarketCandles(
  request: MarketLatestCandleRequest,
  options: { signal?: AbortSignal } = {},
): Promise<MarketCandleResponse> {
  const params = new URLSearchParams({
    limit: String(request.limit),
    listingId: request.listingId,
    timeframe: request.timeframe,
  })

  if (request.endTime !== undefined) {
    params.set('endTime', String(request.endTime))
  }

  const response = await sessionFetch(`${apiBaseUrl}/api/v1/market/candles/latest?${params.toString()}`, {
    signal: options.signal,
  })

  if (!response.ok) {
    throw new Error('Failed to load latest market candles')
  }

  return (await response.json()) as MarketCandleResponse
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function readArray(value: unknown) {
  return Array.isArray(value) ? value : []
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

function readBoolean(value: unknown) {
  return typeof value === 'boolean' ? value : null
}

function readMarketListingStatus(value: unknown): MarketListingStatus {
  return typeof value === 'string' && marketListingStatuses.includes(value as MarketListingStatus)
    ? value as MarketListingStatus
    : 'UNKNOWN'
}

function readStringArray(value: unknown) {
  return readArray(value).filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}
