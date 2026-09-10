import type { LogicalRange } from 'lightweight-charts'

export type MarketChartLoadDirection = 'after' | 'before'

type MarketChartLoadDemandOptions = {
  barsAfter: number
  barsBefore: number
  preferredDirection?: MarketChartLoadDirection | null
  visibleRange: LogicalRange
}

const minimumBufferCandleCount = 40
const visibleRangeBufferRatio = 0.25

export function getMarketChartLoadDemand({
  barsAfter,
  barsBefore,
  preferredDirection,
  visibleRange,
}: MarketChartLoadDemandOptions): {
  direction: MarketChartLoadDirection
  minimumCandleCount: number
} | null {
  const visibleCandleCount = Math.max(
    1,
    Math.ceil(visibleRange.to - visibleRange.from + 1),
  )
  const targetBufferCandleCount = Math.max(
    minimumBufferCandleCount,
    Math.ceil(visibleCandleCount * visibleRangeBufferRatio),
  )
  const missingBefore = Math.max(0, Math.ceil(targetBufferCandleCount - barsBefore))
  const missingAfter = Math.max(0, Math.ceil(targetBufferCandleCount - barsAfter))

  if (missingBefore === 0 && missingAfter === 0) return null

  if (preferredDirection === 'before' && missingBefore > 0) {
    return { direction: 'before', minimumCandleCount: missingBefore }
  }
  if (preferredDirection === 'after' && missingAfter > 0) {
    return { direction: 'after', minimumCandleCount: missingAfter }
  }
  if (missingBefore >= missingAfter) {
    return { direction: 'before', minimumCandleCount: missingBefore }
  }

  return { direction: 'after', minimumCandleCount: missingAfter }
}
