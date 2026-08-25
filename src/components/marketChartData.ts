import type {
  CandlestickData,
  HistogramData,
  IChartApi,
  LineData,
  MouseEventParams,
  Time,
  UTCTimestamp,
} from 'lightweight-charts'
import type {
  MarketIndicatorSeriesSetting,
} from '../features/market/marketIndicatorAppearance'
import type {
  BollingerBandPoint,
  MultiValueIndicatorPoint,
} from '../features/market/marketIndicators'
import type { MarketCandle } from '../lib/api/marketData'

export type ChartHighlightRange = {
  highlightEndTime?: number
  highlightStartTime?: number
}

export function getChartPointerPosition(
  parameter: MouseEventParams<Time>,
  chart: IChartApi,
  container: HTMLDivElement,
) {
  if (parameter.sourceEvent) {
    const bounds = container.getBoundingClientRect()
    return {
      x: parameter.sourceEvent.clientX - bounds.left,
      y: parameter.sourceEvent.clientY - bounds.top,
    }
  }

  const paneIndex = parameter.paneIndex ?? 0
  const paneOffset = chart.panes()
    .slice(0, paneIndex)
    .reduce((height, pane) => height + pane.getHeight(), 0)

  return {
    x: parameter.point?.x ?? 0,
    y: paneOffset + (parameter.point?.y ?? 0),
  }
}

export function toCandlestickData(candles: MarketCandle[]): CandlestickData<Time>[] {
  return candles.map((candle) => ({
    close: candle.close,
    high: candle.high,
    low: candle.low,
    open: candle.open,
    time: candle.time as UTCTimestamp,
  }))
}

export function getHighlightRangeKey(range: ChartHighlightRange | null | undefined) {
  return isValidHighlightRange(range)
    ? `${range.highlightStartTime}:${range.highlightEndTime}`
    : null
}

export function getHighlightCandleIndexes(
  candles: MarketCandle[],
  range: ChartHighlightRange | null | undefined,
) {
  if (!isValidHighlightRange(range)) {
    return null
  }

  const startIndex = candles.findIndex((candle) => candle.time >= range.highlightStartTime)
  const endIndex = findLastCandleIndexAtOrBefore(candles, range.highlightEndTime)

  if (startIndex < 0 || endIndex < 0 || startIndex > endIndex) {
    return null
  }

  return { endIndex, startIndex }
}

export function isValidHighlightRange(
  range: ChartHighlightRange | null | undefined,
): range is Required<ChartHighlightRange> {
  return (
    typeof range?.highlightStartTime === 'number'
    && typeof range.highlightEndTime === 'number'
    && range.highlightStartTime < range.highlightEndTime
  )
}

export function toVolumeData(
  candles: MarketCandle[],
  upStyle: MarketIndicatorSeriesSetting,
  downStyle: MarketIndicatorSeriesSetting,
): HistogramData<Time>[] {
  return candles.flatMap((candle): HistogramData<Time>[] => {
    const style = candle.close >= candle.open ? upStyle : downStyle
    return style.enabled ? [{
      color: style.color,
      time: candle.time as UTCTimestamp,
      value: candle.volume,
    }] : []
  })
}

export function toSupertrendLineData(
  points: MultiValueIndicatorPoint[],
  upStyle: MarketIndicatorSeriesSetting,
  downStyle: MarketIndicatorSeriesSetting,
): LineData<Time>[] {
  return points.map((point) => {
    const style = point.values.direction >= 0 ? upStyle : downStyle
    return {
      color: style.enabled ? style.color : 'rgba(0, 0, 0, 0)',
      time: point.time as UTCTimestamp,
      value: point.values.supertrend,
    }
  })
}

export function toLineData(
  points: Array<{ time: number; value: number }>,
  visibleStartTime: number,
): LineData<Time>[] {
  return points
    .filter((point) => point.time >= visibleStartTime)
    .map((point) => ({ time: point.time as UTCTimestamp, value: point.value }))
}

export function toNamedLineData(
  points: Array<{ time: number; values: Record<string, number> }>,
  name: string,
): LineData<Time>[] {
  return points.flatMap((point) => Number.isFinite(point.values[name])
    ? [{ time: point.time as UTCTimestamp, value: point.values[name] }]
    : [])
}

export function toBollingerLineData(
  points: BollingerBandPoint[],
  valueKey: 'lower' | 'middle' | 'upper',
): LineData<Time>[] {
  return points.map((point) => ({
    time: point.time as UTCTimestamp,
    value: point[valueKey],
  }))
}

export function toGuideLineData(
  candles: MarketCandle[],
  value: number,
): LineData<Time>[] {
  if (candles.length === 0) return []
  return [
    { time: candles[0].time as UTCTimestamp, value },
    { time: candles[candles.length - 1].time as UTCTimestamp, value },
  ]
}

function findLastCandleIndexAtOrBefore(candles: MarketCandle[], targetTime: number) {
  for (let index = candles.length - 1; index >= 0; index -= 1) {
    if (candles[index].time <= targetTime) return index
  }
  return -1
}
