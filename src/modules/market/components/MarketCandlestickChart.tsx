import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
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
import { calculateMarketIndicatorData } from '../model/marketIndicatorData'
import { bindMarketChartGestures } from '../model/marketChartGestures'
import {
  getMarketChartPriceFormat,
  getMarketChartVolumeFormat,
} from '../model/marketChartFormats'
import type { MarketIndicatorId } from '../model/marketIndicatorDefinitions'
import {
  marketIndicatorRegistryById,
} from '../model/marketIndicatorRegistry'
import {
  type MarketIndicatorAppearanceSettings,
  type MarketIndicatorSeriesKey,
} from '../model/marketIndicatorAppearance'
import {
  getMarketIndicatorSetting,
  type MarketIndicatorSettings,
} from '../model/marketIndicatorSettings'
import {
  type MarketMovingAverageLine,
} from '../model/marketMovingAverageSettings'
import { useMarketIndicatorCalculationInputs } from '../model/useMarketIndicatorCalculationInputs'
import {
  getChartTooltipPosition,
} from '../model/marketPricePresentation'
import type { Locale } from '../../../shared/i18n/schema'
import type { MarketCandle } from '../api/marketData'
import type { Translator } from '../../../shared/types'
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
  getMarketChartSeriesTopologyKey,
  type MarketChartSeries,
} from './marketChartSeries'
import {
  applyMarketChartPaneLayout,
  applyMarketChartSeriesData,
} from './marketChartRenderer'
import {
  getMarketChartLoadDemand,
  type MarketChartLoadDirection,
} from './marketChartLazyLoading'
import { getRestoredVisibleLogicalRange } from './marketChartViewport'
import { deferMarketChartUpdatesUntilIdle } from './marketChartUpdates'
import { alignMarketChartPriceAxes } from './marketChartPriceAxis'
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
  onLoadMoreAfter?: (minimumCandleCount?: number) => void
  onLoadMoreBefore?: (minimumCandleCount?: number) => void
  resetKey: string
  t: Translator
  volumeUnit?: string | null
}

type TooltipPosition = {
  left: number
  top: number
}

