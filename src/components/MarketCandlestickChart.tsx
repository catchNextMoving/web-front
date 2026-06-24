import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  HistogramSeries,
  LineSeries,
  type CandlestickData,
  type HistogramData,
  type IChartApi,
  type ISeriesApi,
  type LineData,
  type Logical,
  type LogicalRange,
  type PriceFormat,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { MarketCandle } from '../lib/api/marketData'
import styles from './MarketCandlestickChart.module.css'

type MarketCandlestickChartProps = {
  candles: MarketCandle[]
  highlightLabel?: string
  highlightRange?: ChartHighlightRange | null
  onLoadMoreAfter?: () => void
  onLoadMoreBefore?: () => void
  resetKey: string
  showMovingAverage: boolean
  showVolume: boolean
}

type ChartHighlightRange = {
  highlightEndTime?: number
  highlightStartTime?: number
}

type HighlightOverlay = {
  left: number
  width: number
}

export function MarketCandlestickChart({
  candles,
  highlightLabel,
  highlightRange,
  onLoadMoreAfter,
  onLoadMoreBefore,
  resetKey,
  showMovingAverage,
  showVolume,
}: MarketCandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const movingAverageSeriesRef = useRef<ISeriesApi<'Line'> | null>(null)
  const latestCandlesRef = useRef<MarketCandle[]>([])
  const hasInitialRangeRef = useRef(false)
  const focusedHighlightKeyRef = useRef<string | null>(null)
  const onLoadMoreAfterRef = useRef(onLoadMoreAfter)
  const onLoadMoreBeforeRef = useRef(onLoadMoreBefore)
  const previousFirstTimeRef = useRef<number | null>(null)
  const updateHighlightOverlayRef = useRef<() => void>(() => undefined)
  const candleData = useMemo(() => toCandlestickData(candles), [candles])
  const volumeData = useMemo(() => toVolumeData(candles), [candles])
  const movingAverageData = useMemo(() => toMovingAverageData(candles, 20), [candles])
  const priceFormat = useMemo(() => getPriceFormat(candles), [candles])
  const priceFormatRef = useRef(priceFormat)
  const [highlightOverlay, setHighlightOverlay] = useState<HighlightOverlay | null>(null)

  useEffect(() => {
    latestCandlesRef.current = candles
  }, [candles])

  useEffect(() => {
    priceFormatRef.current = priceFormat
  }, [priceFormat])

  useEffect(() => {
    onLoadMoreAfterRef.current = onLoadMoreAfter
    onLoadMoreBeforeRef.current = onLoadMoreBefore
  }, [onLoadMoreAfter, onLoadMoreBefore])

  const updateHighlightOverlay = useCallback(() => {
    const chart = chartRef.current
    const container = containerRef.current
    const latestCandles = latestCandlesRef.current
    const highlightStartTime = highlightRange?.highlightStartTime
    const highlightEndTime = highlightRange?.highlightEndTime

    if (!chart || !container || latestCandles.length === 0 || !isValidHighlightRange(highlightRange)) {
      setHighlightOverlay(null)
      return
    }

    const indexes = getHighlightCandleIndexes(latestCandles, {
      highlightEndTime,
      highlightStartTime,
    })

    if (!indexes) {
      setHighlightOverlay(null)
      return
    }

    const startCoordinate = chart.timeScale().logicalToCoordinate(indexes.startIndex as Logical)
    const endCoordinate = chart.timeScale().logicalToCoordinate(indexes.endIndex as Logical)

    if (startCoordinate === null || endCoordinate === null) {
      setHighlightOverlay(null)
      return
    }

    const halfBarSpacing = chart.timeScale().options().barSpacing / 2
    const containerWidth = container.clientWidth
    const start = Math.min(startCoordinate, endCoordinate) - halfBarSpacing
    const end = Math.max(startCoordinate, endCoordinate) + halfBarSpacing
    const left = Math.max(0, start)
    const right = Math.min(containerWidth, end)

    if (right <= 0 || left >= containerWidth || right <= left) {
      setHighlightOverlay(null)
      return
    }

    setHighlightOverlay({
      left,
      width: Math.max(3, right - left),
    })
  }, [highlightRange])

  useEffect(() => {
    updateHighlightOverlayRef.current = updateHighlightOverlay
  }, [updateHighlightOverlay])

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
      grid: {
        horzLines: {
          color: 'rgba(225, 235, 248, 0.1)',
        },
        vertLines: {
          color: 'rgba(225, 235, 248, 0.08)',
        },
      },
      layout: {
        attributionLogo: false,
        background: {
          color: '#07111f',
          type: ColorType.Solid,
        },
        fontFamily: 'Inter, system-ui, sans-serif',
        textColor: 'rgba(230, 240, 255, 0.76)',
      },
      rightPriceScale: {
        borderColor: 'rgba(225, 235, 248, 0.14)',
        scaleMargins: {
          bottom: 0.08,
          top: 0.08,
        },
      },
      timeScale: {
        borderColor: 'rgba(225, 235, 248, 0.14)',
        rightOffset: 8,
        timeVisible: true,
      },
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      borderDownColor: '#ef5350',
      borderUpColor: '#16c79a',
      downColor: '#ef5350',
      priceFormat: priceFormatRef.current,
      wickDownColor: '#ef5350',
      wickUpColor: '#16c79a',
      upColor: '#16c79a',
    })

    const volumeSeries = chart.addSeries(HistogramSeries, {
      lastValueVisible: false,
      priceFormat: {
        type: 'volume',
      },
      priceLineVisible: false,
      priceScaleId: '',
    })
    volumeSeries.priceScale().applyOptions({
      scaleMargins: {
        bottom: 0,
        top: 0.78,
      },
    })

    const averageSeries = chart.addSeries(LineSeries, {
      color: '#f4b860',
      lastValueVisible: false,
      lineWidth: 2,
      priceFormat: priceFormatRef.current,
      priceLineVisible: false,
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries
    volumeSeriesRef.current = volumeSeries
    movingAverageSeriesRef.current = averageSeries
    hasInitialRangeRef.current = false
    focusedHighlightKeyRef.current = null
    previousFirstTimeRef.current = null

    const handleVisibleRangeChange = (range: LogicalRange | null) => {
      if (!range) {
        return
      }

      window.requestAnimationFrame(() => updateHighlightOverlayRef.current())

      if (!hasInitialRangeRef.current) {
        hasInitialRangeRef.current = true
        return
      }

      const barsInfo = candleSeries.barsInLogicalRange(range)

      if (!barsInfo) {
        return
      }

      if (barsInfo.barsBefore < 40) {
        onLoadMoreBeforeRef.current?.()
      }

      if (barsInfo.barsAfter < 40) {
        onLoadMoreAfterRef.current?.()
      }
    }

    chart.timeScale().subscribeVisibleLogicalRangeChange(handleVisibleRangeChange)
    window.requestAnimationFrame(() => updateHighlightOverlayRef.current())

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(handleVisibleRangeChange)
      chart.remove()
      chartRef.current = null
      candleSeriesRef.current = null
      volumeSeriesRef.current = null
      movingAverageSeriesRef.current = null
      focusedHighlightKeyRef.current = null
      previousFirstTimeRef.current = null
    }
  }, [resetKey])

  useEffect(() => {
    if (!chartRef.current || !candleSeriesRef.current || !volumeSeriesRef.current || !movingAverageSeriesRef.current) {
      return
    }

    const chart = chartRef.current
    const previousFirstTime = previousFirstTimeRef.current
    const visibleRange = chart.timeScale().getVisibleLogicalRange()
    const prependedBars =
      previousFirstTime === null ? 0 : candleData.findIndex((candle) => candle.time === previousFirstTime)

    chart.priceScale('right').applyOptions({
      scaleMargins: {
        bottom: showVolume ? 0.22 : 0.08,
        top: 0.08,
      },
    })
    candleSeriesRef.current.applyOptions({ priceFormat })
    candleSeriesRef.current.setData(candleData)
    volumeSeriesRef.current.setData(showVolume ? volumeData : [])
    movingAverageSeriesRef.current.applyOptions({ priceFormat })
    movingAverageSeriesRef.current.setData(showMovingAverage ? movingAverageData : [])

    const highlightKey = getHighlightRangeKey(highlightRange)
    const highlightIndexes = getHighlightCandleIndexes(candles, highlightRange)

    if (
      highlightKey &&
      highlightIndexes &&
      focusedHighlightKeyRef.current !== highlightKey
    ) {
      const highlightLength = highlightIndexes.endIndex - highlightIndexes.startIndex + 1
      const padding = Math.max(8, Math.ceil(highlightLength * 0.35))

      chart.timeScale().setVisibleLogicalRange({
        from: Math.max(0, highlightIndexes.startIndex - padding) as Logical,
        to: Math.min(candleData.length - 1, highlightIndexes.endIndex + padding) as Logical,
      })
      focusedHighlightKeyRef.current = highlightKey
    } else if (!hasInitialRangeRef.current && candleData.length > 0) {
      chart.timeScale().fitContent()
    } else if (visibleRange) {
      chart.timeScale().setVisibleLogicalRange({
        from: visibleRange.from + Math.max(0, prependedBars),
        to: visibleRange.to + Math.max(0, prependedBars),
      })
    }

    previousFirstTimeRef.current = typeof candleData[0]?.time === 'number' ? candleData[0].time : null
    window.requestAnimationFrame(updateHighlightOverlay)
  }, [candleData, candles, highlightRange, movingAverageData, priceFormat, showMovingAverage, showVolume, updateHighlightOverlay, volumeData])

  return (
    <div className={styles.chartShell}>
      <div className={styles.chart} ref={containerRef} />
      {highlightOverlay ? (
        <div
          aria-hidden="true"
          className={styles.highlightRange}
          style={{
            left: `${highlightOverlay.left}px`,
            width: `${highlightOverlay.width}px`,
          }}
        >
          {highlightLabel ? <span>{highlightLabel}</span> : null}
        </div>
      ) : null}
    </div>
  )
}

