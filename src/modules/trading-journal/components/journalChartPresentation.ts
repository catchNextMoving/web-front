import type { PriceFormat } from 'lightweight-charts'
import type {
  JournalCandle,
  JournalEventChart,
  JournalFillMarker,
  JournalTradeEventType,
} from '../api/tradingJournal.ts'

export const JOURNAL_CONTINUATION_CANDLE_LIMIT = 120

export type JournalCandlePresentation = JournalCandle & {
  continuation: boolean
}

export function prepareJournalCandles(chart: JournalEventChart): JournalCandlePresentation[] {
  const entryMarker = chart.markers.find((marker) => marker.eventType === 'INITIAL_ENTRY')
  if (!entryMarker) return chart.candles.map((candle) => ({ ...candle, continuation: false }))
  const inferredStart = resolveMarkerCandleIndex(chart.candles, entryMarker.executedAtEpochMs) + 1
  const requestedStart = chart.continuationStartIndex
  const continuationStartIndex = Number.isInteger(requestedStart) && requestedStart !== null
    && requestedStart !== undefined && requestedStart >= 0 && requestedStart <= chart.candles.length
    ? requestedStart
    : inferredStart > 0 ? inferredStart : null
  if (continuationStartIndex === null) {
    return chart.candles.map((candle) => ({ ...candle, continuation: false }))
  }

  const limitExclusive = continuationStartIndex + JOURNAL_CONTINUATION_CANDLE_LIMIT
  const finalExit = chart.markers.find((marker) => marker.eventType === 'FINAL_EXIT')
  const finalExitIndex = finalExit ? resolveMarkerCandleIndex(chart.candles, finalExit.executedAtEpochMs) : -1
  const endExclusive = finalExitIndex >= 0 && finalExitIndex < limitExclusive
    ? finalExitIndex + 1
    : Math.min(chart.candles.length, limitExclusive)
  return chart.candles.slice(0, endExclusive).map((candle, index) => ({
    ...candle,
    continuation: index >= continuationStartIndex,
  }))
}

export function resolveMarkerCandleTime(candles: JournalCandle[], executedAtEpochMs: number) {
  const index = resolveMarkerCandleIndex(candles, executedAtEpochMs)
  return index >= 0 ? candles[index].time : null
}

export function resolveMarkerCandleIndex(candles: JournalCandle[], executedAtEpochMs: number) {
  const eventEpochSeconds = executedAtEpochMs / 1000
  return candles.findIndex((candle) => (
    candle.time <= eventEpochSeconds && candle.closeTime >= eventEpochSeconds
  ))
}

export function resolveJournalPriceFormat(
  candles: JournalCandle[],
  markers: JournalFillMarker[],
): PriceFormat {
  const values = [
    ...candles.flatMap((candle) => [candle.open, candle.high, candle.low, candle.close]),
    ...markers.map((marker) => marker.price),
  ].filter((value) => Number.isFinite(value) && value > 0)
  const maximum = Math.max(...values, 0)
  const precision = maximum >= 1_000 ? 2 : maximum >= 1 ? 4 : maximum >= 0.01 ? 6 : 8
  return { minMove: 10 ** -precision, precision, type: 'price' }
}

export function journalMarkerPalette(marker: Pick<JournalFillMarker, 'eventType' | 'orderSide'>) {
  const borderByEvent: Record<JournalTradeEventType, string> = {
    FINAL_EXIT: '#f8fafc',
    INITIAL_ENTRY: '#38bdf8',
    PARTIAL_EXIT: '#fbbf24',
    SCALE_IN: '#c084fc',
  }
  return {
    border: borderByEvent[marker.eventType],
    fill: marker.orderSide === 'BUY' ? '#2dd4bf' : '#fb7185',
  }
}
