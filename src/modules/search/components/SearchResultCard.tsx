import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import {
  candidateListingDisplayName,
  chartTargetKey,
  chartTargetPath,
  formatScore,
} from '../model/chartSearchPresentation'
import type { ChartSearchResult } from '../model/chartSearchResponse'
import { useMarketCandlePreview } from '../../market/hooks'
import type { MarketCandle } from '../../market/api'
import styles from './SearchResults.module.css'
import type { Translator } from '../../../shared/types'

export function SearchResultCard({ result, t }: { result: ChartSearchResult; t: Translator }) {
  const targetKey = chartTargetKey(result.chartTarget)
  const { candles, status } = useMarketCandlePreview(result.chartTarget)
  const isPreviewLoading = status === 'loading'

  return (
    <Link
      className={styles.previewCard}
      to={chartTargetPath(result.chartTarget)}
    >
      <MiniCandlestickChart
        candles={candles}
        isLoading={isPreviewLoading}
        resetKey={targetKey}
      />
      {status === 'error' || status === 'empty' ? <span className={styles.previewNotice}>{t(status === 'error' ? 'search.preview.error' : 'search.preview.empty')}</span> : null}
      <span className={styles.previewRank}>#{result.rank}</span>
      <span className={styles.previewScore}>{formatScore(result.similarityScore)}</span>
      <div className={styles.previewMeta}>
        <strong>{candidateListingDisplayName(result.candidateListing)}</strong>
        <span>{result.candidateListing.symbol} · {result.chartTarget.timeframe}</span>
      </div>
    </Link>
  )
}

function MiniCandlestickChart({
  candles,
  isLoading,
  resetKey,
}: {
  candles: MarketCandle[]
  isLoading: boolean
  resetKey: string
}) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)

  useEffect(() => {
    const container = containerRef.current

    if (!container) return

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
        // Attribution and the TradingView link are provided by the public BusinessFooter.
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
    if (!chartRef.current || !seriesRef.current) return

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
      className={`${styles.miniChart} ${
        candles.length === 0 ? styles.miniChartEmpty : ''
      } ${isLoading ? styles.miniChartLoading : ''}`}
      ref={containerRef}
    />
  )
}
