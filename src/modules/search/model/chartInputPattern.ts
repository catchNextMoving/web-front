import {
  asRecord,
  readBoolean,
  readDateTime,
  readNumber,
  readString,
  readStringList,
} from './searchResponseParsing.ts'

export type ExtractionMethod =
  | 'database'
  | 'database_with_image_tail'
  | 'image_fallback'

export type ChartSourceDateRange = {
  endTime: string | null
  startTime: string | null
}

export type ChartSourceChart = {
  assetClass: string | null
  chartType: string | null
  confidence: number | null
  dateRange: ChartSourceDateRange | null
  dateRangeIsInferred: boolean | null
  exchange: string | null
  instrumentName: string | null
  instrumentType: string | null
  interval: string | null
  productForm: string | null
  sourceType: string | null
  symbol: string | null
  visibleTimeTicks: string[]
}

export type ChartInputPattern = {
  assetClass: string | null
  confidence: number | null
  exchange: string | null
  extractionMethod: ExtractionMethod | null
  instrumentType: string | null
  pointCount: number | null
  points: PatternPoint[]
  productForm: string | null
  sourceChart: ChartSourceChart | null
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
  const legacyMarket = asRecord(pattern?.market)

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
  const inputPattern: ChartInputPattern = {
    assetClass: readString(pattern.assetClass) ?? readString(legacyMarket?.assetClass),
    confidence: readNumber(pattern.extractionConfidence)
      ?? readNumber(pattern.confidence)
      ?? readNumber(pattern.imageConfidence),
    exchange: readString(pattern.exchange) ?? readString(legacyMarket?.exchange),
    extractionMethod: readExtractionMethod(pattern.extractionMethod),
    instrumentType: readString(pattern.instrumentType) ?? readString(legacyMarket?.instrumentType),
    pointCount,
    points,
    productForm: readString(pattern.productForm),
    sourceChart: readSourceChart(pattern.sourceChart ?? pattern.source_chart),
    symbol: readString(pattern.symbol) ?? readString(legacyMarket?.symbol),
    timeframe: readString(pattern.timeframe)
      ?? readString(pattern.interval)
      ?? readString(legacyMarket?.timeframe),
  }
  const hasDisplayableValue = Boolean(
    inputPattern.assetClass
      || inputPattern.confidence !== null
      || inputPattern.exchange
      || inputPattern.extractionMethod
      || inputPattern.instrumentType
      || inputPattern.pointCount !== null
      || inputPattern.points.length > 0
      || inputPattern.productForm
      || inputPattern.sourceChart
      || inputPattern.symbol
      || inputPattern.timeframe,
  )

  return hasDisplayableValue ? inputPattern : null
}

function readSourceChart(value: unknown): ChartSourceChart | null {
  const sourceChart = asRecord(value)

  if (!sourceChart) {
    return null
  }

  const dateRangeRecord = asRecord(sourceChart.dateRange) ?? asRecord(sourceChart.date_range)
  const dateRange = dateRangeRecord
    ? {
        endTime: readDateTime(dateRangeRecord.end_time) ?? readDateTime(dateRangeRecord.endTime),
        startTime: readDateTime(dateRangeRecord.start_time) ?? readDateTime(dateRangeRecord.startTime),
      }
    : null
  const parsed: ChartSourceChart = {
    assetClass: readString(sourceChart.assetClass) ?? readString(sourceChart.asset_class),
    chartType: readString(sourceChart.chartType) ?? readString(sourceChart.chart_type),
    confidence: readNumber(sourceChart.confidence),
    dateRange,
    dateRangeIsInferred: readBoolean(sourceChart.dateRangeIsInferred)
      ?? readBoolean(sourceChart.date_range_is_inferred),
    exchange: readString(sourceChart.exchange),
    instrumentName: readString(sourceChart.instrumentName) ?? readString(sourceChart.instrument_name),
    instrumentType: readString(sourceChart.instrumentType) ?? readString(sourceChart.instrument_type),
    interval: readString(sourceChart.interval),
    productForm: readString(sourceChart.productForm) ?? readString(sourceChart.product_form),
    sourceType: readString(sourceChart.sourceType) ?? readString(sourceChart.source_type),
    symbol: readString(sourceChart.symbol),
    visibleTimeTicks: readStringList(sourceChart.visibleTimeTicks)
      ?? readStringList(sourceChart.visible_time_ticks)
      ?? [],
  }
  const hasValue = Boolean(
    parsed.assetClass
      || parsed.chartType
      || parsed.confidence !== null
      || parsed.dateRange
      || parsed.dateRangeIsInferred !== null
      || parsed.exchange
      || parsed.instrumentName
      || parsed.instrumentType
      || parsed.interval
      || parsed.productForm
      || parsed.sourceType
      || parsed.symbol
      || parsed.visibleTimeTicks.length > 0,
  )

  return hasValue ? parsed : null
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
