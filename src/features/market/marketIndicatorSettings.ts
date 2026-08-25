import type { MarketIndicatorId } from './marketIndicatorDefinitions.ts'

export type MarketIndicatorSettings = Record<MarketIndicatorId, Record<string, number>>

export type MarketIndicatorParameterKey =
  | 'period'
  | 'fastPeriod'
  | 'slowPeriod'
  | 'signalPeriod'
  | 'stochasticPeriod'
  | 'smoothK'
  | 'smoothD'
  | 'step'
  | 'maximum'
  | 'multiplier'

export type MarketIndicatorParameterDefinition = {
  integer: boolean
  key: MarketIndicatorParameterKey
  labelKey:
    | 'marketChart.parameter.period'
    | 'marketChart.parameter.fastPeriod'
    | 'marketChart.parameter.slowPeriod'
    | 'marketChart.parameter.signalPeriod'
    | 'marketChart.parameter.stochasticPeriod'
    | 'marketChart.parameter.smoothK'
    | 'marketChart.parameter.smoothD'
    | 'marketChart.parameter.step'
    | 'marketChart.parameter.maximum'
    | 'marketChart.parameter.multiplier'
  maximum: number
  minimum: number
  options: number[]
  step: number
}

export const defaultMarketIndicatorSettings: MarketIndicatorSettings = {
  atr: { period: 14 },
  bollinger: { multiplier: 2, period: 20 },
  cci: { period: 20 },
  dmi: { period: 14 },
  ema: { period: 20 },
  emv: { period: 14, signalPeriod: 9 },
  kdj: { period: 9, smoothD: 3, smoothK: 3 },
  macd: { fastPeriod: 12, signalPeriod: 9, slowPeriod: 26 },
  mfi: { period: 14 },
  momentum: { period: 10, signalPeriod: 10 },
  obv: {},
  rsi: { period: 14 },
  sar: { maximum: 0.2, step: 0.02 },
  sma: { period: 20 },
  stochRsi: { period: 14, smoothD: 3, smoothK: 3, stochasticPeriod: 14 },
  supertrend: { multiplier: 3, period: 10 },
  volume: {},
  vwap: {},
  williamsR: { period: 14 },
}

const periodOptions = [5, 7, 10, 14, 20, 21, 30, 50, 100, 200]
const oscillatorPeriodOptions = [6, 7, 9, 10, 12, 14, 20, 24, 30]
const smoothingOptions = [3, 5, 7, 9]

export const marketIndicatorParameterDefinitions: Partial<Record<MarketIndicatorId, MarketIndicatorParameterDefinition[]>> = {
  atr: [parameter('period', 'marketChart.parameter.period', [7, 10, 14, 21, 30])],
  bollinger: [
    parameter('period', 'marketChart.parameter.period', [10, 14, 20, 21, 30, 50]),
    parameter('multiplier', 'marketChart.parameter.multiplier', [1, 1.5, 2, 2.5, 3]),
  ],
  cci: [parameter('period', 'marketChart.parameter.period', oscillatorPeriodOptions)],
  dmi: [parameter('period', 'marketChart.parameter.period', [7, 10, 14, 20, 21, 28])],
  ema: [parameter('period', 'marketChart.parameter.period', periodOptions)],
  emv: [
    parameter('period', 'marketChart.parameter.period', [7, 10, 14, 20, 30]),
    parameter('signalPeriod', 'marketChart.parameter.signalPeriod', [5, 7, 9, 10, 14]),
  ],
  kdj: [
    parameter('period', 'marketChart.parameter.period', [5, 7, 9, 14, 21]),
    parameter('smoothK', 'marketChart.parameter.smoothK', smoothingOptions),
    parameter('smoothD', 'marketChart.parameter.smoothD', smoothingOptions),
  ],
  macd: [
    parameter('fastPeriod', 'marketChart.parameter.fastPeriod', [6, 8, 10, 12, 20]),
    parameter('slowPeriod', 'marketChart.parameter.slowPeriod', [20, 24, 26, 30, 50]),
    parameter('signalPeriod', 'marketChart.parameter.signalPeriod', [5, 7, 9, 12]),
  ],
  mfi: [parameter('period', 'marketChart.parameter.period', [7, 10, 14, 20, 21, 30])],
  momentum: [
    parameter('period', 'marketChart.parameter.period', [5, 7, 10, 14, 20, 30]),
    parameter('signalPeriod', 'marketChart.parameter.signalPeriod', [5, 7, 10, 14, 20, 30]),
  ],
  rsi: [parameter('period', 'marketChart.parameter.period', oscillatorPeriodOptions)],
  sar: [
    parameter('step', 'marketChart.parameter.step', [0.01, 0.02, 0.03, 0.04, 0.05]),
    parameter('maximum', 'marketChart.parameter.maximum', [0.1, 0.2, 0.3, 0.4, 0.5]),
  ],
  sma: [parameter('period', 'marketChart.parameter.period', periodOptions)],
  stochRsi: [
    parameter('period', 'marketChart.parameter.period', [6, 9, 12, 14, 20, 24]),
    parameter('stochasticPeriod', 'marketChart.parameter.stochasticPeriod', [6, 9, 12, 14, 20, 24]),
    parameter('smoothK', 'marketChart.parameter.smoothK', smoothingOptions),
    parameter('smoothD', 'marketChart.parameter.smoothD', smoothingOptions),
  ],
  supertrend: [
    parameter('period', 'marketChart.parameter.period', [7, 10, 14, 20, 21]),
    parameter('multiplier', 'marketChart.parameter.multiplier', [1, 1.5, 2, 2.5, 3, 4]),
  ],
  williamsR: [parameter('period', 'marketChart.parameter.period', oscillatorPeriodOptions)],
}

