import { useEffect, useRef } from 'react'
import {
  CandlestickSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  type SeriesMarker,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { JournalEventChart } from '../api/tradingJournal.ts'
import type { Locale } from '../../../shared/i18n/schema'
import type { Translator } from '../../../shared/types'
import styles from './TradingJournal.module.css'

export function JournalCandlestickChart({ chart, locale, t }: {
  chart: JournalEventChart
  locale: Locale
  t: Translator
}) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    const candles = chart.candles.slice(-120)
    if (!container || !candles.length) return

    const instance = createChart(container, {
      autoSize: true,
      grid: {
        horzLines: { color: 'rgba(225, 235, 248, 0.08)' },
        vertLines: { color: 'rgba(225, 235, 248, 0.06)' },
      },
      layout: {
        attributionLogo: false,
        background: { color: '#081421', type: ColorType.Solid },
        fontFamily: 'Inter, system-ui, sans-serif',
        textColor: 'rgba(232, 240, 250, 0.72)',
      },
      localization: { locale: locale === 'ko' ? 'ko-KR' : 'en-US' },
      rightPriceScale: { borderColor: 'rgba(225, 235, 248, 0.14)' },
      timeScale: {
        borderColor: 'rgba(225, 235, 248, 0.14)',
        rightOffset: 4,
        secondsVisible: chart.timeframe === '5m',
        timeVisible: true,
      },
    })
    const series = instance.addSeries(CandlestickSeries, {
      borderDownColor: '#f36d78',
      borderUpColor: '#34d399',
      downColor: '#f36d78',
      lastValueVisible: false,
      priceLineVisible: false,
      wickDownColor: '#f36d78',
      wickUpColor: '#34d399',
      upColor: '#34d399',
    })
    series.setData(candles.map((candle) => ({
      close: candle.close,
      high: candle.high,
      low: candle.low,
      open: candle.open,
      time: candle.time as UTCTimestamp,
    })))
    const seriesMarkers: SeriesMarker<UTCTimestamp>[] = chart.markers.map((marker) => ({
      color: marker.orderSide === 'BUY' ? '#34d399' : '#f36d78',
      position: marker.orderSide === 'BUY' ? 'belowBar' : 'aboveBar',
      shape: marker.orderSide === 'BUY' ? 'arrowUp' : 'arrowDown',
      text: `${marker.eventType} · ${marker.orderSide}`,
      time: findCandleTime(candles, marker.executedAtEpochMs / 1000) as UTCTimestamp,
    }))
    createSeriesMarkers(series, seriesMarkers)
    instance.timeScale().fitContent()

    return () => instance.remove()
  }, [chart, locale])

  if (!chart.candles.length) {
    return <div className={styles.chartEmpty}>{t('journal.chart.empty')}</div>
  }

  return (
    <div className={styles.chartFrame}>
      <div aria-label={`${chart.timeframe} candlestick chart`} className={styles.chartCanvas} ref={containerRef} />
      <div className={styles.markerList}>
        {chart.markers.map((marker) => (
          <div className={styles.markerItem} data-side={marker.orderSide} key={marker.id}>
            <strong>{t(`journal.event.${marker.eventType}`)}</strong>
            <span>{t(`journal.event.${marker.orderSide}`)}</span>
            <time dateTime={new Date(marker.executedAtEpochMs).toISOString()}>{formatExactTime(marker.executedAtEpochMs, locale)}</time>
            <span>{formatNumber(marker.price, locale)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function findCandleTime(candles: JournalEventChart['candles'], eventEpochSeconds: number) {
  return candles.reduce((candidate, candle) => (
    candle.time <= eventEpochSeconds && candle.time >= candidate ? candle.time : candidate
  ), candles[0]?.time ?? Math.floor(eventEpochSeconds))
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
