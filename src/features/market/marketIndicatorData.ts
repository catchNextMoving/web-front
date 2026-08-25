import type { MarketCandle } from '../../lib/api/marketData.ts'
import type { MarketIndicatorCalculationSettings } from './marketIndicatorAppearance.ts'
import type { MarketIndicatorId } from './marketIndicatorDefinitions.ts'
import type { MarketIndicatorSettings } from './marketIndicatorSettings.ts'
import { getMarketIndicatorSetting } from './marketIndicatorSettings.ts'
import type { MarketMovingAverageCalculationLine } from './useMarketIndicatorCalculationInputs.ts'
import {
  calculateAtr,
  calculateBollingerBands,
  calculateCci,
  calculateDmi,
  calculateEmv,
  calculateExponentialMovingAverage,
  calculateExponentialMovingAveragePoints,
  calculateKdj,
  calculateMacd,
  calculateMfi,
  calculateMomentum,
  calculateObv,
  calculateParabolicSar,
  calculateRsi,
  calculateSimpleMovingAverage,
  calculateSimpleMovingAveragePoints,
  calculateStochRsi,
  calculateSupertrend,
  calculateVwap,
  calculateWilliamsR,
  type BollingerBandPoint,
  type IndicatorPoint,
  type MacdPoint,
  type MultiValueIndicatorPoint,
} from './marketIndicators.ts'

export type MarketIndicatorData = {
  atr: IndicatorPoint[]
  bollinger: BollingerBandPoint[]
  cci: IndicatorPoint[]
  dmi: MultiValueIndicatorPoint[]
  ema: IndicatorPoint[][]
  emv: MultiValueIndicatorPoint[]
  kdj: MultiValueIndicatorPoint[]
  macd: MacdPoint[]
  mfi: IndicatorPoint[][]
  momentum: MultiValueIndicatorPoint[]
  obv: { ema: IndicatorPoint[]; ma: IndicatorPoint[]; obv: IndicatorPoint[] }
  rsi: IndicatorPoint[][]
  sar: IndicatorPoint[]
  sma: IndicatorPoint[][]
  stochRsi: MultiValueIndicatorPoint[]
  supertrend: MultiValueIndicatorPoint[]
  vwap: IndicatorPoint[]
  williamsR: IndicatorPoint[]
}

type CalculateMarketIndicatorDataOptions = {
  activeIndicators: MarketIndicatorId[]
  appearanceSettings: MarketIndicatorCalculationSettings
  candles: MarketCandle[]
  movingAverageLines: MarketMovingAverageCalculationLine[]
  settings: MarketIndicatorSettings
  visibleStartTime: number
}

const emptyIndicatorData = (): MarketIndicatorData => ({
  atr: [],
  bollinger: [],
  cci: [],
  dmi: [],
  ema: [],
  emv: [],
  kdj: [],
  macd: [],
  mfi: [],
  momentum: [],
  obv: { ema: [], ma: [], obv: [] },
  rsi: [],
  sar: [],
  sma: [],
  stochRsi: [],
  supertrend: [],
  vwap: [],
  williamsR: [],
})

