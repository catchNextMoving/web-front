import type { MarketIndicatorId } from './marketIndicatorDefinitions.ts'
import type { MarketMovingAverageLineWidth } from './marketMovingAverageSettings.ts'

export type MarketIndicatorSeriesKind = 'bar' | 'line'

export type MarketIndicatorSeriesSetting = {
  color: string
  enabled: boolean
  kind: MarketIndicatorSeriesKind
  lineWidth: MarketMovingAverageLineWidth
  period?: number
  value?: number
}

export type MarketIndicatorSeriesKeyById = {
  atr: 'atr'
  bollinger: 'background' | 'lower' | 'middle' | 'upper'
  cci: 'cci'
  dmi: 'adx' | 'minusDi' | 'plusDi'
  ema: 'ema1' | 'ema2' | 'ema3' | 'ema4' | 'ema5'
  emv: 'emv' | 'signal'
  kdj: 'd' | 'j' | 'k'
  macd: 'dea' | 'dif' | 'negative' | 'positive'
  mfi: 'mfi1' | 'mfi2' | 'mfi3'
  momentum: 'momentum' | 'signal'
  obv: 'ema' | 'ma' | 'obv'
  rsi: 'lower' | 'rsi1' | 'rsi2' | 'rsi3' | 'upper'
  sar: 'sar'
  sma: never
  stochRsi: 'd' | 'k'
  supertrend: 'down' | 'up'
  volume: 'down' | 'up'
  vwap: 'vwap'
  williamsR: 'williamsR'
}

export type MarketIndicatorSeriesKey<Id extends MarketIndicatorId> = MarketIndicatorSeriesKeyById[Id]

export type MarketIndicatorAppearanceSettings = {
  [Id in MarketIndicatorId]: Record<MarketIndicatorSeriesKey<Id>, MarketIndicatorSeriesSetting>
}

export type MarketIndicatorCalculationSettings = {
  [Id in MarketIndicatorId]: Record<
    MarketIndicatorSeriesKey<Id>,
    Pick<MarketIndicatorSeriesSetting, 'enabled' | 'period'>
  >
}

export type MarketIndicatorSeriesDefinition<Id extends MarketIndicatorId = MarketIndicatorId> = {
  key: MarketIndicatorSeriesKey<Id>
  labelKey:
    | 'marketChart.series.background'
    | 'marketChart.series.upper'
    | 'marketChart.series.middle'
    | 'marketChart.series.lower'
    | 'marketChart.series.atr'
    | 'marketChart.series.cci'
    | 'marketChart.series.plusDi'
    | 'marketChart.series.minusDi'
    | 'marketChart.series.adx'
    | 'marketChart.series.ema1'
    | 'marketChart.series.ema2'
    | 'marketChart.series.ema3'
    | 'marketChart.series.ema4'
    | 'marketChart.series.ema5'
    | 'marketChart.series.emv'
    | 'marketChart.series.emvSignal'
    | 'marketChart.series.k'
    | 'marketChart.series.d'
    | 'marketChart.series.j'
    | 'marketChart.series.dif'
    | 'marketChart.series.dea'
    | 'marketChart.series.macdPositive'
    | 'marketChart.series.macdNegative'
    | 'marketChart.series.mfi1'
    | 'marketChart.series.mfi2'
    | 'marketChart.series.mfi3'
    | 'marketChart.series.momentum'
    | 'marketChart.series.momentumSignal'
    | 'marketChart.series.obv'
    | 'marketChart.series.ma'
    | 'marketChart.series.ema'
    | 'marketChart.series.rsi1'
    | 'marketChart.series.rsi2'
    | 'marketChart.series.rsi3'
    | 'marketChart.series.upperGuide'
    | 'marketChart.series.lowerGuide'
    | 'marketChart.series.sar'
    | 'marketChart.series.stochK'
    | 'marketChart.series.stochD'
    | 'marketChart.series.upTrend'
    | 'marketChart.series.downTrend'
    | 'marketChart.series.volumeUp'
    | 'marketChart.series.volumeDown'
    | 'marketChart.series.vwap'
    | 'marketChart.series.williamsR'
  numericSetting?: 'period' | 'value'
}

export type AnyMarketIndicatorSeriesDefinition = {
  [Id in MarketIndicatorId]: MarketIndicatorSeriesDefinition<Id>
}[MarketIndicatorId]

