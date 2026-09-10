import { useMemo } from 'react'
import type { Locale } from '../../../shared/i18n/schema'
import type { MarketCandle, MarketListing, MarketTimeframe } from '../api/marketData'
import type { Translator } from '../../../shared/types'
import { getInstrumentTypeLabel, getMarketListingStatusLabel } from '../model/marketLabels'
import {
  getMarketCandleMetrics,
  getMarketPriceFractionDigits,
} from '../model/marketPricePresentation'
import styles from './MarketChartMetrics.module.css'

type MarketChartMetricsProps = {
  candles: MarketCandle[]
  listing: MarketListing | null
  locale: Locale
  t: Translator
  timeframe: MarketTimeframe
}

export function MarketChartMetrics({
  candles,
  listing,
  locale,
  t,
  timeframe,
}: MarketChartMetricsProps) {
  const numberLocale = locale === 'ko' ? 'ko-KR' : 'en-US'
  const metrics = useMemo(() => getMarketCandleMetrics(candles), [candles])
  const priceFractionDigits = useMemo(() => getMarketPriceFractionDigits(candles), [candles])
  const formatPrice = useMemo(() => new Intl.NumberFormat(numberLocale, {
    maximumFractionDigits: priceFractionDigits,
    minimumFractionDigits: 2,
  }), [numberLocale, priceFractionDigits])
  const formatVolume = useMemo(() => new Intl.NumberFormat(numberLocale, {
    notation: 'compact',
  }), [numberLocale])
  const volumeUnit = listing?.baseSymbol
  const formattedVolume = `${formatVolume.format(metrics.volume)}${volumeUnit ? ` ${volumeUnit}` : ''}`

  return (
    <section
      className={styles.metricStrip}
      aria-label={t('marketChart.title')}
      data-trading-supported={listing?.tradingSupported ?? undefined}
    >
      <div className={styles.marketIdentity}>
        <span>{listing?.displayName ?? '-'}</span>
        <strong>{timeframe}</strong>
        {listing && !listing.tradingSupported ? (
          <span className={styles.unsupportedStatus}>
            {t('marketChart.tradingUnsupported')} · {getMarketListingStatusLabel(listing.status, t)}
          </span>
        ) : null}
        {listing ? (
          <small className={styles.marketMetadata}>
            {listing.exchange} / {getInstrumentTypeLabel(listing.instrumentType, t)}
          </small>
        ) : null}
      </div>
      <div className={styles.metrics}>
        <Metric label={t('marketChart.latestClose')} tone="closeTone" value={formatPrice.format(metrics.lastPrice)} />
        <Metric label={t('marketChart.rangeHigh')} tone="highTone" value={formatPrice.format(metrics.high)} />
        <Metric label={t('marketChart.rangeLow')} tone="lowTone" value={formatPrice.format(metrics.low)} />
        <Metric label={t('marketChart.rangeTotalVolume')} tone="volumeTone" value={formattedVolume} />
      </div>
    </section>
  )
}

function Metric({
  label,
  tone,
  value,
}: {
  label: string
  tone: 'closeTone' | 'highTone' | 'lowTone' | 'volumeTone'
  value: string
}) {
  return (
    <div className={`${styles.metric} ${styles[tone]}`}>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}
