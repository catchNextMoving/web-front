import type { Logical, LogicalRange } from 'lightweight-charts'
import type { MarketCandle } from '../../../lib/api/marketData'

export function getRestoredVisibleLogicalRange(
  previousCandles: MarketCandle[],
  nextCandles: MarketCandle[],
  visibleRange: LogicalRange | null,
): LogicalRange | null {
  if (!visibleRange || previousCandles.length === 0 || nextCandles.length === 0) {
    return null
  }

  const visibleCenter = (visibleRange.from + visibleRange.to) / 2
  const anchorIndex = Math.min(
    previousCandles.length - 1,
    Math.max(0, Math.round(visibleCenter)),
  )
  const anchorTime = previousCandles[anchorIndex]?.time
  const nextAnchorIndex = nextCandles.findIndex((candle) => candle.time === anchorTime)

  if (nextAnchorIndex < 0) {
    return null
  }

  const logicalShift = nextAnchorIndex - anchorIndex
  return {
    from: (visibleRange.from + logicalShift) as Logical,
    to: (visibleRange.to + logicalShift) as Logical,
  }
}
