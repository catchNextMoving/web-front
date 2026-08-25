import type { MarketCandle } from '../../lib/api/marketData'

export type CandleWindowDirection = 'after' | 'before'

export type SlidingCandleWindow = {
  candles: MarketCandle[]
  trimmedAfter: boolean
  trimmedBefore: boolean
}

export function selectLatestDisplayCandles(candles: MarketCandle[], displayLimit: number) {
  return candles.slice(-displayLimit)
}

export function selectRangeDisplayCandles(
  candles: MarketCandle[],
  startTime: number,
  endTime: number,
) {
  return candles.filter((candle) => candle.time >= startTime && candle.time <= endTime)
}

export function selectSlidingCandleWindow(
  candles: MarketCandle[],
  maximumCount: number,
  direction: CandleWindowDirection,
): SlidingCandleWindow {
  const safeMaximumCount = Math.max(1, Math.floor(maximumCount))

  if (candles.length <= safeMaximumCount) {
    return {
      candles,
      trimmedAfter: false,
      trimmedBefore: false,
    }
  }

  if (direction === 'before') {
    return {
      candles: candles.slice(0, safeMaximumCount),
      trimmedAfter: true,
      trimmedBefore: false,
    }
  }

  return {
    candles: candles.slice(-safeMaximumCount),
    trimmedAfter: false,
    trimmedBefore: true,
  }
}

export function selectIndicatorCalculationCandles(
  calculationCandles: MarketCandle[],
  displayCandles: MarketCandle[],
  warmupCandleCount: number,
) {
  if (displayCandles.length === 0) {
    return []
  }

  const displayStartTime = displayCandles[0].time
  const displayEndTime = displayCandles[displayCandles.length - 1].time
  const candlesThroughDisplayEnd = calculationCandles.filter((candle) => candle.time <= displayEndTime)
  const displayStartIndex = candlesThroughDisplayEnd.findIndex((candle) => candle.time >= displayStartTime)

  if (displayStartIndex < 0) {
    return []
  }

  const safeWarmupCandleCount = Math.max(0, Math.floor(warmupCandleCount))
  return candlesThroughDisplayEnd.slice(Math.max(0, displayStartIndex - safeWarmupCandleCount))
}
