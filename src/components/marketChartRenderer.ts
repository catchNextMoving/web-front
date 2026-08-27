import type {
  CandlestickData,
  HistogramData,
  IChartApi,
  ISeriesApi,
  LineData,
  PriceFormat,
  Time,
  UTCTimestamp,
} from 'lightweight-charts'
import type { MarketIndicatorData } from '../features/market/marketIndicatorData'
import type {
  MarketIndicatorAppearanceSettings,
  MarketIndicatorSeriesKey,
  MarketIndicatorSeriesSetting,
} from '../features/market/marketIndicatorAppearance'
import type { MarketIndicatorId } from '../features/market/marketIndicatorDefinitions'
import { marketPaneIndicatorIds } from '../features/market/marketIndicatorRegistry'
import type { MarketMovingAverageLine } from '../features/market/marketMovingAverageSettings'
import type { MarketCandle } from '../lib/api/marketData'
import {
  toBollingerLineData,
  toGuideLineData,
  toLineData,
  toNamedLineData,
  toSupertrendLineData,
} from './marketChartData'
import type {
  AdditionalMarketChartSeries,
  MarketChartSeries,
} from './marketChartSeries'

type ApplyMarketChartSeriesDataOptions = {
  appearanceSettings: MarketIndicatorAppearanceSettings
  candleData: CandlestickData<Time>[]
  candles: MarketCandle[]
  indicatorData: MarketIndicatorData
  movingAverageLines: MarketMovingAverageLine[]
  priceFormat: PriceFormat
  series: MarketChartSeries
  volumeData: HistogramData<Time>[]
  volumePriceFormat: PriceFormat
}

