import type { JournalCandle, JournalEpisodePreview } from '../api/tradingJournal.ts'

export function previewMarkerIndex(candles: JournalCandle[], point: JournalEpisodePreview['entryMarker']): number {
  if (!point) return -1
  return candles.findIndex((candle) => candle.time * 1000 <= point.executedAtEpochMs && candle.closeTime * 1000 + 999 >= point.executedAtEpochMs)
}

export function selectPreviewCandles(preview: JournalEpisodePreview): JournalCandle[] {
  const candles = preview.candles.slice(0, 120)
  const markerIndexes = [previewMarkerIndex(candles, preview.entryMarker), previewMarkerIndex(candles, preview.exitMarker)]
    .filter((index) => index >= 0)
  if (!markerIndexes.length) return candles
  let start = Math.max(0, Math.min(...markerIndexes) - 8)
  let end = Math.min(candles.length, Math.max(...markerIndexes) + 9)
  if (end - start < 24) {
    start = Math.max(0, start - (24 - (end - start)))
    end = Math.min(candles.length, Math.max(end, start + 24))
  }
  return candles.slice(start, end)
}
