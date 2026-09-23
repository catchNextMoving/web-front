import type { PriceFormat } from 'lightweight-charts'
import type {
  JournalCandle,
  JournalEventChart,
  JournalFillMarker,
  JournalTimeframe,
  JournalTradeEvent,
  JournalTradeEventType,
} from '../api/tradingJournal.ts'

export const JOURNAL_CONTINUATION_CANDLE_LIMIT = 120

export type JournalCandlePresentation = JournalCandle & {
  continuation: boolean
}

export function createJournalCumulativeMarkers(actions: JournalTradeEvent[], selectedActionId: string) {
  const ordered = [...actions].sort((left, right) => left.sequence - right.sequence)
  const selectedIndex = ordered.findIndex((action) => action.id === selectedActionId)
  const visibleActions = selectedIndex >= 0 ? ordered.slice(0, selectedIndex + 1) : []
  return visibleActions.map((action) => ({
    eventType: action.type,
    executedAtEpochMs: action.executedAtEpochMs,
    id: `landmark-${action.id}`,
    actionId: action.id,
    orderSide: action.orderSide,
    price: action.averagePrice,
    quantity: action.quantity,
  }))
}

export type JournalMarkerPoint = {
  displayPrice: number
  marker: JournalFillMarker
  time: number
}

/** Separates markers sharing one candle so every completed action remains visible. */
export function createJournalMarkerPoints(candles: JournalCandle[], markers: JournalFillMarker[]): JournalMarkerPoint[] {
  const resolved = markers.flatMap((marker) => {
    const time = resolveMarkerCandleTime(candles, marker.executedAtEpochMs)
    return time === null ? [] : [{ marker, time }]
  })
  const byTime = new Map<number, Array<{ marker: JournalFillMarker; time: number }>>()
  resolved.forEach((item) => byTime.set(item.time, [...(byTime.get(item.time) ?? []), item]))

  return Array.from(byTime.values()).flatMap((items) => {
    if (items.length === 1) return [{ ...items[0], displayPrice: items[0].marker.price }]
    const candle = candles.find((item) => item.time === items[0].time)
    const referencePrice = items.reduce((sum, item) => sum + item.marker.price, 0) / items.length
    const candleRange = candle ? Math.max(candle.high - candle.low, 0) : 0
    const offset = Math.max(candleRange * 0.16, Math.abs(referencePrice) * 0.0008, 10 ** -8)
    return [...items].sort((left, right) => left.marker.id.localeCompare(right.marker.id)).map((item, index) => ({
      ...item,
      displayPrice: item.marker.price + (index - (items.length - 1) / 2) * offset,
    }))
  })
}

export function mergeJournalChartMarkers(markers: JournalFillMarker[], landmarks: JournalFillMarker[]) {
  const landmarkActionIds = new Set(landmarks.map((marker) => marker.actionId).filter((id): id is string => Boolean(id)))
  return [...landmarks, ...markers.filter((marker) => !marker.actionId || !landmarkActionIds.has(marker.actionId))]
}

export function createKstSessionBoundaryTimes(candles: JournalCandle[], timeframe: JournalTimeframe) {
  if (!candles.length || timeframe === '1d' || timeframe === '1w') return []
  const secondsPerDay = 24 * 60 * 60
  const firstTime = candles[0].time
  const lastTime = candles.at(-1)?.closeTime ?? firstTime
  const firstBoundary = Math.ceil(firstTime / secondsPerDay) * secondsPerDay
  const boundaries: number[] = []
  for (let time = firstBoundary; time <= lastTime; time += secondsPerDay) boundaries.push(time)
  return boundaries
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