export function applyMarketChartSeriesData({
  appearanceSettings,
  candleData,
  candles,
  indicatorData,
  movingAverageLines,
  priceFormat,
  series,
  volumeData,
  volumePriceFormat,
}: ApplyMarketChartSeriesDataOptions) {
  const appearance = <Id extends MarketIndicatorId>(indicatorId: Id, seriesKey: MarketIndicatorSeriesKey<Id>) => (
    appearanceSettings[indicatorId][seriesKey]
  )
  const additionalSeries = series.additionalSeries

  series.candleSeries.applyOptions({ priceFormat })
  series.candleSeries.setData(candleData)
  series.volumeSeries?.applyOptions({ priceFormat: volumePriceFormat })
  series.volumeSeries?.setData(volumeData)
  series.movingAverageSeries.forEach((movingAverageSeries, index) => {
    if (!movingAverageSeries) return
    const line = movingAverageLines[index]
    movingAverageSeries.applyOptions({
      color: line.color,
      lineWidth: line.lineWidth,
      priceFormat,
      title: '',
    })
    movingAverageSeries.setData(toLineData(
      indicatorData.sma[index] ?? [],
      Number.NEGATIVE_INFINITY,
    ))
  })

  ;([
    ['upper', series.bollingerUpperSeries],
    ['middle', series.bollingerMiddleSeries],
    ['lower', series.bollingerLowerSeries],
  ] as const).forEach(([seriesKey, bollingerSeries]) => {
    if (!bollingerSeries) return
    const style = appearance('bollinger', seriesKey)
    applyLineAppearance(bollingerSeries, style, priceFormat)
    bollingerSeries.setData(toBollingerLineData(indicatorData.bollinger, seriesKey))
  })

  ;(['rsi1', 'rsi2', 'rsi3'] as const).forEach((seriesKey, index) => {
    const rsiSeries = series.rsiSeries[index]
    if (!rsiSeries) return
    const style = appearance('rsi', seriesKey)
    applyLineAppearance(rsiSeries, style)
    rsiSeries.setData(toLineData(
      indicatorData.rsi[index] ?? [],
      Number.NEGATIVE_INFINITY,
    ))
  })
  const upperStyle = appearance('rsi', 'upper')
  const lowerStyle = appearance('rsi', 'lower')
  if (series.rsiUpperGuideSeries) {
    applyLineAppearance(series.rsiUpperGuideSeries, upperStyle)
    series.rsiUpperGuideSeries.setData(toGuideLineData(candles, upperStyle.value ?? 70))
  }
  if (series.rsiLowerGuideSeries) {
    applyLineAppearance(series.rsiLowerGuideSeries, lowerStyle)
    series.rsiLowerGuideSeries.setData(toGuideLineData(candles, lowerStyle.value ?? 30))
  }

  const macdDifStyle = appearance('macd', 'dif')
  const macdDeaStyle = appearance('macd', 'dea')
  if (series.macdSeries) {
    applyLineAppearance(series.macdSeries, macdDifStyle)
    series.macdSeries.setData(indicatorData.macd.map((point) => ({
      time: point.time as UTCTimestamp,
      value: point.macd,
    })))
  }
  if (series.macdSignalSeries) {
    applyLineAppearance(series.macdSignalSeries, macdDeaStyle)
    series.macdSignalSeries.setData(indicatorData.macd.flatMap((point) => point.signal === null
      ? []
      : [{ time: point.time as UTCTimestamp, value: point.signal }]))
  }
  series.macdHistogramSeries?.setData(
    indicatorData.macd.flatMap((point) => point.histogram === null ? [] : [{
      color: point.histogram >= 0
        ? appearance('macd', 'positive').color
        : appearance('macd', 'negative').color,
      time: point.time as UTCTimestamp,
      value: point.histogram,
    }]).filter((point) => point.value >= 0
      ? appearance('macd', 'positive').enabled
      : appearance('macd', 'negative').enabled),
  )

  const setLineData = <Id extends MarketIndicatorId>(
    indicatorId: Id,
    seriesKey: MarketIndicatorSeriesKey<Id>,
    data: LineData<Time>[],
  ) => {
    const lineSeries = getAdditionalSeries(additionalSeries, indicatorId, seriesKey)
    const style = appearance(indicatorId, seriesKey)
    if (!lineSeries) return
    applyLineAppearance(
      lineSeries,
      style,
      ['ema', 'sar', 'supertrend', 'vwap'].includes(indicatorId) ? priceFormat : undefined,
    )
    lineSeries.setData(data)
  }

  ;(['ema1', 'ema2', 'ema3', 'ema4', 'ema5'] as const).forEach((seriesKey, index) => {
    setLineData('ema', seriesKey, toLineData(indicatorData.ema[index] ?? [], Number.NEGATIVE_INFINITY))
  })
  setLineData('sar', 'sar', toLineData(indicatorData.sar, Number.NEGATIVE_INFINITY))
  const supertrendSeries = getAdditionalSeries(additionalSeries, 'supertrend', 'up')
  if (supertrendSeries) {
    const upStyle = appearance('supertrend', 'up')
    const downStyle = appearance('supertrend', 'down')
    supertrendSeries.applyOptions({
      lineWidth: Math.max(upStyle.lineWidth, downStyle.lineWidth) as MarketIndicatorSeriesSetting['lineWidth'],
      priceFormat,
    })
    supertrendSeries.setData(toSupertrendLineData(indicatorData.supertrend, upStyle, downStyle))
  }
  setLineData('vwap', 'vwap', toLineData(indicatorData.vwap, Number.NEGATIVE_INFINITY))
  setLineData('dmi', 'plusDi', toNamedLineData(indicatorData.dmi, 'plusDi'))
  setLineData('dmi', 'minusDi', toNamedLineData(indicatorData.dmi, 'minusDi'))
  setLineData('dmi', 'adx', toNamedLineData(indicatorData.dmi, 'adx'))
  setLineData('kdj', 'k', toNamedLineData(indicatorData.kdj, 'k'))
  setLineData('kdj', 'd', toNamedLineData(indicatorData.kdj, 'd'))
  setLineData('kdj', 'j', toNamedLineData(indicatorData.kdj, 'j'))
  setLineData('stochRsi', 'k', toNamedLineData(indicatorData.stochRsi, 'k'))
  setLineData('stochRsi', 'd', toNamedLineData(indicatorData.stochRsi, 'd'))
  setLineData('williamsR', 'williamsR', toLineData(indicatorData.williamsR, Number.NEGATIVE_INFINITY))
  setLineData('cci', 'cci', toLineData(indicatorData.cci, Number.NEGATIVE_INFINITY))
  setLineData('momentum', 'momentum', toNamedLineData(indicatorData.momentum, 'momentum'))
  setLineData('momentum', 'signal', toNamedLineData(indicatorData.momentum, 'signal'))
  setLineData('atr', 'atr', toLineData(indicatorData.atr, Number.NEGATIVE_INFINITY))
  setLineData('obv', 'obv', toLineData(indicatorData.obv.obv, Number.NEGATIVE_INFINITY))
  setLineData('obv', 'ma', toLineData(indicatorData.obv.ma, Number.NEGATIVE_INFINITY))
  setLineData('obv', 'ema', toLineData(indicatorData.obv.ema, Number.NEGATIVE_INFINITY))
  ;(['mfi1', 'mfi2', 'mfi3'] as const).forEach((seriesKey, index) => {
    setLineData('mfi', seriesKey, toLineData(indicatorData.mfi[index] ?? [], Number.NEGATIVE_INFINITY))
  })
  setLineData('emv', 'emv', toNamedLineData(indicatorData.emv, 'emv'))
  setLineData('emv', 'signal', toNamedLineData(indicatorData.emv, 'signal'))
}