export function calculateMarketIndicatorData({
  activeIndicators,
  appearanceSettings,
  candles,
  movingAverageLines,
  settings,
  visibleStartTime,
}: CalculateMarketIndicatorDataOptions): MarketIndicatorData {
  const data = emptyIndicatorData()
  const active = new Set(activeIndicators)
  const setting = (indicator: MarketIndicatorId, key: Parameters<typeof getMarketIndicatorSetting>[2]) => (
    getMarketIndicatorSetting(settings, indicator, key)
  )
  const visible = <Point extends { time: number }>(points: Point[]) => (
    points.filter((point) => point.time >= visibleStartTime)
  )
  const seriesEnabled = <Id extends MarketIndicatorId>(indicatorId: Id, seriesKey: keyof MarketIndicatorCalculationSettings[Id]) => (
    appearanceSettings[indicatorId][seriesKey].enabled
  )

  if (active.has('sma')) {
    data.sma = movingAverageLines.map((line) => line.enabled
      ? visible(calculateSimpleMovingAverage(candles, line.period))
      : [])
  }
  if (active.has('bollinger') && Object.values(appearanceSettings.bollinger).some(({ enabled }) => enabled)) {
    data.bollinger = visible(calculateBollingerBands(
      candles,
      setting('bollinger', 'period'),
      setting('bollinger', 'multiplier'),
    ))
  }
  if (active.has('ema')) {
    data.ema = Object.values(appearanceSettings.ema).map((line) => line.enabled
      ? visible(calculateExponentialMovingAverage(candles, line.period ?? 20))
      : [])
  }
  if (active.has('rsi')) {
    data.rsi = (['rsi1', 'rsi2', 'rsi3'] as const).map((seriesKey) => (
      seriesEnabled('rsi', seriesKey)
        ? visible(calculateRsi(candles, appearanceSettings.rsi[seriesKey].period ?? 14))
        : []
    ))
  }
  if (active.has('macd') && Object.values(appearanceSettings.macd).some(({ enabled }) => enabled)) {
    data.macd = visible(calculateMacd(
      candles,
      setting('macd', 'fastPeriod'),
      setting('macd', 'slowPeriod'),
      setting('macd', 'signalPeriod'),
    ))
  }
  if (active.has('obv')) {
    const shouldCalculateObv = Object.values(appearanceSettings.obv).some(({ enabled }) => enabled)
    const obv = shouldCalculateObv ? calculateObv(candles) : []
    data.obv = {
      ema: seriesEnabled('obv', 'ema')
        ? visible(calculateExponentialMovingAveragePoints(obv, appearanceSettings.obv.ema.period ?? 7))
        : [],
      ma: seriesEnabled('obv', 'ma')
        ? visible(calculateSimpleMovingAveragePoints(obv, appearanceSettings.obv.ma.period ?? 7))
        : [],
      obv: seriesEnabled('obv', 'obv') ? visible(obv) : [],
    }
  }
  if (active.has('atr') && seriesEnabled('atr', 'atr')) data.atr = visible(calculateAtr(candles, setting('atr', 'period')))
  if (active.has('cci') && seriesEnabled('cci', 'cci')) data.cci = visible(calculateCci(candles, setting('cci', 'period')))
  if (active.has('dmi') && Object.values(appearanceSettings.dmi).some(({ enabled }) => enabled)) data.dmi = visible(calculateDmi(candles, setting('dmi', 'period')))
  if (active.has('emv') && Object.values(appearanceSettings.emv).some(({ enabled }) => enabled)) data.emv = visible(calculateEmv(
    candles,
    setting('emv', 'period'),
    setting('emv', 'signalPeriod'),
  ))
  if (active.has('kdj') && Object.values(appearanceSettings.kdj).some(({ enabled }) => enabled)) data.kdj = visible(calculateKdj(candles, setting('kdj', 'period'), setting('kdj', 'smoothK'), setting('kdj', 'smoothD')))
  if (active.has('mfi')) {
    data.mfi = (['mfi1', 'mfi2', 'mfi3'] as const).map((seriesKey) => (
      seriesEnabled('mfi', seriesKey)
        ? visible(calculateMfi(candles, appearanceSettings.mfi[seriesKey].period ?? 14))
        : []
    ))
  }
  if (active.has('momentum') && Object.values(appearanceSettings.momentum).some(({ enabled }) => enabled)) data.momentum = visible(calculateMomentum(
    candles,
    setting('momentum', 'period'),
    setting('momentum', 'signalPeriod'),
  ))
  if (active.has('sar') && seriesEnabled('sar', 'sar')) data.sar = visible(calculateParabolicSar(candles, setting('sar', 'step'), setting('sar', 'maximum')))
  if (active.has('stochRsi') && Object.values(appearanceSettings.stochRsi).some(({ enabled }) => enabled)) data.stochRsi = visible(calculateStochRsi(candles, setting('stochRsi', 'period'), setting('stochRsi', 'stochasticPeriod'), setting('stochRsi', 'smoothK'), setting('stochRsi', 'smoothD')))
  if (active.has('supertrend') && Object.values(appearanceSettings.supertrend).some(({ enabled }) => enabled)) data.supertrend = visible(calculateSupertrend(candles, setting('supertrend', 'period'), setting('supertrend', 'multiplier')))
  if (active.has('vwap') && seriesEnabled('vwap', 'vwap')) data.vwap = visible(calculateVwap(candles))
  if (active.has('williamsR') && seriesEnabled('williamsR', 'williamsR')) data.williamsR = visible(calculateWilliamsR(candles, setting('williamsR', 'period')))

  return data
}
