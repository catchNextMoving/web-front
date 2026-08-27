import type { MarketCandle } from '../../lib/api/marketData'

export type MarketCandleCacheDirection = 'after' | 'before'

type MarketCandleRange = {
  endTime: number
  startTime: number
}

type CachedMarketCandleBatch = {
  calculationCandles: MarketCandle[]
  displayCandles: MarketCandle[]
}

export function selectCachedMarketCandleBatch({
  cachedCandles,
  direction,
  loadedRange,
  requestedCandleCount,
  warmupCandleCount,
}: {
  cachedCandles: MarketCandle[]
  direction: MarketCandleCacheDirection
  loadedRange: MarketCandleRange
  requestedCandleCount: number
  warmupCandleCount: number
}): CachedMarketCandleBatch | null {
  const safeRequestedCandleCount = Math.max(1, Math.floor(requestedCandleCount))
  const candidates = sortCandles(cachedCandles.filter((candle) => (
    direction === 'before'
      ? candle.time < loadedRange.startTime
      : candle.time > loadedRange.endTime
  )))

  if (candidates.length < safeRequestedCandleCount) {
    return null
  }

  if (direction === 'before') {
    const displayStartIndex = candidates.length - safeRequestedCandleCount
    const calculationStartIndex = Math.max(
      0,
      displayStartIndex - Math.max(0, Math.floor(warmupCandleCount)),
    )

    return {
      calculationCandles: candidates.slice(calculationStartIndex),
      displayCandles: candidates.slice(displayStartIndex),
    }
  }

  const displayCandles = candidates.slice(0, safeRequestedCandleCount)
  return {
    calculationCandles: displayCandles,
    displayCandles,
  }
}

export function updateMarketCandleCache({
  activeCandles,
  cachedCandles,
  calculationCandles,
  maximumCachedCandleCount,
}: {
  activeCandles: MarketCandle[]
  cachedCandles: MarketCandle[]
  calculationCandles: MarketCandle[]
  maximumCachedCandleCount: number
}) {
  const safeMaximumCachedCandleCount = Math.max(0, Math.floor(maximumCachedCandleCount))
  if (safeMaximumCachedCandleCount === 0 || activeCandles.length === 0) return []

  const activeStartTime = activeCandles[0].time
  const activeEndTime = activeCandles[activeCandles.length - 1].time
  const candlesByTime = new Map<number, MarketCandle>()

  cachedCandles.forEach((candle) => candlesByTime.set(candle.time, candle))
  calculationCandles.forEach((candle) => candlesByTime.set(candle.time, candle))

  const inactiveCandles = Array.from(candlesByTime.values()).filter((candle) => (
    candle.time < activeStartTime || candle.time > activeEndTime
  ))

  if (inactiveCandles.length <= safeMaximumCachedCandleCount) {
    return sortCandles(inactiveCandles)
  }

  return inactiveCandles
    .sort((left, right) => (
      distanceFromRange(left.time, activeStartTime, activeEndTime)
      - distanceFromRange(right.time, activeStartTime, activeEndTime)
    ))
    .slice(0, safeMaximumCachedCandleCount)
    .sort((left, right) => left.time - right.time)
}

function distanceFromRange(time: number, startTime: number, endTime: number) {
  if (time < startTime) return startTime - time
  if (time > endTime) return time - endTime
  return 0
}

function sortCandles(candles: MarketCandle[]) {
  return [...candles].sort((left, right) => left.time - right.time)
}