export function applyMarketChartPaneLayout({
  activeIndicators,
  chart,
  series,
}: {
  activeIndicators: MarketIndicatorId[]
  chart: IChartApi
  series: MarketChartSeries
}) {
  const active = new Set(activeIndicators)
  const additionalSeries = series.additionalSeries
  const paneSeriesByIndicator: Partial<Record<
    MarketIndicatorId,
    Array<ISeriesApi<'Histogram'> | ISeriesApi<'Line'>>
  >> = {
    atr: Object.values(additionalSeries.atr ?? {}),
    cci: Object.values(additionalSeries.cci ?? {}),
    dmi: Object.values(additionalSeries.dmi ?? {}),
    emv: Object.values(additionalSeries.emv ?? {}),
    kdj: Object.values(additionalSeries.kdj ?? {}),
    macd: [series.macdHistogramSeries, series.macdSeries, series.macdSignalSeries].filter(isPresent),
    mfi: Object.values(additionalSeries.mfi ?? {}),
    momentum: Object.values(additionalSeries.momentum ?? {}),
    obv: Object.values(additionalSeries.obv ?? {}),
    rsi: [...series.rsiSeries, series.rsiUpperGuideSeries, series.rsiLowerGuideSeries].filter(isPresent),
    stochRsi: Object.values(additionalSeries.stochRsi ?? {}),
    volume: [series.volumeSeries].filter(isPresent),
    williamsR: Object.values(additionalSeries.williamsR ?? {}),
  }
  const paneGroups = marketPaneIndicatorIds.map((indicatorId) => ({
    active: active.has(indicatorId),
    series: paneSeriesByIndicator[indicatorId] ?? [],
  })).filter((group) => group.series.length > 0)

  paneGroups.flatMap((group) => group.series).forEach((paneSeries) => {
    if (paneSeries.getPane().paneIndex() !== 0) paneSeries.moveToPane(0)
  })
  paneGroups.filter((group) => group.active).forEach((group, index) => {
    group.series.forEach((paneSeries) => paneSeries.moveToPane(index + 1))
  })
  chart.panes().forEach((pane, index) => pane.setStretchFactor(index === 0 ? 3 : 1))
}

function isPresent<Series>(series: Series | null): series is Series {
  return series !== null
}

function getAdditionalSeries<Id extends MarketIndicatorId>(
  series: AdditionalMarketChartSeries,
  indicatorId: Id,
  seriesKey: MarketIndicatorSeriesKey<Id>,
) {
  const indicatorSeries = series[indicatorId] as Partial<
    Record<MarketIndicatorSeriesKey<Id>, ISeriesApi<'Line'>>
  > | undefined
  return indicatorSeries?.[seriesKey]
}

function applyLineAppearance(
  series: ISeriesApi<'Line'>,
  style: MarketIndicatorSeriesSetting,
  priceFormat?: PriceFormat,
) {
  series.applyOptions({
    color: style.color,
    lastValueVisible: false,
    lineWidth: style.lineWidth,
    priceFormat,
    priceLineVisible: false,
    title: '',
  })
}
