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
import {
  chartTargetPath,
  formatScore,
  type ChartSearchResult,
} from '../features/search/chartSearchResponse'
import { fetchMarketCandles, type MarketCandle, type MarketTimeframe } from '../lib/api/marketData'
import styles from './WorkspacePage.module.css'

export function SearchResultCard({ result }: { result: ChartSearchResult }) {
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