const line = (
  color: string,
  options: Partial<MarketIndicatorSeriesSetting> = {},
): MarketIndicatorSeriesSetting => ({
  color,
  enabled: true,
  kind: 'line',
  lineWidth: 1,
  ...options,
})

const bar = (color: string): MarketIndicatorSeriesSetting => ({
  color,
  enabled: true,
  kind: 'bar',
  lineWidth: 1,
})

export const defaultMarketIndicatorAppearanceSettings: MarketIndicatorAppearanceSettings = {
  atr: { atr: line('#2dd4bf') },
  bollinger: {
    background: { ...bar('#60a5fa'), enabled: false },
    upper: line('#facc15'),
    middle: line('#f472b6'),
    lower: line('#a78bfa'),
  },
  cci: { cci: line('#fbbf24') },
  dmi: {
    plusDi: line('#34d399'),
    minusDi: line('#fb7185'),
    adx: line('#60a5fa'),
  },
  ema: {
    ema1: line('#facc15', { period: 7 }),
    ema2: line('#f472b6', { period: 25 }),
    ema3: line('#a78bfa', { period: 99 }),
    ema4: line('#ef476f', { enabled: false, period: 200 }),
    ema5: line('#4caf50', { enabled: false, period: 50 }),
  },
  emv: {
    emv: line('#f59e0b'),
    signal: line('#60a5fa'),
  },
  kdj: {
    k: line('#60a5fa'),
    d: line('#f59e0b'),
    j: line('#f472b6'),
  },
  macd: {
    dif: line('#60a5fa'),
    dea: line('#f59e0b'),
    positive: bar('#16c79a'),
    negative: bar('#ef5350'),
  },
  mfi: {
    mfi1: line('#f472b6', { period: 7 }),
    mfi2: line('#a78bfa', { period: 14 }),
    mfi3: line('#facc15', { period: 21 }),
  },
  momentum: {
    momentum: line('#facc15'),
    signal: line('#60a5fa'),
  },
  obv: {
    obv: line('#14b8a6'),
    ma: line('#facc15', { period: 7 }),
    ema: line('#f472b6', { period: 7 }),
  },
  rsi: {
    rsi1: line('#f472b6', { period: 6 }),
    rsi2: line('#a78bfa', { period: 12 }),
    rsi3: line('#facc15', { period: 24 }),
    upper: line('#b9c1cc', { value: 70 }),
    lower: line('#b9c1cc', { value: 30 }),
  },
  sar: { sar: line('#e879f9') },
  sma: {},
  stochRsi: {
    k: line('#60a5fa'),
    d: line('#f59e0b'),
  },
  supertrend: {
    up: line('#34d399'),
    down: line('#fb7185'),
  },
  volume: {
    up: bar('#16c79a'),
    down: bar('#ef5350'),
  },
  vwap: { vwap: line('#facc15') },
  williamsR: { williamsR: line('#f472b6') },
}

