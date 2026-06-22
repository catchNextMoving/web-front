import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import { fetchMarketCandles, type MarketCandle, type MarketTimeframe } from '../lib/api/marketData'
import type { Translator } from '../types'
import styles from './WorkspacePage.module.css'

type ChartSearchResultSet = {
  chartPreviewLimit: number
  resultCount: number
  results: ChartSearchResult[]
  status: string | null
}

type ChartSearchResult = {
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

type ChartTarget = {
  endTime: number
  highlightEndTime?: number
  highlightStartTime?: number
  listingId: string
  startTime: number
  timeframe: string
}

export function AssistantSearchContent({
  contentJson,
  t,
}: {
  contentJson: Record<string, unknown>
  t: Translator
}) {
  const status = readString(contentJson.status)
  const normalizedStatus = status?.toUpperCase()
  const message = readString(contentJson.message)

  if (normalizedStatus === 'RUNNING') {
    return (
      <div className={styles.searchState}>
        <strong>{t('workspace.results.running')}</strong>
        {message ? <p>{message}</p> : null}
      </div>
    )
  }

  if (normalizedStatus === 'NEEDS_INPUT' || normalizedStatus === 'NEEDS_CLARIFICATION') {
    const missingFields = readStringList(contentJson.missingFields) ?? readStringList(contentJson.missing_fields) ?? []
    const missingFieldText = missingFields.length > 0 ? missingFields.join(', ') : null
    const description = readString(contentJson.errorMessage) ?? message ?? t('workspace.results.needsInputDescription')

    return (
      <div className={styles.searchState}>
        <strong>{t('workspace.results.needsInput')}</strong>
        <p>{description}</p>
        {missingFieldText ? (
          <small>
            {t('workspace.results.missingFields')}: {missingFieldText}
          </small>
        ) : null}
      </div>
    )
  }

  if (normalizedStatus === 'NOT_FOUND') {
    return (
      <div className={styles.searchState}>
        <strong>{t('workspace.results.empty')}</strong>
        <p>{message ?? t('workspace.results.emptyDescription')}</p>
      </div>
    )
  }

  if (normalizedStatus === 'FAILED' || normalizedStatus === 'INVALID_REQUEST') {
    return (
      <div className={`${styles.searchState} ${styles.searchStateError}`}>
        <strong>{t('workspace.results.failed')}</strong>
        <p>{readString(contentJson.errorMessage) ?? message ?? t('workspace.results.failedDescription')}</p>
      </div>
    )
  }

  return <SearchResultRenderer contentJson={contentJson} t={t} />
}

function SearchResultRenderer({ contentJson, t }: { contentJson: Record<string, unknown>; t: Translator }) {
  const resultSet = readResultSet(contentJson)

  if (!resultSet) {
    return null
  }

  if (resultSet.status === 'not_found' || resultSet.resultCount === 0 || resultSet.results.length === 0) {
    return (
      <div className={styles.searchState}>
        <strong>{t('workspace.results.empty')}</strong>
        <p>{t('workspace.results.emptyDescription')}</p>
      </div>
    )
  }

  const previewLimit = Math.max(0, resultSet.chartPreviewLimit || 4)
  const previewResults = resultSet.results.slice(0, previewLimit)
  const listResults = resultSet.results.slice(previewLimit)

  return (
    <div className={styles.searchResults}>
      <div className={styles.searchResultHeader}>
        <strong>{t('workspace.results.title')}</strong>
        <span>
          {resultSet.resultCount} {t('workspace.results.countSuffix')}
        </span>
      </div>
      <div className={styles.previewGrid}>
        {previewResults.map((result) => (
          <SearchResultCard key={`${result.rank}-${result.chartTarget.listingId}`} result={result} />
        ))}
      </div>
      {listResults.length > 0 ? (
        <details className={styles.resultDetails}>
          <summary>{t('workspace.results.more')}</summary>
          <div className={styles.textResultList}>
            {listResults.map((result) => (
              <Link className={styles.textResultItem} key={result.rank} to={chartTargetPath(result.chartTarget)}>
                <strong>#{result.rank}</strong>
                <span>{result.market.displayName || result.market.symbol}</span>
                <small>
                  {result.market.timeframe} / {formatScore(result.similarityScore)}
                </small>
              </Link>
            ))}
          </div>
        </details>
      ) : null}
    </div>
  )
}

function SearchResultCard({ result }: { result: ChartSearchResult }) {
  const candles = usePreviewCandles(result)

  return (
    <Link className={styles.previewCard} to={chartTargetPath(result.chartTarget)}>
      <div className={styles.previewCardHeader}>
        <span>#{result.rank}</span>
        <strong>{formatScore(result.similarityScore)}</strong>
      </div>
      <MiniCandlestickChart candles={candles} resetKey={`${result.rank}-${result.chartTarget.listingId}`} />
      <div className={styles.previewMeta}>
        <strong>{result.market.displayName || result.market.symbol}</strong>
        <span>{result.market.timeframe}</span>
      </div>
    </Link>
  )
}

function usePreviewCandles(result: ChartSearchResult) {
  const [candles, setCandles] = useState<MarketCandle[]>([])
  const {
    endTime,
    listingId,
    startTime,
    timeframe,
  } = result.chartTarget

  useEffect(() => {
    let isMounted = true

    fetchMarketCandles({
      endTime,
      listingId,
      startTime,
      timeframe: timeframe as MarketTimeframe,
    })
      .then((response) => {
        if (isMounted) {
          setCandles(response.candles)
        }
      })
      .catch(() => {
        if (isMounted) {
          setCandles([])
        }
      })

    return () => {
      isMounted = false
    }
  }, [
    endTime,
    listingId,
    startTime,
    timeframe,
  ])

  return candles
}

function MiniCandlestickChart({ candles, resetKey }: { candles: MarketCandle[]; resetKey: string }) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    const chart = createChart(container, {
      autoSize: true,
      crosshair: {
        mode: 1,
      },
      handleScale: false,
      handleScroll: false,
      grid: {
        horzLines: { visible: false },
        vertLines: { visible: false },
      },
      layout: {
        attributionLogo: false,
        background: { color: '#0f1724', type: ColorType.Solid },
        textColor: 'rgba(230, 240, 255, 0.58)',
      },
      rightPriceScale: {
        visible: false,
      },
      timeScale: {
        visible: false,
      },
    })
    const series = chart.addSeries(CandlestickSeries, {
      borderDownColor: '#ef5350',
      borderUpColor: '#16c79a',
      downColor: '#ef5350',
      wickDownColor: '#ef5350',
      wickUpColor: '#16c79a',
      upColor: '#16c79a',
    })

    chartRef.current = chart
    seriesRef.current = series

    return () => {
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
    }
  }, [resetKey])

  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) {
      return
    }

    seriesRef.current.setData(
      candles.map((candle) => ({
        close: candle.close,
        high: candle.high,
        low: candle.low,
        open: candle.open,
        time: candle.time as UTCTimestamp,
      })),
    )
    chartRef.current.timeScale().fitContent()
  }, [candles])

  return (
    <div
      className={candles.length === 0 ? `${styles.miniChart} ${styles.miniChartEmpty}` : styles.miniChart}
      ref={containerRef}
    />
  )
}

function readResultSet(contentJson: Record<string, unknown>): ChartSearchResultSet | null {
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

function chartTargetPath(target: ChartTarget) {
  const params = new URLSearchParams({
    endTime: String(target.endTime),
    listingId: target.listingId,
    startTime: String(target.startTime),
    timeframe: target.timeframe,
  })

  if (target.highlightStartTime) {
    params.set('highlightStartTime', String(target.highlightStartTime))
  }

  if (target.highlightEndTime) {
    params.set('highlightEndTime', String(target.highlightEndTime))
  }

  return `/charts?${params.toString()}`
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null
}

function readString(value: unknown) {
  return typeof value === 'string' && value.trim() ? value : null
}

function readNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readStringList(value: unknown) {
  if (!Array.isArray(value)) {
    return null
  }

  return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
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

function formatScore(value: number) {
  return `${Math.round(value * 100)}%`
}
