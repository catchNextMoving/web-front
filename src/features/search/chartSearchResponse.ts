export type ChartSearchResultSet = {
  chartPreviewLimit: number
  resultCount: number
  results: ChartSearchResult[]
  status: string | null
}

export type ChartSearchResult = {
  chartTarget: ChartTarget
  market: {
    displayName: string
    listingId: string
    symbol: string
    timeframe: string
  }
  rank: number
  similarityScore: number
  window: {
    endTime: number
    startTime: number
  }
}

export type ChartTarget = {
  endTime: number
  highlightEndTime?: number
  highlightStartTime?: number
  listingId: string
  startTime: number
  timeframe: string
}

export type ExtractionMethod =
  | 'database'
  | 'database_with_image_tail'
  | 'image_fallback'

export type ChartInputPattern = {
  assetClass: string | null
  confidence: number | null
  extractionMethod: ExtractionMethod | null
  instrumentType: string | null
  pointCount: number | null
  points: PatternPoint[]
  symbol: string | null
  timeframe: string | null
}

export type PatternPoint = {
  x: number
  y: number
}

export function readInputPattern(contentJson: Record<string, unknown>): ChartInputPattern | null {
  const analysis = asRecord(contentJson.analysis)
  const pattern = asRecord(contentJson.inputPattern)
    ?? asRecord(contentJson.extractedPattern)
    ?? asRecord(contentJson.patternSummary)
    ?? asRecord(contentJson.queryPattern)
    ?? asRecord(analysis?.inputPattern)
    ?? asRecord(analysis?.extractedPattern)
  const market = asRecord(pattern?.market)

  if (!pattern) {
    return null
  }

  const points = readPatternPoints(pattern.points)
    ?? readPatternPoints(pattern.normalizedPoints)
    ?? readPatternPoints(pattern.values)
    ?? readPatternPoints(pattern.series)
    ?? readPatternPoints(pattern.chartValues)
    ?? []
  const pointCount = readNumber(pattern.pointCount)
    ?? readNumber(pattern.pointsCount)
    ?? readNumber(pattern.candleCount)
    ?? readNumber(pattern.windowSize)
    ?? (points.length > 0 ? points.length : null)
  const inputPattern = {
    assetClass: readString(pattern.assetClass) ?? readString(market?.assetClass),
    confidence: readNumber(pattern.extractionConfidence)
      ?? readNumber(pattern.confidence)
      ?? readNumber(pattern.imageConfidence),
    extractionMethod: readExtractionMethod(pattern.extractionMethod),
    instrumentType: readString(pattern.instrumentType) ?? readString(market?.instrumentType),
    pointCount,
    points,
    symbol: readString(pattern.symbol) ?? readString(market?.symbol),
    timeframe: readString(pattern.timeframe) ?? readString(pattern.interval) ?? readString(market?.timeframe),
  }
  const hasDisplayableValue = Boolean(
    inputPattern.assetClass
      || inputPattern.confidence !== null
      || inputPattern.extractionMethod
      || inputPattern.instrumentType
      || inputPattern.pointCount !== null
      || inputPattern.points.length > 0
      || inputPattern.symbol
      || inputPattern.timeframe,
  )

  return hasDisplayableValue ? inputPattern : null
}

function readExtractionMethod(value: unknown): ExtractionMethod | null {
  if (
    value === 'database'
    || value === 'database_with_image_tail'
    || value === 'image_fallback'
  ) {
    return value
  }

  return null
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
    const market = asRecord(record?.market)
    const window = asRecord(record?.window)
    const chartTarget = asRecord(record?.chartTarget)

    if (!record) {
      return []
    }

    const listingId = readString(chartTarget?.listingId) ?? readString(market?.listingId) ?? readString(record.listingId)
    const timeframe = readString(chartTarget?.timeframe)
      ?? readString(market?.timeframe)
      ?? readString(record.interval)
    const startTime = readTimestamp(chartTarget?.startTime) ?? readTimestamp(record.startTime)
    const endTime = readTimestamp(chartTarget?.endTime) ?? readTimestamp(record.endTime)

    if (!listingId || !timeframe || startTime === null || endTime === null) {
      return []
    }

    return [{
      chartTarget: {
        endTime,
        highlightEndTime: readOptionalTimestamp(chartTarget?.highlightEndTime),
        highlightStartTime: readOptionalTimestamp(chartTarget?.highlightStartTime),
        listingId,
        startTime,
        timeframe,
      },
      market: {
        displayName: readString(market?.displayName) ?? readString(market?.symbol) ?? readString(record.symbol) ?? listingId,
        listingId: readString(market?.listingId) ?? listingId,
        symbol: readString(market?.symbol) ?? readString(record.symbol) ?? listingId,
        timeframe: readString(market?.timeframe) ?? readString(record.interval) ?? timeframe,
      },
      rank: readNumber(record.rank) ?? 0,
      similarityScore: readNumber(record.similarityScore) ?? readNumber(record.score) ?? readNumber(asRecord(record.scores)?.total) ?? 0,
      window: {
        endTime: readTimestamp(window?.endTime) ?? endTime,
        startTime: readTimestamp(window?.startTime) ?? startTime,
      },
    }]
  })

  return {
    chartPreviewLimit: readNumber(resultSet.chartPreviewLimit) ?? 4,
    resultCount: readNumber(resultSet.resultCount) ?? results.length,
    results,
    status: readString(resultSet.status)?.toLowerCase() ?? null,
  }
}

export function chartTargetPath(target: ChartTarget) {
  const params = new URLSearchParams({
    endTime: String(target.endTime),
    listingId: target.listingId,
    startTime: String(target.startTime),
    timeframe: target.timeframe,
  })

  params.set('highlightStartTime', String(target.highlightStartTime ?? target.startTime))
  params.set('highlightEndTime', String(target.highlightEndTime ?? target.endTime))

  return `/charts?${params.toString()}`
}

export function formatScore(value: number) {
  return `${Math.round(value * 100)}%`
}

export function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

export function readStringList(value: unknown) {
  if (!Array.isArray(value)) {
    return null
  }

  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function readNumber(value: unknown) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

function readTimestamp(value: unknown) {
  const numericValue = readNumber(value)
  if (numericValue !== null) {
    return numericValue
  }

  if (typeof value !== 'string' || !value.trim()) {
    return null
  }

  const parsed = Date.parse(value)
  return Number.isNaN(parsed) ? null : Math.floor(parsed / 1000)
}

function readOptionalTimestamp(value: unknown) {
  return readTimestamp(value) ?? undefined
}

function readPatternPoints(value: unknown): PatternPoint[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const points = value.flatMap((item, index): PatternPoint[] => {
    const numericValue = readNumber(item)

    if (numericValue !== null) {
      return [{ x: index, y: numericValue }]
    }

    const record = asRecord(item)
    if (!record) {
      return []
    }

    const y = readNumber(record.y)
      ?? readNumber(record.value)
      ?? readNumber(record.close)
      ?? readNumber(record.price)
      ?? readNumber(record.normalizedValue)

    if (y === null) {
      return []
    }

    return [{ x: readNumber(record.x) ?? index, y }]
  })

  return points.length > 0 ? points : null
}
