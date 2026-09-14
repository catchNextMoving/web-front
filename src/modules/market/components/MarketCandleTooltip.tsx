import { forwardRef, memo } from 'react'
import {
  getCandleChangePercent,
  getMarketPriceFractionDigits,
} from '../model/marketPricePresentation'
import type { Locale } from '../../../shared/i18n/schema'
import type { MarketCandle } from '../api/marketData'
import type { Translator } from '../../../shared/types'
import styles from './MarketCandlestickChart.module.css'

export const MarketCandleTooltip = memo(forwardRef<HTMLElement, {
  candle: MarketCandle
  locale: Locale
  t: Translator
  volumeUnit?: string | null
}>(function MarketCandleTooltip({
  candle,
  locale,
  t,
  volumeUnit,
}, ref) {
  const fractionDigits = getMarketPriceFractionDigits([candle])
  const numberLocale = locale === 'ko' ? 'ko-KR' : 'en-US'
  const changePercent = getCandleChangePercent(candle)
  const priceFormatter = new Intl.NumberFormat(numberLocale, {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 2,
  })
  const volumeFormatter = new Intl.NumberFormat(numberLocale, {
    maximumFractionDigits: 4,
  })
  const dateTimeFormatter = new Intl.DateTimeFormat(numberLocale, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const changeTone = changePercent >= 0 ? styles.positive : styles.negative

  return (
    <aside className={styles.candleTooltip} ref={ref}>
      <div className={styles.tooltipHeader}>
        <time dateTime={new Date(candle.time * 1000).toISOString()}>
          {dateTimeFormatter.format(candle.time * 1000)}
        </time>
      </div>
      <dl className={styles.tooltipValues}>
        <TooltipValue label={t('marketChart.open')} value={priceFormatter.format(candle.open)} />
        <TooltipValue label={t('marketChart.high')} value={priceFormatter.format(candle.high)} />
        <TooltipValue label={t('marketChart.low')} value={priceFormatter.format(candle.low)} />
        <TooltipValue label={t('marketChart.close')} value={priceFormatter.format(candle.close)} />
        <TooltipValue
          label={t('marketChart.candleChange')}
          tone={changeTone}
          value={`${changePercent >= 0 ? '+' : ''}${changePercent.toFixed(2)}%`}
        />
        <TooltipValue
          label={t('marketChart.volume')}
          value={`${volumeFormatter.format(candle.volume)}${volumeUnit ? ` ${volumeUnit}` : ''}`}
        />
      </dl>
    </aside>
  )
}))

function TooltipValue({ label, tone, value }: { label: string; tone?: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd className={tone}>{value}</dd>
    </div>
  )
}
