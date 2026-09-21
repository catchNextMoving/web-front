import { useEffect, useRef, type CSSProperties } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  LineSeries,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import type {
  JournalEventChart,
} from '../api/tradingJournal.ts'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import {
  journalMarkerPalette,
  prepareJournalCandles,
  resolveJournalPriceFormat,
  resolveMarkerCandleTime,
} from './journalChartPresentation.ts'
import styles from './TradingJournal.module.css'

type MarkerCssProperties = CSSProperties & {
  '--marker-border': string
  '--marker-fill': string
}

export function JournalCandlestickChart({ chart, locale, t }: {
  chart: JournalEventChart
  locale: Locale
  t: Translator
}) {
  const containerRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const markerBorderSeriesRef = useRef<Array<ISeriesApi<'Line'>>>([])
  const markerFillSeriesRef = useRef<Array<ISeriesApi<'Line'>>>([])
  const hasCandles = chart.candles.length > 0

  useEffect(() => {
    const container = containerRef.current
    if (!container || !hasCandles) return

    const instance = createChart(container, {
      autoSize: true,
      grid: {
        horzLines: { color: 'rgba(225, 235, 248, 0.09)' },
        vertLines: { color: 'rgba(225, 235, 248, 0.055)' },
      },
      layout: {
        attributionLogo: false,
        background: { color: '#07131f', type: ColorType.Solid },
        fontFamily: 'Inter, system-ui, sans-serif',
        textColor: 'rgba(232, 240, 250, 0.76)',
      },
      rightPriceScale: {
        borderColor: 'rgba(148, 190, 220, 0.28)',
        borderVisible: true,
        ensureEdgeTickMarksVisible: true,
        entireTextOnly: true,
        minimumWidth: 84,
        scaleMargins: { bottom: 0.12, top: 0.1 },
        ticksVisible: true,
        visible: true,
      },
      timeScale: {
        borderColor: 'rgba(148, 190, 220, 0.24)',
        rightOffset: 5,
        timeVisible: true,
      },
    })
    const series = instance.addSeries(CandlestickSeries, {
      borderDownColor: '#fb7185',
      borderUpColor: '#2dd4bf',
      downColor: '#f05f73',
      lastValueVisible: false,
      priceLineVisible: false,
      wickDownColor: '#fb7185',
      wickUpColor: '#2dd4bf',
      upColor: '#2dd4bf',
    })
    const borderSeries = Array.from({ length: 2 }, () => instance.addSeries(LineSeries, {
      crosshairMarkerVisible: false, lastValueVisible: false, lineVisible: false,
      pointMarkersRadius: 7, pointMarkersVisible: true, priceLineVisible: false,
    }))
    const fillSeries = Array.from({ length: 2 }, () => instance.addSeries(LineSeries, {
      crosshairMarkerVisible: false, lastValueVisible: false, lineVisible: false,
      pointMarkersRadius: 4, pointMarkersVisible: true, priceLineVisible: false,
    }))
    chartRef.current = instance
    candleSeriesRef.current = series
    markerBorderSeriesRef.current = borderSeries
    markerFillSeriesRef.current = fillSeries

    return () => {
      chartRef.current = null
      candleSeriesRef.current = null
      markerBorderSeriesRef.current = []
      markerFillSeriesRef.current = []
      instance.remove()
    }
  }, [hasCandles])

  useEffect(() => {
    chartRef.current?.applyOptions({ localization: { locale: locale === 'ko' ? 'ko-KR' : 'en-US' } })
  }, [locale])

  useEffect(() => {
    const instance = chartRef.current
    const candleSeries = candleSeriesRef.current
    const borderSeries = markerBorderSeriesRef.current
    const fillSeries = markerFillSeriesRef.current
    if (!instance || !candleSeries || borderSeries.length < 2 || fillSeries.length < 2 || !chart.candles.length) return

    const presentedCandles = prepareJournalCandles(chart)
    const priceFormat = resolveJournalPriceFormat(presentedCandles, chart.markers)
    candleSeries.applyOptions({ priceFormat })
    candleSeries.setData(presentedCandles.map((candle) => ({
      close: candle.close,
      high: candle.high,
      low: candle.low,
      open: candle.open,
      time: candle.time as UTCTimestamp,
      ...(candle.continuation ? candle.close >= candle.open ? {
        borderColor: 'rgba(45, 212, 191, 0.38)', color: 'rgba(45, 212, 191, 0.22)', wickColor: 'rgba(45, 212, 191, 0.34)',
      } : {
        borderColor: 'rgba(251, 113, 133, 0.38)', color: 'rgba(251, 113, 133, 0.22)', wickColor: 'rgba(251, 113, 133, 0.34)',
      } : {}),
    })))
    chart.markers.slice(0, 2).forEach((marker, index) => {
      const markerTime = resolveMarkerCandleTime(presentedCandles, marker.executedAtEpochMs)
      if (markerTime !== null) {
        const palette = journalMarkerPalette(marker)
        const point = [{ time: markerTime as UTCTimestamp, value: marker.price }]
        borderSeries[index].applyOptions({ color: palette.border, priceFormat })
        fillSeries[index].applyOptions({ color: palette.fill, priceFormat })
        borderSeries[index].setData(point)
        fillSeries[index].setData(point)
      } else {
        borderSeries[index].setData([])
        fillSeries[index].setData([])
      }
    })
    for (let index = chart.markers.length; index < 2; index += 1) {
      borderSeries[index].setData([])
      fillSeries[index].setData([])
    }
    instance.timeScale().applyOptions({ secondsVisible: chart.timeframe === '5m' })
    instance.timeScale().fitContent()
  }, [chart])

  if (!hasCandles) {
    return <div className={styles.chartEmpty}>{t('journal.chart.empty')}</div>
  }

  const presentedCandles = prepareJournalCandles(chart)
  const hasContinuation = presentedCandles.some((candle) => candle.continuation)
  const markerAvailability = chart.markers.map((marker) => ({
    available: resolveMarkerCandleTime(presentedCandles, marker.executedAtEpochMs) !== null,
    marker,
  })).filter(({ available, marker }) => marker.eventType !== 'FINAL_EXIT' || available)

  return (
    <div className={styles.chartFrame}>
      <div aria-label={`${chart.timeframe} candlestick chart`} className={styles.chartCanvas} ref={containerRef} />
      <div className={styles.markerList}>
        {hasContinuation ? <div className={styles.continuationLegend}>
          <span aria-hidden="true" />{t('journal.chart.continuation')}
        </div> : null}
        {markerAvailability.map(({ available, marker }) => {
          const palette = journalMarkerPalette(marker)
          const markerStyle: MarkerCssProperties = {
            '--marker-border': palette.border,
            '--marker-fill': palette.fill,
          }
          return (
            <div className={styles.markerItem} data-available={available} key={marker.id} style={markerStyle}>
              <span aria-hidden="true" className={styles.markerDot} />
              <strong>{t(`journal.event.${marker.eventType}`)}</strong>
              <span>{t(`journal.event.${marker.orderSide}`)}</span>
              <time dateTime={new Date(marker.executedAtEpochMs).toISOString()}>{formatExactTime(marker.executedAtEpochMs, locale)}</time>
              <span>{formatNumber(marker.price, locale)}</span>
              {!available ? <small>{t('journal.chart.markerUnavailable')}</small> : null}
            </div>
          )
        })}
      </div>
    </div>
  )
}

function formatExactTime(value: number, locale: Locale) {
  return new Intl.DateTimeFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    day: '2-digit',
    fractionalSecondDigits: 3,
    hour: '2-digit',
    minute: '2-digit',
    month: 'short',
    second: '2-digit',
    year: 'numeric',
  }).format(new Date(value))
}

function formatNumber(value: number, locale: Locale) {
  return new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', { maximumFractionDigits: 8 }).format(value)
}
