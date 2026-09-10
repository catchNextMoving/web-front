import {
  asRecord,
  readNumber,
  readOptionalTimestamp,
  readString,
  readTimestamp,
} from './searchResponseParsing.ts'

export type ChartSearchResultSet = {
  chartPreviewLimit: number
  resultCount: number
  results: ChartSearchResult[]
  status: string | null
}

export type CandidateListing = {
  assetClass: string | null
  currency: string | null
  dataProvider: string | null
  displayName: string | null
  exchange: string | null
  instrumentType: string | null
  listingId: string
  marketType: string | null
  productForm: string | null
  symbol: string
}

export type ChartSearchResult = {
  candidateListing: CandidateListing
  chartTarget: ChartTarget
  rank: number
  similarityScore: number
}

export type ChartTarget = {
  endTime: number
  highlightEndTime?: number
  highlightStartTime?: number
  listingId: string
  startTime: number
  timeframe: string
}

export function readResultSet(contentJson: Record<string, unknown>): ChartSearchResultSet | null {
  const resultSet = asRecord(contentJson.resultSet)
    ?? asRecord(contentJson.searchResults)
    ?? (Array.isArray(contentJson.results) ? contentJson : null)
  const rawResults = Array.isArray(resultSet?.results) ? resultSet.results : null

  if (!resultSet || !rawResults) {
    return null
  }

  const results = rawResults.flatMap((item): ChartSearchResult[] => {
    const record = asRecord(item)

    if (!record) {
      return []
    }

    const result = record.candidateListing === undefined || record.candidateListing === null
      ? readLegacySearchResult(record)
      : readCurrentSearchResult(record)

    return result ? [result] : []
  })

  return {
    chartPreviewLimit: normalizePreviewLimit(readNumber(resultSet.chartPreviewLimit)),
    resultCount: results.length,
    results,
    status: readString(resultSet.status)?.toLowerCase() ?? null,
  }
}

function readCurrentSearchResult(record: Record<string, unknown>): ChartSearchResult | null {
  const candidateListing = readCandidateListing(record.candidateListing)
  const chartTarget = readChartTarget(record.chartTarget)
  const similarityScore = readNumber(record.similarityScore)

  if (
    !candidateListing
    || !chartTarget
    || similarityScore === null
    || candidateListing.listingId !== chartTarget.listingId
  ) {
    return null
  }

  return {
    candidateListing,
    chartTarget,
    rank: readNumber(record.rank) ?? 0,
    similarityScore,
  }
}

function readCandidateListing(value: unknown): CandidateListing | null {
  const candidate = asRecord(value)

  if (!candidate) {
    return null
  }

  const listingId = readString(candidate.listingId)
  const symbol = readString(candidate.symbol)

  if (!listingId || !symbol) {
    return null
  }

  return {
    assetClass: readString(candidate.assetClass),
    currency: readString(candidate.currency),
    dataProvider: readString(candidate.dataProvider),
    displayName: readString(candidate.displayName),
    exchange: readString(candidate.exchange),
    instrumentType: readString(candidate.instrumentType),
    listingId,
    marketType: readString(candidate.marketType),
    productForm: readString(candidate.productForm),
    symbol,
  }
}

function readChartTarget(value: unknown): ChartTarget | null {
  const target = asRecord(value)

  if (!target) {
    return null
  }

  const listingId = readString(target.listingId)
  const timeframe = readString(target.timeframe)
  const startTime = readTimestamp(target.startTime)
  const endTime = readTimestamp(target.endTime)

  if (!listingId || !timeframe || startTime === null || endTime === null || startTime >= endTime) {
    return null
  }

  return {
    endTime,
    highlightEndTime: readOptionalTimestamp(target.highlightEndTime),
    highlightStartTime: readOptionalTimestamp(target.highlightStartTime),
    listingId,
    startTime,
    timeframe,
  }
}

// Stored assistant messages created before candidateListing existed are adapted here only.
// Current-contract parsing above never reads result.market or top-level candidate fields.
function readLegacySearchResult(record: Record<string, unknown>): ChartSearchResult | null {
  const market = asRecord(record.market)
  const window = asRecord(record.window)
  const legacyTarget = asRecord(record.chartTarget)
  const listingId = readString(legacyTarget?.listingId)
    ?? readString(market?.listingId)
    ?? readString(record.listingId)
  const timeframe = readString(legacyTarget?.timeframe)
    ?? readString(market?.timeframe)
    ?? readString(record.interval)
  const startTime = readTimestamp(legacyTarget?.startTime)
    ?? readTimestamp(window?.startTime)
    ?? readTimestamp(record.startTime)
  const endTime = readTimestamp(legacyTarget?.endTime)
    ?? readTimestamp(window?.endTime)
    ?? readTimestamp(record.endTime)

  if (!listingId || !timeframe || startTime === null || endTime === null || startTime >= endTime) {
    return null
  }

  const symbol = readString(market?.symbol) ?? readString(record.symbol) ?? listingId

  return {
    candidateListing: {
      assetClass: readString(market?.assetClass),
      currency: readString(market?.currency),
      dataProvider: readString(market?.dataProvider),
      displayName: readString(market?.displayName),
      exchange: readString(market?.exchange),
      instrumentType: readString(market?.instrumentType),
      listingId,
      marketType: readString(market?.marketType),
      productForm: readString(market?.productForm),
      symbol,
    },
    chartTarget: {
      endTime,
      highlightEndTime: readOptionalTimestamp(legacyTarget?.highlightEndTime),
      highlightStartTime: readOptionalTimestamp(legacyTarget?.highlightStartTime),
      listingId,
      startTime,
      timeframe,
    },
    rank: readNumber(record.rank) ?? 0,
    similarityScore: readLegacySimilarityScore(record),
  }
}

function readLegacySimilarityScore(record: Record<string, unknown>) {
  return readNumber(record.similarityScore)
    ?? readNumber(record.score)
    ?? readNumber(asRecord(record.scores)?.total)
    ?? 0
}

function normalizePreviewLimit(value: number | null) {
  return value === null ? 4 : Math.max(0, Math.floor(value))
}
