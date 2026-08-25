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
  activeIndicators: MarketIndicatorId[]
  appearanceSettings: MarketIndicatorAppearanceSettings
  candleData: CandlestickData<Time>[]
  candles: MarketCandle[]
  chart: IChartApi
  indicatorData: MarketIndicatorData
  movingAverageLines: MarketMovingAverageLine[]
  priceFormat: PriceFormat
  series: MarketChartSeries
  volumeData: HistogramData<Time>[]
  volumePriceFormat: PriceFormat
}

export function applyMarketChartSeriesData({
  activeIndicators,
  appearanceSettings,
  candleData,
  candles,
  chart,
  indicatorData,
  movingAverageLines,
  priceFormat,
  series,
  volumeData,
  volumePriceFormat,
}: ApplyMarketChartSeriesDataOptions) {
  const active = new Set(activeIndicators)
  const isActive = (indicatorId: MarketIndicatorId) => active.has(indicatorId)
  const appearance = <Id extends MarketIndicatorId>(indicatorId: Id, seriesKey: MarketIndicatorSeriesKey<Id>) => (
    appearanceSettings[indicatorId][seriesKey]
  )
  const additionalSeries = series.additionalSeries

  series.candleSeries.applyOptions({ priceFormat })
  series.candleSeries.setData(candleData)
  series.volumeSeries.applyOptions({ priceFormat: volumePriceFormat })

  const paneSeriesByIndicator: Partial<Record<
    MarketIndicatorId,
    Array<ISeriesApi<'Histogram'> | ISeriesApi<'Line'>>
  >> = {
    atr: Object.values(additionalSeries.atr ?? {}),
    cci: Object.values(additionalSeries.cci ?? {}),
    dmi: Object.values(additionalSeries.dmi ?? {}),
    emv: Object.values(additionalSeries.emv ?? {}),
    kdj: Object.values(additionalSeries.kdj ?? {}),
    macd: [series.macdHistogramSeries, series.macdSeries, series.macdSignalSeries],
    mfi: Object.values(additionalSeries.mfi ?? {}),
    momentum: Object.values(additionalSeries.momentum ?? {}),
    obv: Object.values(additionalSeries.obv ?? {}),
    rsi: [...series.rsiSeries, series.rsiUpperGuideSeries, series.rsiLowerGuideSeries],
    stochRsi: Object.values(additionalSeries.stochRsi ?? {}),
    volume: [series.volumeSeries],
    williamsR: Object.values(additionalSeries.williamsR ?? {}),
  }
  const paneGroups = marketPaneIndicatorIds.map((indicatorId) => ({
    active: isActive(indicatorId),
    series: paneSeriesByIndicator[indicatorId] ?? [],
  })).filter((group) => group.series.length > 0)

  paneGroups.flatMap((group) => group.series).forEach((paneSeries) => {
    if (paneSeries.getPane().paneIndex() !== 0) paneSeries.moveToPane(0)
  })
  paneGroups.filter((group) => group.active).forEach((group, index) => {
    group.series.forEach((paneSeries) => paneSeries.moveToPane(index + 1))
  })
  chart.panes().forEach((pane, index) => pane.setStretchFactor(index === 0 ? 3 : 1))

  series.volumeSeries.setData(isActive('volume') ? volumeData : [])
  series.movingAverageSeries.forEach((movingAverageSeries, index) => {
    const line = movingAverageLines[index]
    movingAverageSeries.applyOptions({
      color: line.color,
      lineWidth: line.lineWidth,
      priceFormat,
      title: '',
    })
    movingAverageSeries.setData(isActive('sma') && line.enabled
      ? toLineData(indicatorData.sma[index] ?? [], Number.NEGATIVE_INFINITY)
      : [])
  })

  ;([
    ['upper', series.bollingerUpperSeries],
    ['middle', series.bollingerMiddleSeries],
    ['lower', series.bollingerLowerSeries],
  ] as const).forEach(([seriesKey, bollingerSeries]) => {
    const style = appearance('bollinger', seriesKey)
    applyLineAppearance(bollingerSeries, style, priceFormat)
    bollingerSeries.setData(isActive('bollinger') && style.enabled
      ? toBollingerLineData(indicatorData.bollinger, seriesKey)
      : [])
  })

  ;(['rsi1', 'rsi2', 'rsi3'] as const).forEach((seriesKey, index) => {
    const style = appearance('rsi', seriesKey)
    applyLineAppearance(series.rsiSeries[index], style)
    series.rsiSeries[index].setData(isActive('rsi') && style.enabled
      ? toLineData(indicatorData.rsi[index] ?? [], Number.NEGATIVE_INFINITY)
      : [])
  })
  const upperStyle = appearance('rsi', 'upper')
  const lowerStyle = appearance('rsi', 'lower')
  applyLineAppearance(series.rsiUpperGuideSeries, upperStyle)
  applyLineAppearance(series.rsiLowerGuideSeries, lowerStyle)
  series.rsiUpperGuideSeries.setData(isActive('rsi') && upperStyle.enabled
    ? toGuideLineData(candles, upperStyle.value ?? 70)
    : [])
  series.rsiLowerGuideSeries.setData(isActive('rsi') && lowerStyle.enabled
    ? toGuideLineData(candles, lowerStyle.value ?? 30)
    : [])

  const macdDifStyle = appearance('macd', 'dif')
  const macdDeaStyle = appearance('macd', 'dea')
  applyLineAppearance(series.macdSeries, macdDifStyle)
  applyLineAppearance(series.macdSignalSeries, macdDeaStyle)
  series.macdSeries.setData(isActive('macd') && macdDifStyle.enabled
    ? indicatorData.macd.map((point) => ({ time: point.time as UTCTimestamp, value: point.macd }))
    : [])
  series.macdSignalSeries.setData(isActive('macd') && macdDeaStyle.enabled
    ? indicatorData.macd.flatMap((point) => point.signal === null
      ? []
      : [{ time: point.time as UTCTimestamp, value: point.signal }])
    : [])
  series.macdHistogramSeries.setData(isActive('macd')
    ? indicatorData.macd.flatMap((point) => point.histogram === null ? [] : [{
        color: point.histogram >= 0
          ? appearance('macd', 'positive').color
          : appearance('macd', 'negative').color,
        time: point.time as UTCTimestamp,
        value: point.histogram,
      }]).filter((point) => point.value >= 0
        ? appearance('macd', 'positive').enabled
        : appearance('macd', 'negative').enabled)
    : [])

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
    lineSeries.setData(isActive(indicatorId) && style.enabled ? data : [])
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
    supertrendSeries.setData(isActive('supertrend')
      ? toSupertrendLineData(indicatorData.supertrend, upStyle, downStyle)
      : [])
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
