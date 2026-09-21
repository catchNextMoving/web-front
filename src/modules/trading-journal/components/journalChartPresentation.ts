import type { PriceFormat } from 'lightweight-charts'
import type {
  JournalCandle,
  JournalFillMarker,
  JournalTradeEventType,
} from '../api/tradingJournal.ts'

export function resolveMarkerCandleTime(candles: JournalCandle[], executedAtEpochMs: number) {
  const eventEpochSeconds = executedAtEpochMs / 1000
  return candles.find((candle) => (
    candle.time <= eventEpochSeconds && candle.closeTime >= eventEpochSeconds
  ))?.time ?? null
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
