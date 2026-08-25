import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ColorType,
  createChart,
  type IChartApi,
  type Logical,
  type LogicalRange,
  type MouseEventParams,
  type Time,
  type UTCTimestamp,
} from 'lightweight-charts'
import { calculateMarketIndicatorData } from '../features/market/marketIndicatorData'
import {
  getMarketChartPriceFormat,
  getMarketChartVolumeFormat,
} from '../features/market/marketChartFormats'
import type { MarketIndicatorId } from '../features/market/marketIndicatorDefinitions'
import {
  marketIndicatorRegistryById,
} from '../features/market/marketIndicatorRegistry'
import {
  type MarketIndicatorAppearanceSettings,
  type MarketIndicatorSeriesKey,
} from '../features/market/marketIndicatorAppearance'
import {
  getMarketIndicatorSetting,
  type MarketIndicatorSettings,
} from '../features/market/marketIndicatorSettings'
import {
  type MarketMovingAverageLine,
} from '../features/market/marketMovingAverageSettings'
import { useMarketIndicatorCalculationInputs } from '../features/market/useMarketIndicatorCalculationInputs'
import {
  getChartTooltipPosition,
} from '../features/market/marketPricePresentation'
import type { Locale } from '../i18n/messages'
import type { MarketCandle } from '../lib/api/marketData'
import type { Translator } from '../types'
import { MarketCandleTooltip } from './MarketCandleTooltip'
import { MarketOverlayIndicatorLegend } from './MarketOverlayIndicatorLegend'
import {
  getChartPointerPosition,
  getHighlightCandleIndexes,
  getHighlightRangeKey,
  isValidHighlightRange,
  toCandlestickData,
  toVolumeData,
  type ChartHighlightRange,
} from './marketChartData'
import {
  createMarketChartSeries,
  type MarketChartSeries,
} from './marketChartSeries'
import { applyMarketChartSeriesData } from './marketChartRenderer'
import styles from './MarketCandlestickChart.module.css'

type MarketCandlestickChartProps = {
  activeIndicators: MarketIndicatorId[]
  candles: MarketCandle[]
  indicatorCandles: MarketCandle[]
  indicatorAppearanceSettings: MarketIndicatorAppearanceSettings
  indicatorSettings: MarketIndicatorSettings
  highlightLabel?: string
  highlightRange?: ChartHighlightRange | null
  locale: Locale
  movingAverageLines: MarketMovingAverageLine[]
  onLoadMoreAfter?: () => void
  onLoadMoreBefore?: () => void
  resetKey: string
  t: Translator
  volumeUnit?: string | null
}

type HighlightOverlay = {
  left: number
  width: number
}

type CandleTooltipState = {
  candle: MarketCandle
  left: number
  top: number
}