export function getMarketIndicatorSetting(
  settings: MarketIndicatorSettings,
  indicatorId: MarketIndicatorId,
  key: MarketIndicatorParameterKey,
) {
  return settings[indicatorId][key] ?? defaultMarketIndicatorSettings[indicatorId][key] ?? 0
}

export function getMarketIndicatorParameterDefinition(
  indicatorId: MarketIndicatorId,
  key: MarketIndicatorParameterKey,
) {
  return marketIndicatorParameterDefinitions[indicatorId]?.find((definition) => definition.key === key)
}

export function normalizeMarketIndicatorSettings(
  indicatorId: MarketIndicatorId,
  value: unknown,
) {
  const defaults = defaultMarketIndicatorSettings[indicatorId]
  const stored = isRecord(value) ? value : {}
  const normalized = Object.fromEntries(Object.entries(defaults).map(([key, defaultValue]) => {
    const definition = getMarketIndicatorParameterDefinition(
      indicatorId,
      key as MarketIndicatorParameterKey,
    )
    const candidate = stored[key]

    if (!definition || typeof candidate !== 'number' || !Number.isFinite(candidate)) {
      return [key, defaultValue]
    }

    const bounded = Math.min(definition.maximum, Math.max(definition.minimum, candidate))
    return [key, definition.integer ? Math.round(bounded) : bounded]
  }))

  if (
    indicatorId === 'macd'
    && normalized.fastPeriod >= normalized.slowPeriod
  ) {
    return { ...defaults }
  }

  if (
    indicatorId === 'sar'
    && normalized.step > normalized.maximum
  ) {
    return { ...defaults }
  }

  return normalized
}

export function isMarketIndicatorSettingsValid(
  indicatorId: MarketIndicatorId,
  settings: Record<string, number>,
) {
  const definitions = marketIndicatorParameterDefinitions[indicatorId] ?? []
  const hasValidParameters = definitions.every((definition) => {
    const value = settings[definition.key]
    return Number.isFinite(value)
      && value >= definition.minimum
      && value <= definition.maximum
      && (!definition.integer || Number.isInteger(value))
  })

  if (!hasValidParameters) return false
  if (indicatorId === 'macd') return settings.fastPeriod < settings.slowPeriod
  if (indicatorId === 'sar') return settings.step <= settings.maximum
  return true
}

export function getMarketIndicatorParameterSummary(
  indicatorId: MarketIndicatorId,
  settings: MarketIndicatorSettings,
) {
  const value = (key: MarketIndicatorParameterKey) => getMarketIndicatorSetting(settings, indicatorId, key)

  switch (indicatorId) {
    case 'sma':
    case 'ema':
    case 'dmi':
    case 'rsi':
    case 'williamsR':
    case 'cci':
    case 'atr':
    case 'mfi':
      return `${value('period')}`
    case 'macd':
      return `${value('fastPeriod')}, ${value('slowPeriod')}, ${value('signalPeriod')}`
    case 'sar':
      return `${value('step')}, ${value('maximum')}`
    case 'supertrend':
    case 'bollinger':
      return `${value('period')}, ${value('multiplier')}`
    case 'kdj':
      return `${value('period')}, ${value('smoothK')}, ${value('smoothD')}`
    case 'stochRsi':
      return `${value('period')}, ${value('stochasticPeriod')}, ${value('smoothK')}, ${value('smoothD')}`
    case 'momentum':
      return `${value('period')}, ${value('signalPeriod')}`
    case 'emv':
      return `${value('period')}, ${value('signalPeriod')}`
    default:
      return ''
  }
}

function parameter(
  key: MarketIndicatorParameterKey,
  labelKey: MarketIndicatorParameterDefinition['labelKey'],
  options: number[],
): MarketIndicatorParameterDefinition {
  const constraints = getParameterConstraints(key)
  return { key, labelKey, options, ...constraints }
}

function getParameterConstraints(key: MarketIndicatorParameterKey) {
  switch (key) {
    case 'step':
      return { integer: false, maximum: 1, minimum: 0.001, step: 0.01 }
    case 'maximum':
      return { integer: false, maximum: 10, minimum: 0.001, step: 0.01 }
    case 'multiplier':
      return { integer: false, maximum: 100, minimum: 0.001, step: 0.01 }
    default:
      return { integer: true, maximum: 200, minimum: 1, step: 1 }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
