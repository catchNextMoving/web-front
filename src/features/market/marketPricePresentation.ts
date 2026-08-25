import type { MarketCandle } from '../../lib/api/marketData'

const defaultPriceFractionDigits = 2
const maximumPriceFractionDigits = 8

export function getMarketCandleMetrics(candles: MarketCandle[]) {
  if (candles.length === 0) {
    return { high: 0, lastPrice: 0, low: 0, volume: 0 }
  }

  let high = Number.NEGATIVE_INFINITY
  let low = Number.POSITIVE_INFINITY
  let volume = 0

  candles.forEach((candle) => {
    high = Math.max(high, candle.high)
    low = Math.min(low, candle.low)
    volume += candle.volume
  })

  return {
    high,
    lastPrice: candles[candles.length - 1].close,
    low,
    volume,
  }
}

export function getMarketPriceFractionDigits(candles: MarketCandle[]) {
  return candles.reduce((maximumDigits, candle) => {
    const candleDigits = [candle.open, candle.high, candle.low, candle.close]
      .reduce((maximumCandleDigits, price) => (
        Math.max(maximumCandleDigits, countFractionDigits(price))
      ), defaultPriceFractionDigits)

    return Math.max(maximumDigits, candleDigits)
  }, defaultPriceFractionDigits)
}

export function getCandleChangePercent(candle: MarketCandle) {
  if (!Number.isFinite(candle.open) || !Number.isFinite(candle.close) || candle.open === 0) {
    return 0
  }

  return ((candle.close - candle.open) / candle.open) * 100
}

export function getChartTooltipPosition({
  containerHeight,
  containerWidth,
  pointerX,
  pointerY,
}: {
  containerHeight: number
  containerWidth: number
  pointerX: number
  pointerY: number
}) {
  const gap = 16
  const padding = 8
  const tooltipHeight = 190
  const tooltipWidth = Math.min(212, containerWidth - padding * 2)
  const maximumLeft = Math.max(padding, containerWidth - tooltipWidth - padding)
  const maximumTop = Math.max(padding, containerHeight - tooltipHeight - padding)
  const preferredLeft = pointerX + gap + tooltipWidth <= containerWidth
    ? pointerX + gap
    : pointerX - tooltipWidth - gap
  const preferredTop = pointerY + gap + tooltipHeight <= containerHeight
    ? pointerY + gap
    : pointerY - tooltipHeight - gap

  return {
    left: clamp(preferredLeft, padding, maximumLeft),
    top: clamp(preferredTop, padding, maximumTop),
  }
}

function countFractionDigits(value: number) {
  if (!Number.isFinite(value)) {
    return defaultPriceFractionDigits
  }

  const fixedValue = Math.abs(value).toFixed(maximumPriceFractionDigits)
  const fraction = fixedValue.split('.')[1]?.replace(/0+$/, '') ?? ''
  return Math.max(defaultPriceFractionDigits, fraction.length)
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value))
}
