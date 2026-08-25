import {
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type PriceFormat,
} from 'lightweight-charts'
import {
  defaultMarketIndicatorAppearanceSettings,
  type MarketIndicatorSeriesKey,
} from '../features/market/marketIndicatorAppearance'
import type { MarketIndicatorId } from '../features/market/marketIndicatorDefinitions'
import {
  defaultMarketMovingAverageLines,
  maximumMovingAverageLineCount,
} from '../features/market/marketMovingAverageSettings'

export type AdditionalMarketChartSeries = {
  [Id in MarketIndicatorId]?: Partial<Record<MarketIndicatorSeriesKey<Id>, ISeriesApi<'Line'>>>
}

export function createMarketChartSeries(
  chart: IChartApi,
  priceFormat: PriceFormat,
  volumePriceFormat: PriceFormat,
) {
  const candleSeries = chart.addSeries(CandlestickSeries, {
    borderDownColor: '#ef5350',
    borderUpColor: '#16c79a',
    downColor: '#ef5350',
    lastValueVisible: false,
    priceFormat,
    priceLineVisible: false,
    wickDownColor: '#ef5350',
    wickUpColor: '#16c79a',
    upColor: '#16c79a',
  })
  const volumeSeries = chart.addSeries(HistogramSeries, {
    lastValueVisible: false,
    priceFormat: volumePriceFormat,
    priceLineVisible: false,
    priceScaleId: 'right',
  }, 1)
  volumeSeries.priceScale().applyOptions({
    borderColor: 'rgba(225, 235, 248, 0.14)',
    scaleMargins: { bottom: 0.08, top: 0.12 },
  })
  chart.panes()[0]?.setStretchFactor(3)
  chart.panes()[1]?.setStretchFactor(1)

  const movingAverageSeries = Array.from({ length: maximumMovingAverageLineCount }, (_, index) => {
    const line = defaultMarketMovingAverageLines[index]
    return chart.addSeries(LineSeries, {
      color: line.color,
      lastValueVisible: false,
      lineWidth: line.lineWidth,
      priceFormat,
      priceLineVisible: false,
    })
  })
  const bollingerUpperSeries = addLine(chart, '#60a5fa', priceFormat)
  const bollingerMiddleSeries = addLine(chart, '#93c5fd', priceFormat, { dashed: true })
  const bollingerLowerSeries = addLine(chart, '#60a5fa', priceFormat)
  const rsiSeries = (['rsi1', 'rsi2', 'rsi3'] as const).map((seriesKey) => {
    const style = defaultMarketIndicatorAppearanceSettings.rsi[seriesKey]
    return addLine(chart, style.color, undefined, { range: [0, 100], width: style.lineWidth })
  })
  const rsiUpperGuideSeries = addLine(chart, '#f87171', undefined, { dashed: true })
  const rsiLowerGuideSeries = addLine(chart, '#34d399', undefined, { dashed: true })
  const macdHistogramSeries = chart.addSeries(HistogramSeries, {
    lastValueVisible: false,
    priceLineVisible: false,
  })
  const macdSeries = addLine(chart, '#60a5fa', undefined, { width: 2 })
  const macdSignalSeries = addLine(chart, '#f59e0b', undefined, { width: 2 })
  const additionalSeries: AdditionalMarketChartSeries = {
    atr: { atr: addLine(chart, '#2dd4bf') },
    cci: { cci: addLine(chart, '#fbbf24') },
    dmi: {
      adx: addLine(chart, '#60a5fa'),
      minusDi: addLine(chart, '#fb7185'),
      plusDi: addLine(chart, '#34d399'),
    },
    ema: Object.fromEntries(Object.entries(defaultMarketIndicatorAppearanceSettings.ema).map(([key, style]) => (
      [key, addLine(chart, style.color, priceFormat)]
    ))),
    emv: { emv: addLine(chart, '#f59e0b'), signal: addLine(chart, '#60a5fa') },
    kdj: {
      d: addLine(chart, '#f59e0b', undefined, { range: [0, 100] }),
      j: addLine(chart, '#f472b6', undefined, { range: [0, 100] }),
      k: addLine(chart, '#60a5fa', undefined, { range: [0, 100] }),
    },
    mfi: Object.fromEntries(Object.entries(defaultMarketIndicatorAppearanceSettings.mfi).map(([key, style]) => (
      [key, addLine(chart, style.color, undefined, { range: [0, 100] })]
    ))),
    momentum: { momentum: addLine(chart, '#facc15'), signal: addLine(chart, '#60a5fa') },
    obv: {
      ema: addLine(chart, '#f472b6'),
      ma: addLine(chart, '#facc15'),
      obv: addLine(chart, '#14b8a6'),
    },
    sar: { sar: addLine(chart, '#e879f9', priceFormat, { dashed: true }) },
    stochRsi: {
      d: addLine(chart, '#fbbf24', undefined, { range: [0, 100] }),
      k: addLine(chart, '#c084fc', undefined, { range: [0, 100] }),
    },
    supertrend: { up: addLine(chart, '#34d399', priceFormat) },
    vwap: { vwap: addLine(chart, '#facc15', priceFormat) },
    williamsR: { williamsR: addLine(chart, '#f472b6', undefined, { range: [-100, 0] }) },
  }

  return {
    additionalSeries,
    bollingerLowerSeries,
    bollingerMiddleSeries,
    bollingerUpperSeries,
    candleSeries,
    macdHistogramSeries,
    macdSeries,
    macdSignalSeries,
    movingAverageSeries,
    rsiLowerGuideSeries,
    rsiSeries,
    rsiUpperGuideSeries,
    volumeSeries,
  }
}

export type MarketChartSeries = ReturnType<typeof createMarketChartSeries>

function addLine(
  chart: IChartApi,
  color: string,
  priceFormat?: PriceFormat,
  options: { dashed?: boolean; range?: [number, number]; width?: 1 | 2 | 3 | 4 } = {},
) {
  return chart.addSeries(LineSeries, {
    autoscaleInfoProvider: options.range
      ? () => ({ priceRange: { maxValue: options.range?.[1] ?? 100, minValue: options.range?.[0] ?? 0 } })
      : undefined,
    color,
    lastValueVisible: false,
    lineStyle: options.dashed ? LineStyle.Dashed : LineStyle.Solid,
    lineWidth: options.width ?? 1,
    priceFormat,
    priceLineVisible: false,
  })
}