export const marketIndicatorSeriesDefinitions = {
  atr: [series('atr', 'marketChart.series.atr')],
  bollinger: [
    series('background', 'marketChart.series.background'),
    series('upper', 'marketChart.series.upper'),
    series('middle', 'marketChart.series.middle'),
    series('lower', 'marketChart.series.lower'),
  ],
  cci: [series('cci', 'marketChart.series.cci')],
  dmi: [series('plusDi', 'marketChart.series.plusDi'), series('minusDi', 'marketChart.series.minusDi'), series('adx', 'marketChart.series.adx')],
  ema: [
    series('ema1', 'marketChart.series.ema1', 'period'),
    series('ema2', 'marketChart.series.ema2', 'period'),
    series('ema3', 'marketChart.series.ema3', 'period'),
    series('ema4', 'marketChart.series.ema4', 'period'),
    series('ema5', 'marketChart.series.ema5', 'period'),
  ],
  emv: [
    series('emv', 'marketChart.series.emv'),
    series('signal', 'marketChart.series.emvSignal'),
  ],
  kdj: [series('k', 'marketChart.series.k'), series('d', 'marketChart.series.d'), series('j', 'marketChart.series.j')],
  macd: [
    series('dif', 'marketChart.series.dif'),
    series('dea', 'marketChart.series.dea'),
    series('positive', 'marketChart.series.macdPositive'),
    series('negative', 'marketChart.series.macdNegative'),
  ],
  mfi: [
    series('mfi1', 'marketChart.series.mfi1', 'period'),
    series('mfi2', 'marketChart.series.mfi2', 'period'),
    series('mfi3', 'marketChart.series.mfi3', 'period'),
  ],
  momentum: [
    series('momentum', 'marketChart.series.momentum'),
    series('signal', 'marketChart.series.momentumSignal'),
  ],
  obv: [
    series('obv', 'marketChart.series.obv'),
    series('ma', 'marketChart.series.ma', 'period'),
    series('ema', 'marketChart.series.ema', 'period'),
  ],
  rsi: [
    series('rsi1', 'marketChart.series.rsi1', 'period'),
    series('rsi2', 'marketChart.series.rsi2', 'period'),
    series('rsi3', 'marketChart.series.rsi3', 'period'),
    series('upper', 'marketChart.series.upperGuide', 'value'),
    series('lower', 'marketChart.series.lowerGuide', 'value'),
  ],
  sar: [series('sar', 'marketChart.series.sar')],
  sma: [],
  stochRsi: [series('k', 'marketChart.series.stochK'), series('d', 'marketChart.series.stochD')],
  supertrend: [series('up', 'marketChart.series.upTrend'), series('down', 'marketChart.series.downTrend')],
  volume: [
    series('up', 'marketChart.series.volumeUp'),
    series('down', 'marketChart.series.volumeDown'),
  ],
  vwap: [series('vwap', 'marketChart.series.vwap')],
  williamsR: [series('williamsR', 'marketChart.series.williamsR')],
} satisfies {
  [Id in MarketIndicatorId]: MarketIndicatorSeriesDefinition<Id>[]
}

export function cloneMarketIndicatorAppearanceSettings(
  settings: MarketIndicatorAppearanceSettings,
) {
  return Object.fromEntries(Object.entries(settings).map(([indicatorId, seriesSettings]) => [
    indicatorId,
    Object.fromEntries(Object.entries(seriesSettings).map(([seriesKey, setting]) => [
      seriesKey,
      { ...setting },
    ])),
  ])) as MarketIndicatorAppearanceSettings
}

export function parseMarketIndicatorAppearanceSettings(
  value: unknown,
): MarketIndicatorAppearanceSettings {
  const defaults = cloneMarketIndicatorAppearanceSettings(defaultMarketIndicatorAppearanceSettings)
  if (!isRecord(value)) return defaults

  Object.entries(defaults).forEach(([indicatorId, seriesSettings]) => {
    const storedIndicator = isRecord(value[indicatorId]) ? value[indicatorId] : {}
    Object.entries(seriesSettings).forEach(([seriesKey, fallback]) => {
      const stored = isRecord(storedIndicator[seriesKey]) ? storedIndicator[seriesKey] : {}
      const mutableSeriesSettings = seriesSettings as Record<string, MarketIndicatorSeriesSetting>
      mutableSeriesSettings[seriesKey] = {
        ...fallback,
        color: typeof stored.color === 'string' && /^#[0-9a-f]{6}$/i.test(stored.color)
          ? stored.color
          : fallback.color,
        enabled: typeof stored.enabled === 'boolean' ? stored.enabled : fallback.enabled,
        lineWidth: isLineWidth(stored.lineWidth) ? stored.lineWidth : fallback.lineWidth,
        period: parseBoundedInteger(stored.period, fallback.period, 1, 200),
        value: parseBoundedNumber(stored.value, fallback.value, -100_000, 100_000),
      }
    })
  })

  return defaults
}

function series<Id extends MarketIndicatorId>(
  key: MarketIndicatorSeriesKey<Id>,
  labelKey: MarketIndicatorSeriesDefinition<Id>['labelKey'],
  numericSetting?: MarketIndicatorSeriesDefinition<Id>['numericSetting'],
): MarketIndicatorSeriesDefinition<Id> {
  return { key, labelKey, numericSetting }
}

function parseBoundedInteger(
  value: unknown,
  fallback: number | undefined,
  minimum: number,
  maximum: number,
) {
  if (fallback === undefined) return undefined
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, Math.round(value)))
    : fallback
}

function parseBoundedNumber(
  value: unknown,
  fallback: number | undefined,
  minimum: number,
  maximum: number,
) {
  if (fallback === undefined) return undefined
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(maximum, Math.max(minimum, value))
    : fallback
}

function isLineWidth(value: unknown): value is MarketMovingAverageLineWidth {
  return value === 1 || value === 2 || value === 3 || value === 4
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
