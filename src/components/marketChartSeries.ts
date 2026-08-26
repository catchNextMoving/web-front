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
  type MarketIndicatorAppearanceSettings,
  type MarketIndicatorSeriesKey,
} from '../features/market/marketIndicatorAppearance'
import type { MarketIndicatorId } from '../features/market/marketIndicatorDefinitions'
import type { MarketMovingAverageLine } from '../features/market/marketMovingAverageSettings'

export type AdditionalMarketChartSeries = {
  [Id in MarketIndicatorId]?: Partial<Record<MarketIndicatorSeriesKey<Id>, ISeriesApi<'Line'>>>
}

type CreateMarketChartSeriesOptions = {
  activeIndicators: MarketIndicatorId[]
  appearanceSettings: MarketIndicatorAppearanceSettings
  chart: IChartApi
  movingAverageLines: MarketMovingAverageLine[]
  priceFormat: PriceFormat
  volumePriceFormat: PriceFormat
}

export function createMarketChartSeries({
  activeIndicators,
  appearanceSettings,
  chart,
  movingAverageLines,
  priceFormat,
  volumePriceFormat,
}: CreateMarketChartSeriesOptions) {
  const active = new Set(activeIndicators)
  const isActive = (indicatorId: MarketIndicatorId) => active.has(indicatorId)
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
  const volumeSeries = isActive('volume') && (
    appearanceSettings.volume.up.enabled || appearanceSettings.volume.down.enabled
  )
    ? chart.addSeries(HistogramSeries, {
        lastValueVisible: false,
        priceFormat: volumePriceFormat,
        priceLineVisible: false,
        priceScaleId: 'right',
      }, 1)
    : null
  volumeSeries?.priceScale().applyOptions({
    borderColor: 'rgba(225, 235, 248, 0.14)',
    scaleMargins: { bottom: 0.08, top: 0.12 },
  })

  const movingAverageSeries = movingAverageLines.map((line) => (
    isActive('sma') && line.enabled
      ? addLine(chart, line.color, priceFormat, { width: line.lineWidth })
      : null
  ))
  const bollingerUpperSeries = isActive('bollinger') && appearanceSettings.bollinger.upper.enabled
    ? addLine(chart, appearanceSettings.bollinger.upper.color, priceFormat)
    : null
  const bollingerMiddleSeries = isActive('bollinger') && appearanceSettings.bollinger.middle.enabled
    ? addLine(chart, appearanceSettings.bollinger.middle.color, priceFormat, { dashed: true })
    : null
  const bollingerLowerSeries = isActive('bollinger') && appearanceSettings.bollinger.lower.enabled
    ? addLine(chart, appearanceSettings.bollinger.lower.color, priceFormat)
    : null
  const rsiSeries = (['rsi1', 'rsi2', 'rsi3'] as const).map((seriesKey) => {
    const style = appearanceSettings.rsi[seriesKey]
    return isActive('rsi') && style.enabled
      ? addLine(chart, style.color, undefined, { range: [0, 100], width: style.lineWidth })
      : null
  })
  const rsiUpperGuideSeries = isActive('rsi') && appearanceSettings.rsi.upper.enabled
    ? addLine(chart, appearanceSettings.rsi.upper.color, undefined, { dashed: true, range: [0, 100] })
    : null
  const rsiLowerGuideSeries = isActive('rsi') && appearanceSettings.rsi.lower.enabled
    ? addLine(chart, appearanceSettings.rsi.lower.color, undefined, { dashed: true, range: [0, 100] })
    : null
  const macdHistogramSeries = isActive('macd') && (
    appearanceSettings.macd.positive.enabled || appearanceSettings.macd.negative.enabled
  )
    ? chart.addSeries(HistogramSeries, {
        lastValueVisible: false,
        priceLineVisible: false,
      })
    : null
  const macdSeries = isActive('macd') && appearanceSettings.macd.dif.enabled
    ? addLine(chart, appearanceSettings.macd.dif.color, undefined, { width: appearanceSettings.macd.dif.lineWidth })
    : null
  const macdSignalSeries = isActive('macd') && appearanceSettings.macd.dea.enabled
    ? addLine(chart, appearanceSettings.macd.dea.color, undefined, { width: appearanceSettings.macd.dea.lineWidth })
    : null
  const additionalSeries: AdditionalMarketChartSeries = {}

  addSingleLine('atr', 'atr')
  addSingleLine('cci', 'cci')
  addLineGroup('dmi', ['plusDi', 'minusDi', 'adx'])
  addLineGroup('ema', ['ema1', 'ema2', 'ema3', 'ema4', 'ema5'], priceFormat)
  addLineGroup('emv', ['emv', 'signal'])
  addLineGroup('kdj', ['k', 'd', 'j'], undefined, [0, 100])
  addLineGroup('mfi', ['mfi1', 'mfi2', 'mfi3'], undefined, [0, 100])
  addLineGroup('momentum', ['momentum', 'signal'])
  addLineGroup('obv', ['obv', 'ma', 'ema'])
  addSingleLine('sar', 'sar', priceFormat, { dashed: true })
  if (isActive('supertrend') && (
    appearanceSettings.supertrend.up.enabled || appearanceSettings.supertrend.down.enabled
  )) {
    additionalSeries.supertrend = {
      up: addLine(chart, appearanceSettings.supertrend.up.color, priceFormat),
    }
  }
  addLineGroup('stochRsi', ['k', 'd'], undefined, [0, 100])
  addSingleLine('vwap', 'vwap', priceFormat)
  addSingleLine('williamsR', 'williamsR', undefined, { range: [-100, 0] })

  function addSingleLine<Id extends MarketIndicatorId>(
    indicatorId: Id,
    seriesKey: MarketIndicatorSeriesKey<Id>,
    format?: PriceFormat,
    options: { dashed?: boolean; range?: [number, number] } = {},
  ) {
    addLineGroup(indicatorId, [seriesKey], format, options.range, options.dashed)
  }

  function addLineGroup<Id extends MarketIndicatorId>(
    indicatorId: Id,
    seriesKeys: MarketIndicatorSeriesKey<Id>[],
    format?: PriceFormat,
    range?: [number, number],
    dashed = false,
  ) {
    if (!isActive(indicatorId)) return
    const indicatorSeries: Partial<Record<MarketIndicatorSeriesKey<Id>, ISeriesApi<'Line'>>> = {}

    seriesKeys.forEach((seriesKey) => {
      const style = appearanceSettings[indicatorId][seriesKey]
      if (!style.enabled) return
      indicatorSeries[seriesKey] = addLine(chart, style.color, format, {
        dashed,
        range,
        width: style.lineWidth,
      })
    })

    if (Object.keys(indicatorSeries).length > 0) {
      additionalSeries[indicatorId] = indicatorSeries as AdditionalMarketChartSeries[Id]
    }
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

export function getMarketChartSeriesTopologyKey(
  activeIndicators: MarketIndicatorId[],
  appearanceSettings: MarketIndicatorAppearanceSettings,
  movingAverageLines: MarketMovingAverageLine[],
) {
  return JSON.stringify({
    activeIndicators,
    enabledSeries: activeIndicators.map((indicatorId) => [
      indicatorId,
      Object.entries(appearanceSettings[indicatorId]).map(([seriesKey, setting]) => [
        seriesKey,
        setting.enabled,
      ]),
    ]),
    movingAverageLines: activeIndicators.includes('sma')
      ? movingAverageLines.map((line) => line.enabled)
      : [],
  })
}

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