export function MarketCandlestickChart({
  activeIndicators,
  candles,
  indicatorCandles,
  indicatorAppearanceSettings,
  indicatorSettings,
  highlightLabel,
  highlightRange,
  locale,
  movingAverageLines,
  onLoadMoreAfter,
  onLoadMoreBefore,
  resetKey,
  t,
  volumeUnit,
}: MarketCandlestickChartProps) {
  const isActive = useCallback((indicator: MarketIndicatorId) => activeIndicators.includes(indicator), [activeIndicators])
  const setting = useCallback(
    (indicator: MarketIndicatorId, key: Parameters<typeof getMarketIndicatorSetting>[2]) => (
      getMarketIndicatorSetting(indicatorSettings, indicator, key)
    ),
    [indicatorSettings],
  )
  const appearance = useCallback(
    <Id extends MarketIndicatorId>(indicator: Id, seriesKey: MarketIndicatorSeriesKey<Id>) => (
      indicatorAppearanceSettings[indicator][seriesKey]
    ),
    [indicatorAppearanceSettings],
  )
  const showMovingAverage = isActive('sma')
  const showExponentialMovingAverage = isActive('ema')
  const showBollingerBands = isActive('bollinger')
  const containerRef = useRef<HTMLDivElement | null>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const seriesRef = useRef<MarketChartSeries | null>(null)
  const latestCandlesRef = useRef<MarketCandle[]>([])
  const candlesByTimeRef = useRef<Map<number, MarketCandle>>(new Map())
  const hasInitialRangeRef = useRef(false)
  const focusedHighlightKeyRef = useRef<string | null>(null)
  const onLoadMoreAfterRef = useRef(onLoadMoreAfter)
  const onLoadMoreBeforeRef = useRef(onLoadMoreBefore)
  const previousFirstTimeRef = useRef<number | null>(null)
  const updateHighlightOverlayRef = useRef<() => void>(() => undefined)
  const updateBollingerOverlayRef = useRef<() => void>(() => undefined)
  const candleData = useMemo(() => toCandlestickData(candles), [candles])
  const visibleStartTime = candles[0]?.time ?? Number.POSITIVE_INFINITY
  const volumeData = useMemo(() => toVolumeData(
    candles,
    appearance('volume', 'up'),
    appearance('volume', 'down'),
  ), [appearance, candles])
  const indicatorCalculationInputs = useMarketIndicatorCalculationInputs(
    indicatorAppearanceSettings,
    movingAverageLines,
  )
  const indicatorData = useMemo(() => calculateMarketIndicatorData({
    activeIndicators,
    appearanceSettings: indicatorCalculationInputs.appearanceSettings,
    candles: indicatorCandles,
    movingAverageLines: indicatorCalculationInputs.movingAverageLines,
    settings: indicatorSettings,
    visibleStartTime,
  }), [activeIndicators, indicatorCalculationInputs, indicatorCandles, indicatorSettings, visibleStartTime])
  const priceFormat = useMemo(() => getMarketChartPriceFormat(candles), [candles])
  const volumePriceFormat = useMemo(
    () => getMarketChartVolumeFormat(locale, volumeUnit),
    [locale, volumeUnit],
  )
  const priceFormatRef = useRef(priceFormat)
  const volumePriceFormatRef = useRef(volumePriceFormat)
  const [highlightOverlay, setHighlightOverlay] = useState<HighlightOverlay | null>(null)
  const [bollingerOverlayPath, setBollingerOverlayPath] = useState<string | null>(null)
  const [candleTooltip, setCandleTooltip] = useState<CandleTooltipState | null>(null)
  const lowerIndicatorPaneCount = activeIndicators.filter((indicator) => (
    marketIndicatorRegistryById[indicator].placement === 'pane'
  )).length
  const chartHeight = 640 + Math.max(0, lowerIndicatorPaneCount - 1) * 160

  useEffect(() => {
    latestCandlesRef.current = candles
    candlesByTimeRef.current = new Map(candles.map((candle) => [candle.time, candle]))
    setCandleTooltip((current) => {
      if (!current) {
        return null
      }

      const candle = candlesByTimeRef.current.get(current.candle.time)
      return candle ? { ...current, candle } : null
    })
  }, [candles])

  useEffect(() => {
    priceFormatRef.current = priceFormat
  }, [priceFormat])

  useEffect(() => {
    volumePriceFormatRef.current = volumePriceFormat
  }, [volumePriceFormat])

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

  const updateBollingerOverlay = useCallback(() => {
    const chart = chartRef.current
    const priceSeries = seriesRef.current?.bollingerUpperSeries
    const backgroundStyle = appearance('bollinger', 'background')

    if (!chart || !priceSeries || !showBollingerBands || !backgroundStyle.enabled) {
      setBollingerOverlayPath(null)
      return
    }

    const coordinates = indicatorData.bollinger.flatMap((point) => {
      const x = chart.timeScale().timeToCoordinate(point.time as UTCTimestamp)
      const upperY = priceSeries.priceToCoordinate(point.upper)
      const lowerY = priceSeries.priceToCoordinate(point.lower)
      return x === null || upperY === null || lowerY === null
        ? []
        : [{ lowerY, upperY, x }]
    })

    if (coordinates.length < 2) {
      setBollingerOverlayPath(null)
      return
    }

    const upperPath = coordinates.map(({ x, upperY }, index) => (
      `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${upperY.toFixed(2)}`
    )).join(' ')
    const lowerPath = coordinates.slice().reverse().map(({ x, lowerY }) => (
      `L ${x.toFixed(2)} ${lowerY.toFixed(2)}`
    )).join(' ')

    setBollingerOverlayPath(`${upperPath} ${lowerPath} Z`)
  }, [appearance, indicatorData.bollinger, showBollingerBands])

  useEffect(() => {
    updateHighlightOverlayRef.current = updateHighlightOverlay
  }, [updateHighlightOverlay])

  useEffect(() => {
    updateBollingerOverlayRef.current = updateBollingerOverlay
    updateBollingerOverlay()
  }, [updateBollingerOverlay])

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
        panes: {
          enableResize: true,
          separatorColor: 'rgba(225, 235, 248, 0.14)',
          separatorHoverColor: 'rgba(96, 165, 250, 0.42)',
        },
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


    const series = createMarketChartSeries(chart, priceFormatRef.current, volumePriceFormatRef.current)
    chartRef.current = chart
    seriesRef.current = series
    hasInitialRangeRef.current = false
    focusedHighlightKeyRef.current = null
    previousFirstTimeRef.current = null

    let overlayAnimationFrame: number | null = null
    const scheduleOverlayUpdate = () => {
      if (overlayAnimationFrame !== null) return
      overlayAnimationFrame = window.requestAnimationFrame(() => {
        overlayAnimationFrame = null
        updateHighlightOverlayRef.current()
        updateBollingerOverlayRef.current()
      })
    }

    const handleVisibleRangeChange = (range: LogicalRange | null) => {
      if (!range) {
        return
      }

      scheduleOverlayUpdate()

      if (!hasInitialRangeRef.current) {
        hasInitialRangeRef.current = true
        return
      }

      const barsInfo = series.candleSeries.barsInLogicalRange(range)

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

    const handleCrosshairMove = (parameter: MouseEventParams<Time>) => {
      if (typeof parameter.time !== 'number' || !parameter.point) {
        setCandleTooltip(null)
        return
      }

      const candle = candlesByTimeRef.current.get(parameter.time)

      if (!candle) {
        setCandleTooltip(null)
        return
      }

      const pointer = getChartPointerPosition(parameter, chart, container)
      setCandleTooltip({
        candle,
        ...getChartTooltipPosition({
          containerHeight: container.clientHeight,
          containerWidth: container.clientWidth,
          pointerX: pointer.x,
          pointerY: pointer.y,
        }),
      })
    }

    chart.timeScale().subscribeVisibleLogicalRangeChange(handleVisibleRangeChange)
    chart.subscribeCrosshairMove(handleCrosshairMove)
    scheduleOverlayUpdate()

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(handleVisibleRangeChange)
      chart.unsubscribeCrosshairMove(handleCrosshairMove)
      if (overlayAnimationFrame !== null) window.cancelAnimationFrame(overlayAnimationFrame)
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      focusedHighlightKeyRef.current = null
      previousFirstTimeRef.current = null
    }
  }, [resetKey])

  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) {
      return
    }

    const chart = chartRef.current
    const series = seriesRef.current
    const previousFirstTime = previousFirstTimeRef.current
    const visibleRange = chart.timeScale().getVisibleLogicalRange()
    const prependedBars =
      previousFirstTime === null ? 0 : candleData.findIndex((candle) => candle.time === previousFirstTime)

    applyMarketChartSeriesData({
      activeIndicators,
      appearanceSettings: indicatorAppearanceSettings,
      candleData,
      candles,
      chart,
      indicatorData,
      movingAverageLines,
      priceFormat,
      series,
      volumeData,
      volumePriceFormat,
    })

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
    window.requestAnimationFrame(updateBollingerOverlay)
  }, [
    activeIndicators,
    candleData,
    candles,
    highlightRange,
    indicatorAppearanceSettings,
    indicatorData,
    movingAverageLines,
    priceFormat,
    updateBollingerOverlay,
    updateHighlightOverlay,
    volumeData,
    volumePriceFormat,
  ])

  return (
    <div className={styles.chartShell}>
      <div className={styles.chart} ref={containerRef} style={{ height: `${chartHeight}px` }} />
      {bollingerOverlayPath ? (
        <svg aria-hidden="true" className={styles.bollingerOverlay}>
          <path
            d={bollingerOverlayPath}
            fill={appearance('bollinger', 'background').color}
            fillOpacity="0.1"
          />
        </svg>
      ) : null}
      <MarketOverlayIndicatorLegend
        bollingerMultiplier={setting('bollinger', 'multiplier')}
        bollingerPeriod={setting('bollinger', 'period')}
        bollingerStyles={indicatorAppearanceSettings.bollinger}
        emaStyles={indicatorAppearanceSettings.ema}
        movingAverageLines={movingAverageLines}
        showBollingerBands={showBollingerBands}
        showExponentialMovingAverage={showExponentialMovingAverage}
        showMovingAverage={showMovingAverage}
        t={t}
      />
      {candleTooltip ? (
        <MarketCandleTooltip
          candle={candleTooltip.candle}
          locale={locale}
          position={{ left: candleTooltip.left, top: candleTooltip.top }}
          t={t}
          volumeUnit={volumeUnit}
        />
      ) : null}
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
