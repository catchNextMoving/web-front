import type { PriceFormat } from 'lightweight-charts'
import type { Locale } from '../../../shared/i18n/schema'
import type { MarketCandle } from '../api/marketData'
import { getMarketPriceFractionDigits } from './marketPricePresentation.ts'

export function getMarketChartPriceFormat(candles: MarketCandle[]): PriceFormat {
  const fractionDigits = getMarketPriceFractionDigits(candles)
  const formatPrice = (price: number) => formatFixedNumber(price, fractionDigits)

  return {
    formatter: formatPrice,
    minMove: 10 ** -fractionDigits,
    tickmarksFormatter: (prices) => prices.map(formatPrice),
    type: 'custom',
  }
}

export function getMarketChartVolumeFormat(
  locale: Locale,
  volumeUnit?: string | null,
): PriceFormat {
  const formatter = new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
    maximumFractionDigits: 1,
    notation: 'compact',
  })
  const formatVolume = (volume: number) => (
    `${formatter.format(volume)}${volumeUnit ? ` ${volumeUnit}` : ''}`
  )

  return {
    formatter: formatVolume,
    minMove: 0.01,
    tickmarksFormatter: (volumes) => volumes.map(formatVolume),
    type: 'custom',
  }
}

function formatFixedNumber(value: number, fractionDigits: number) {
  return value.toFixed(fractionDigits).replace(/\.?0+$/, '')
}