type PreservedVisibleTimeRange = {
  range: { from: Time; to: Time }
  resetKey: string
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
  const previousCandlesRef = useRef<MarketCandle[]>([])
  const chartUpdatesRef = useRef<ReturnType<typeof deferMarketChartUpdatesUntilIdle> | null>(null)
  const preservedVisibleTimeRangeRef = useRef<PreservedVisibleTimeRange | null>(null)
  const isApplyingChartUpdateRef = useRef(false)
  const chartUpdateGenerationRef = useRef(0)
  const updateHighlightOverlayRef = useRef<() => void>(() => undefined)
  const updateBollingerOverlayRef = useRef<() => void>(() => undefined)
  const schedulePriceAxisAlignmentRef = useRef<() => void>(() => undefined)
  const highlightOverlayRef = useRef<HTMLDivElement | null>(null)
  const bollingerOverlayPathRef = useRef<SVGPathElement | null>(null)
  const tooltipElementRef = useRef<HTMLElement | null>(null)
  const tooltipPositionRef = useRef<TooltipPosition | null>(null)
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
  const seriesTopologyKey = useMemo(() => getMarketChartSeriesTopologyKey(
    activeIndicators,
    indicatorAppearanceSettings,
    movingAverageLines,
  ), [activeIndicators, indicatorAppearanceSettings, movingAverageLines])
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
  const seriesCreationOptionsRef = useRef({
    activeIndicators,
    appearanceSettings: indicatorAppearanceSettings,
    movingAverageLines,
  })
  const [tooltipCandle, setTooltipCandle] = useState<MarketCandle | null>(null)
  const bollingerBackgroundStyle = appearance('bollinger', 'background')
  const showBollingerBackground = showBollingerBands && bollingerBackgroundStyle.enabled
  const lowerIndicatorPaneCount = activeIndicators.filter((indicator) => (
    marketIndicatorRegistryById[indicator].placement === 'pane'
  )).length
  const chartHeight = 736 + Math.max(0, lowerIndicatorPaneCount - 1) * 184

  useEffect(() => {
    seriesCreationOptionsRef.current = {
      activeIndicators,
      appearanceSettings: indicatorAppearanceSettings,
      movingAverageLines,
    }
  }, [activeIndicators, indicatorAppearanceSettings, movingAverageLines])

  const beginChartUpdate = useCallback(() => {
    isApplyingChartUpdateRef.current = true
    chartUpdateGenerationRef.current += 1
    return chartUpdateGenerationRef.current
  }, [])

  const finishChartUpdate = useCallback((generation: number) => {
    window.requestAnimationFrame(() => {
      if (chartUpdateGenerationRef.current === generation) {
        isApplyingChartUpdateRef.current = false
      }
    })
  }, [])

  const applyTooltipPosition = useCallback(() => {
    const element = tooltipElementRef.current
    const position = tooltipPositionRef.current
    if (!element || !position) return
    element.style.transform = `translate3d(${position.left}px, ${position.top}px, 0)`
  }, [])

  useEffect(() => {
    applyTooltipPosition()
  }, [applyTooltipPosition, tooltipCandle])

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
    const overlay = highlightOverlayRef.current
    const latestCandles = latestCandlesRef.current
    const highlightStartTime = highlightRange?.highlightStartTime
    const highlightEndTime = highlightRange?.highlightEndTime

    if (!chart || !container || !overlay || latestCandles.length === 0 || !isValidHighlightRange(highlightRange)) {
      if (overlay) overlay.style.display = 'none'
      return
    }

    const indexes = getHighlightCandleIndexes(latestCandles, {
      highlightEndTime,
      highlightStartTime,
    })

    if (!indexes) {
      overlay.style.display = 'none'
      return
    }

    const startCoordinate = chart.timeScale().logicalToCoordinate(indexes.startIndex as Logical)
    const endCoordinate = chart.timeScale().logicalToCoordinate(indexes.endIndex as Logical)

    if (startCoordinate === null || endCoordinate === null) {
      overlay.style.display = 'none'
      return
    }

    const halfBarSpacing = chart.timeScale().options().barSpacing / 2
    const containerWidth = container.clientWidth
    const start = Math.min(startCoordinate, endCoordinate) - halfBarSpacing
    const end = Math.max(startCoordinate, endCoordinate) + halfBarSpacing
    const left = Math.max(0, start)
    const right = Math.min(containerWidth, end)

    if (right <= 0 || left >= containerWidth || right <= left) {
      overlay.style.display = 'none'
      return
    }

    overlay.style.display = 'block'
    overlay.style.left = `${left}px`
    overlay.style.width = `${Math.max(3, right - left)}px`
  }, [highlightRange])

  const updateBollingerOverlay = useCallback(() => {
    const chart = chartRef.current
    const priceSeries = seriesRef.current?.candleSeries
    const pathElement = bollingerOverlayPathRef.current

    if (!chart || !priceSeries || !pathElement || !showBollingerBackground) {
      pathElement?.setAttribute('d', '')
      return
    }

    const visiblePoints = selectVisibleOverlayPoints(
      indicatorData.bollinger,
      chart.timeScale().getVisibleRange(),
    )
    const coordinates = visiblePoints.flatMap((point) => {
      const x = chart.timeScale().timeToCoordinate(point.time as UTCTimestamp)
      const upperY = priceSeries.priceToCoordinate(point.upper)
      const lowerY = priceSeries.priceToCoordinate(point.lower)
      return x === null || upperY === null || lowerY === null
        ? []
        : [{ lowerY, upperY, x }]
    })

    if (coordinates.length < 2) {
      pathElement.setAttribute('d', '')
      return
    }

    const upperPath = coordinates.map(({ x, upperY }, index) => (
      `${index === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${upperY.toFixed(2)}`
    )).join(' ')
    const lowerPath = coordinates.slice().reverse().map(({ x, lowerY }) => (
      `L ${x.toFixed(2)} ${lowerY.toFixed(2)}`
    )).join(' ')

    pathElement.setAttribute('d', `${upperPath} ${lowerPath} Z`)
  }, [indicatorData.bollinger, showBollingerBackground])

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
        // Attribution and the TradingView link are provided by the public BusinessFooter.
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
        borderVisible: false,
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

    const unbindGestures = bindMarketChartGestures(chart, container)
    const chartUpdates = deferMarketChartUpdatesUntilIdle(container)
    chartUpdatesRef.current = chartUpdates
    const series = createMarketChartSeries({
      chart,
      priceFormat: priceFormatRef.current,
      volumePriceFormat: volumePriceFormatRef.current,
      ...seriesCreationOptionsRef.current,
    })
    chartRef.current = chart
    seriesRef.current = series
    hasInitialRangeRef.current = false
    focusedHighlightKeyRef.current = null
    previousCandlesRef.current = []
    tooltipPositionRef.current = null
    isApplyingChartUpdateRef.current = false
    chartUpdateGenerationRef.current += 1

    let overlayAnimationFrame: number | null = null
    let priceAxisAlignmentTimer: number | null = null
    let tooltipAnimationFrame: number | null = null
    let pendingTooltip: { candle: MarketCandle; position: TooltipPosition } | null = null
    let previousVisibleRangeCenter: number | null = null
    const scheduleOverlayUpdate = () => {
      if (overlayAnimationFrame !== null) return
      overlayAnimationFrame = window.requestAnimationFrame(() => {
        overlayAnimationFrame = null
        updateHighlightOverlayRef.current()
        updateBollingerOverlayRef.current()
      })
    }
    const schedulePriceAxisAlignment = () => {
      if (priceAxisAlignmentTimer !== null) window.clearTimeout(priceAxisAlignmentTimer)
      priceAxisAlignmentTimer = window.setTimeout(() => {
        priceAxisAlignmentTimer = null
        alignMarketChartPriceAxes(container)
      }, 80)
    }
    schedulePriceAxisAlignmentRef.current = schedulePriceAxisAlignment
    const axisResizeObserver = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(schedulePriceAxisAlignment)
    if (container.parentElement) axisResizeObserver?.observe(container.parentElement)
    container.querySelectorAll('table tr').forEach((row) => {
      if (row.children.length >= 3) axisResizeObserver?.observe(row.lastElementChild!)
    })
    window.addEventListener('resize', schedulePriceAxisAlignment)
    container.addEventListener('touchend', schedulePriceAxisAlignment, true)
    container.addEventListener('mouseup', schedulePriceAxisAlignment, true)

    const requestMissingCandles = (
      range: LogicalRange,
      preferredDirection: MarketChartLoadDirection | null,
    ) => {
      // The loader may already have newer candles than the rendered series.
      // Do not request another batch against the old viewport in that interval.
      if (chartUpdates.hasPendingUpdate()) return
      const barsInfo = series.candleSeries.barsInLogicalRange(range)

      if (!barsInfo) {
        return
      }

      const demand = getMarketChartLoadDemand({
        barsAfter: barsInfo.barsAfter,
        barsBefore: barsInfo.barsBefore,
        preferredDirection,
        visibleRange: range,
      })

      if (!demand) {
        return
      }

      if (demand.direction === 'before') {
        onLoadMoreBeforeRef.current?.(demand.minimumCandleCount)
      } else {
        onLoadMoreAfterRef.current?.(demand.minimumCandleCount)
      }
    }

    const handleVisibleRangeChange = (range: LogicalRange | null) => {
      if (!range) {
        return
      }

      chartUpdates.visibleRangeChanged()
      if (isApplyingChartUpdateRef.current) {
        return
      }

      scheduleOverlayUpdate()
      schedulePriceAxisAlignment()

      if (!hasInitialRangeRef.current) {
        hasInitialRangeRef.current = true
        previousVisibleRangeCenter = (range.from + range.to) / 2
        return
      }

      const visibleRangeCenter = (range.from + range.to) / 2
      const preferredDirection = previousVisibleRangeCenter === null
        ? null
        : visibleRangeCenter < previousVisibleRangeCenter
          ? 'before'
          : visibleRangeCenter > previousVisibleRangeCenter
            ? 'after'
            : null
      previousVisibleRangeCenter = visibleRangeCenter
      requestMissingCandles(range, preferredDirection)
    }

    const handleCrosshairMove = (parameter: MouseEventParams<Time>) => {
      if (typeof parameter.time !== 'number' || !parameter.point) {
        scheduleTooltipUpdate(null)
        return
      }

      const candle = candlesByTimeRef.current.get(parameter.time)

      if (!candle) {
        scheduleTooltipUpdate(null)
        return
      }

      const pointer = getChartPointerPosition(parameter, chart, container)
      scheduleTooltipUpdate({
        candle,
        position: getChartTooltipPosition({
          containerHeight: container.clientHeight,
          containerWidth: container.clientWidth,
          pointerX: pointer.x,
          pointerY: pointer.y,
        }),
      })
    }

    function scheduleTooltipUpdate(nextTooltip: typeof pendingTooltip) {
      pendingTooltip = nextTooltip
      if (tooltipAnimationFrame !== null) return
      tooltipAnimationFrame = window.requestAnimationFrame(() => {
        tooltipAnimationFrame = null
        if (!pendingTooltip) {
          tooltipPositionRef.current = null
          setTooltipCandle(null)
          return
        }

        tooltipPositionRef.current = pendingTooltip.position
        setTooltipCandle((current) => (
          current?.time === pendingTooltip?.candle.time ? current : pendingTooltip?.candle ?? null
        ))
        applyTooltipPosition()
      })
    }

    chart.timeScale().subscribeVisibleLogicalRangeChange(handleVisibleRangeChange)
    chart.subscribeCrosshairMove(handleCrosshairMove)
    scheduleOverlayUpdate()
    schedulePriceAxisAlignment()

    return () => {
      const visibleTimeRange = chart.timeScale().getVisibleRange()
      if (visibleTimeRange) {
        preservedVisibleTimeRangeRef.current = {
          range: visibleTimeRange,
          resetKey,
        }
      }
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(handleVisibleRangeChange)
      chart.unsubscribeCrosshairMove(handleCrosshairMove)
      if (overlayAnimationFrame !== null) window.cancelAnimationFrame(overlayAnimationFrame)
      if (priceAxisAlignmentTimer !== null) window.clearTimeout(priceAxisAlignmentTimer)
      schedulePriceAxisAlignmentRef.current = () => undefined
      axisResizeObserver?.disconnect()
      window.removeEventListener('resize', schedulePriceAxisAlignment)
      container.removeEventListener('touchend', schedulePriceAxisAlignment, true)
      container.removeEventListener('mouseup', schedulePriceAxisAlignment, true)
      if (tooltipAnimationFrame !== null) window.cancelAnimationFrame(tooltipAnimationFrame)
      chartUpdates.dispose()
      chartUpdatesRef.current = null
      unbindGestures()
      chart.remove()
      chartRef.current = null
      seriesRef.current = null
      focusedHighlightKeyRef.current = null
      previousCandlesRef.current = []
      isApplyingChartUpdateRef.current = false
      chartUpdateGenerationRef.current += 1
    }
  }, [applyTooltipPosition, resetKey, seriesTopologyKey])

  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) {
      return
    }

    const generation = beginChartUpdate()
    applyMarketChartPaneLayout({
      activeIndicators,
      chart: chartRef.current,
      series: seriesRef.current,
    })
    finishChartUpdate(generation)
  }, [activeIndicators, beginChartUpdate, finishChartUpdate, resetKey, seriesTopologyKey])

  useEffect(() => {
    if (!chartRef.current || !seriesRef.current) {
      return
    }

    chartUpdatesRef.current?.schedule(() => {
      if (!chartRef.current || !seriesRef.current) return
      const chart = chartRef.current
      const series = seriesRef.current
      const visibleRange = chart.timeScale().getVisibleLogicalRange()
      const visibleTimeRange = chart.timeScale().getVisibleRange()
      const restoredVisibleRange = getRestoredVisibleLogicalRange(
        previousCandlesRef.current,
        candles,
        visibleRange,
      )
      const generation = beginChartUpdate()
      latestCandlesRef.current = candles
      candlesByTimeRef.current = new Map(candles.map((candle) => [candle.time, candle]))
      setTooltipCandle((current) => current ? candlesByTimeRef.current.get(current.time) ?? null : null)
      updateBollingerOverlayRef.current = updateBollingerOverlay

      applyMarketChartSeriesData({
        appearanceSettings: indicatorAppearanceSettings,
        candleData,
        candles,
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
        hasInitialRangeRef.current = true
      } else if (!hasInitialRangeRef.current && candleData.length > 0) {
        const preservedVisibleTimeRange = preservedVisibleTimeRangeRef.current
        if (preservedVisibleTimeRange?.resetKey === resetKey) {
          chart.timeScale().setVisibleRange(preservedVisibleTimeRange.range)
        } else {
          chart.timeScale().fitContent()
        }
        preservedVisibleTimeRangeRef.current = null
        hasInitialRangeRef.current = true
      } else if (restoredVisibleRange) {
        chart.timeScale().setVisibleLogicalRange(restoredVisibleRange)
      } else if (visibleTimeRange) {
        chart.timeScale().setVisibleRange(visibleTimeRange)
      }

      previousCandlesRef.current = candles
      finishChartUpdate(generation)
      window.requestAnimationFrame(updateHighlightOverlay)
      window.requestAnimationFrame(updateBollingerOverlay)
      schedulePriceAxisAlignmentRef.current()
    })
  }, [
    activeIndicators,
    beginChartUpdate,
    candleData,
    candles,
    highlightRange,
    indicatorAppearanceSettings,
    indicatorData,
    finishChartUpdate,
    movingAverageLines,
    priceFormat,
    resetKey,
    updateBollingerOverlay,
    updateHighlightOverlay,
    volumeData,
    volumePriceFormat,
  ])

  return (
    <div className={styles.chartShell} style={{ '--market-chart-height': `${chartHeight}px` } as CSSProperties}>
      <div className={styles.chart} ref={containerRef} />
      {showBollingerBackground ? (
        <svg aria-hidden="true" className={styles.bollingerOverlay}>
          <path
            d=""
            fill={bollingerBackgroundStyle.color}
            fillOpacity="0.1"
            ref={bollingerOverlayPathRef}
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
      {tooltipCandle ? (
        <MarketCandleTooltip
          candle={tooltipCandle}
          locale={locale}
          ref={tooltipElementRef}
          t={t}
          volumeUnit={volumeUnit}
        />
      ) : null}
      {isValidHighlightRange(highlightRange) ? (
        <div
          aria-hidden="true"
          className={styles.highlightRange}
          ref={highlightOverlayRef}
          style={{ display: 'none' }}
        >
          {highlightLabel ? <span>{highlightLabel}</span> : null}
        </div>
      ) : null}
    </div>
  )
}

function selectVisibleOverlayPoints<Point extends { time: number }>(
  points: Point[],
  visibleRange: { from: Time; to: Time } | null,
) {
  if (
    points.length === 0 ||
    !visibleRange ||
    typeof visibleRange.from !== 'number' ||
    typeof visibleRange.to !== 'number'
  ) {
    return points
  }

  let startIndex = 0
  let endIndex = points.length

  while (startIndex < endIndex) {
    const middle = Math.floor((startIndex + endIndex) / 2)
    if (points[middle].time < visibleRange.from) startIndex = middle + 1
    else endIndex = middle
  }

  const firstVisibleIndex = Math.max(0, startIndex - 1)
  startIndex = firstVisibleIndex
  endIndex = points.length

  while (startIndex < endIndex) {
    const middle = Math.floor((startIndex + endIndex) / 2)
    if (points[middle].time <= visibleRange.to) startIndex = middle + 1
    else endIndex = middle
  }

  return points.slice(firstVisibleIndex, Math.min(points.length, startIndex + 1))
}