function toCandlestickData(candles: MarketCandle[]): CandlestickData<Time>[] {
  return candles.map((candle) => ({
    close: candle.close,
    high: candle.high,
    low: candle.low,
    open: candle.open,
    time: candle.time as UTCTimestamp,
  }))
}

function getHighlightRangeKey(range: ChartHighlightRange | null | undefined) {
  return isValidHighlightRange(range)
    ? `${range.highlightStartTime}:${range.highlightEndTime}`
    : null
}

function getHighlightCandleIndexes(
  candles: MarketCandle[],
  range: ChartHighlightRange | null | undefined,
) {
  if (!isValidHighlightRange(range)) {
    return null
  }

  const startIndex = candles.findIndex((candle) => candle.time >= range.highlightStartTime)
  const endIndex = findLastCandleIndexAtOrBefore(candles, range.highlightEndTime)

  if (startIndex < 0 || endIndex < 0 || startIndex > endIndex) {
    return null
  }

  return {
    endIndex,
    startIndex,
  }
}

function isValidHighlightRange(
  range: ChartHighlightRange | null | undefined,
): range is Required<ChartHighlightRange> {
  return (
    typeof range?.highlightStartTime === 'number' &&
    typeof range.highlightEndTime === 'number' &&
    range.highlightStartTime < range.highlightEndTime
  )
}

function findLastCandleIndexAtOrBefore(candles: MarketCandle[], targetTime: number) {
  for (let index = candles.length - 1; index >= 0; index -= 1) {
    if (candles[index].time <= targetTime) {
      return index
    }
  }

  return -1
}

function getPriceFormat(candles: MarketCandle[]): PriceFormat {
  const hasSubUnitPrice = candles.some((candle) =>
    [candle.open, candle.high, candle.low, candle.close].some((price) => price > 0 && Math.abs(price) < 1),
  )

  if (hasSubUnitPrice) {
    return {
      formatter: (price) => formatPriceTick(price, 3),
      minMove: 0.001,
      tickmarksFormatter: (prices) => prices.map((price) => formatPriceTick(price, 3)),
      type: 'custom',
    }
  }

  return {
    formatter: (price) => formatPriceTick(price, 2),
    minMove: 0.01,
    tickmarksFormatter: (prices) => prices.map((price) => formatPriceTick(price, 2)),
    type: 'custom',
  }
}

function formatPriceTick(value: number, maxFractionDigits: number) {
  return value.toFixed(maxFractionDigits).replace(/\.?0+$/, '')
}

function toVolumeData(candles: MarketCandle[]): HistogramData<Time>[] {
  return candles.map((candle) => ({
    color: candle.close >= candle.open ? 'rgba(22, 199, 154, 0.34)' : 'rgba(239, 83, 80, 0.3)',
    time: candle.time as UTCTimestamp,
    value: candle.volume,
  }))
}

function toMovingAverageData(candles: MarketCandle[], period: number): LineData<Time>[] {
  const data: LineData<Time>[] = []

  candles.forEach((_, index) => {
    if (index < period - 1) {
      return
    }

    const window = candles.slice(index - period + 1, index + 1)
    data.push({
      time: candles[index].time as UTCTimestamp,
      value: window.reduce((sum, candle) => sum + candle.close, 0) / period,
    })
  })

  return data
}
