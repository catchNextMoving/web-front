import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceTimeframe, createTimeframeGroups } from '../../src/modules/market/model/marketTimeframes.ts'
import {
  getCandleChangePercent,
  getChartTooltipPosition,
  getMarketPriceFractionDigits,
} from '../../src/modules/market/model/marketPricePresentation.ts'
import { getMarketChartPriceFormat } from '../../src/modules/market/model/marketChartFormats.ts'
import {
  calculateAtr,
  calculateBollingerBands,
  calculateCci,
  calculateDmi,
  calculateEmv,
  calculateExponentialMovingAverage,
  calculateKdj,
  calculateMacd,
  calculateMfi,
  calculateMomentum,
  calculateObv,
  calculateParabolicSar,
  calculateRsi,
  calculateSimpleMovingAverage,
  calculateStochRsi,
  calculateSupertrend,
  calculateVwap,
  calculateWilliamsR,
} from '../../src/modules/market/model/marketIndicators.ts'
import { selectLatestDisplayCandles } from '../../src/modules/market/model/marketCandleWindow.ts'
import {
  loadMarketChartPreferences,
  parseMarketChartPreferences,
  saveMarketChartPreferences,
} from '../../src/modules/market/model/marketChartPreferences.ts'
import {
  defaultMarketIndicatorIds,
  marketIndicatorRegistry,
  marketPaneIndicatorIds,
} from '../../src/modules/market/model/marketIndicatorRegistry.ts'
import { calculateMarketIndicatorData } from '../../src/modules/market/model/marketIndicatorData.ts'
import {
  defaultMarketIndicatorAppearanceSettings,
  parseMarketIndicatorAppearanceSettings,
} from '../../src/modules/market/model/marketIndicatorAppearance.ts'
import {
  defaultMarketIndicatorSettings,
  getMarketIndicatorParameterSummary,
  isMarketIndicatorSettingsValid,
  marketIndicatorParameterDefinitions,
  normalizeMarketIndicatorSettings,
} from '../../src/modules/market/model/marketIndicatorSettings.ts'
import { defaultMarketMovingAverageLines } from '../../src/modules/market/model/marketMovingAverageSettings.ts'
import {
  getRequiredMarketIndicatorWarmup,
  minimumMarketIndicatorWarmup,
} from '../../src/modules/market/model/marketIndicatorWarmup.ts'
import type { MarketCandle } from '../../src/modules/market/api/marketData.ts'
import type { MarketListing } from '../../src/modules/market/api/marketData.ts'
import { filterMarketListingOptions } from '../../src/modules/market/model/useMarketSymbolCombobox.ts'

test('calendar timeframes retain catalog order and distinguish minutes, months, and years', () => {
  assert.deepEqual(createTimeframeGroups(['1m', '5m', '1w', '1M', '1y']), [
    { label: 'm', items: ['1m', '5m'] },
    { label: 'w', items: ['1w'] },
    { label: 'M', items: ['1M'] },
    { label: 'y', items: ['1y'] },
  ])
  assert.deepEqual(createTimeframeGroups(['1d']), [{ label: 'd', items: ['1d'] }])
})

test('calendar ranges advance across short months, leap years, and year boundaries in UTC', () => {
  const epoch = (date: string) => Date.parse(date) / 1_000
  for (const [start, timeframe, count, end] of [
    ['2023-02-01T00:00:00Z', '1M', 1, '2023-03-01T00:00:00Z'],
    ['2024-02-01T00:00:00Z', '1M', 1, '2024-03-01T00:00:00Z'],
    ['2024-12-01T00:00:00Z', '1M', 2, '2025-02-01T00:00:00Z'],
    ['2024-01-01T00:00:00Z', '1y', 1, '2025-01-01T00:00:00Z'],
    ['2023-01-01T00:00:00Z', '1y', 3, '2026-01-01T00:00:00Z'],
  ] as const) {
    assert.equal(advanceTimeframe(epoch(start), timeframe, count), epoch(end))
  }
  assert.equal(advanceTimeframe(1_000, '5m', 3), 1_900)
  assert.equal(advanceTimeframe(1_000, '1h', 2), 8_200)
})

test('price precision follows the loaded candle values up to exchange-style eight decimals', () => {
  assert.equal(getMarketPriceFractionDigits([candle(63_245.12)]), 2)
  assert.equal(getMarketPriceFractionDigits([candle(12.3456)]), 4)
  assert.equal(getMarketPriceFractionDigits([candle(0.00001234)]), 8)
})

test('candle change uses the hovered candle open and close prices', () => {
  assert.equal(getCandleChangePercent(candle({ open: 100, close: 105 })), 5)
  assert.equal(getCandleChangePercent(candle({ open: 100, close: 97.5 })), -2.5)
})

test('chart tooltip follows the pointer and flips before chart edges', () => {
  assert.deepEqual(getChartTooltipPosition({
    containerHeight: 560,
    containerWidth: 800,
    pointerX: 100,
    pointerY: 100,
  }), { left: 116, top: 116 })
  assert.deepEqual(getChartTooltipPosition({
    containerHeight: 560,
    containerWidth: 800,
    pointerX: 700,
    pointerY: 500,
  }), { left: 472, top: 294 })
  assert.deepEqual(getChartTooltipPosition({
    containerHeight: 200,
    containerWidth: 300,
    pointerX: 290,
    pointerY: 190,
  }), { left: 62, top: 8 })
})

test('symbol search matches display names and normalized market symbols', () => {
  const listing = {
    assetClass: 'crypto',
    baseSymbol: 'BTC',
    currency: 'USDT',
    dataProvider: 'binance',
    displayName: 'Bitcoin Perpetual',
    exchange: 'BINANCE',
    id: 'binance-perp-btcusdt',
    instrumentType: 'perpetual_future',
    market: 'futures',
    marketType: 'USD_M_FUTURES',
    productForm: 'derivative',
    quoteSymbol: 'USDT',
    status: 'TRADING',
    supportedTimeframes: ['1h'],
    symbol: 'BTCUSDT',
    tradingSupported: true,
  } satisfies MarketListing

  assert.deepEqual(filterMarketListingOptions([listing], 'btc/usdt'), [listing])
  assert.deepEqual(filterMarketListingOptions([listing], 'bitcoin'), [listing])
  assert.deepEqual(filterMarketListingOptions([listing], 'ethereum'), [])
})

test('moving average and Bollinger Bands use warmup candles before the visible range', () => {
  const candles = Array.from({ length: 25 }, (_, index) => candle({
    close: index + 1,
    high: index + 1,
    low: index + 1,
    open: index + 1,
    time: index + 1,
  }))
  const visibleCandles = selectLatestDisplayCandles(candles, 5)
  const visibleStartTime = visibleCandles[0].time
  const movingAverage = calculateSimpleMovingAverage(candles, 20)
    .filter((point) => point.time >= visibleStartTime)
  const bands = calculateBollingerBands(candles, 20)
    .filter((point) => point.time >= visibleStartTime)

  assert.equal(visibleCandles.length, 5)
  assert.equal(movingAverage.length, 5)
  assert.equal(movingAverage[0].value, 11.5)
  assert.equal(bands.length, 5)
  assert.equal(bands[0].middle, 11.5)
  assert.ok(bands[0].upper > bands[0].middle)
  assert.ok(bands[0].lower < bands[0].middle)
})

test('RSI and MACD produce stable oscillator data after their warmup periods', () => {
  const risingCandles = Array.from({ length: 80 }, (_, index) => candle({
    close: index + 1,
    high: index + 1,
    low: index + 1,
    open: index + 1,
    time: index + 1,
  }))
  const rsi = calculateRsi(risingCandles)
  const macd = calculateMacd(risingCandles)
  const latestMacd = macd.at(-1)

  assert.equal(rsi[0].time, 15)
  assert.equal(rsi.at(-1)?.value, 100)
  assert.ok(latestMacd?.signal !== null)
  assert.ok(Math.abs(latestMacd?.histogram ?? 1) < 1e-10)
})

test('indicator warmup expands for nested maximum-period calculations', () => {
  const settings = structuredClone(defaultMarketIndicatorSettings)
  settings.macd = { fastPeriod: 199, signalPeriod: 200, slowPeriod: 200 }
  settings.stochRsi = { period: 200, smoothD: 200, smoothK: 200, stochasticPeriod: 200 }

  assert.equal(getRequiredMarketIndicatorWarmup({
    activeIndicators: ['sma', 'volume'],
    appearanceSettings: defaultMarketIndicatorAppearanceSettings,
    movingAverageLines: defaultMarketMovingAverageLines,
    settings,
  }), minimumMarketIndicatorWarmup)
  assert.equal(getRequiredMarketIndicatorWarmup({
    activeIndicators: ['macd'],
    appearanceSettings: defaultMarketIndicatorAppearanceSettings,
    movingAverageLines: defaultMarketMovingAverageLines,
    settings,
  }), 398)
  assert.equal(getRequiredMarketIndicatorWarmup({
    activeIndicators: ['stochRsi'],
    appearanceSettings: defaultMarketIndicatorAppearanceSettings,
    movingAverageLines: defaultMarketMovingAverageLines,
    settings,
  }), 797)
})

test('all OHLCV indicators produce finite values after warmup', () => {
  const candles = Array.from({ length: 240 }, (_, index) => {
    const close = 100 + index * 0.2 + Math.sin(index / 4) * 6
    return candle({
      close,
      high: close + 2 + index % 3,
      low: close - 2 - index % 2,
      open: close + Math.cos(index / 3),
      time: 1_704_153_600 + index * 3_600,
      volume: 100 + (index % 17) * 12,
    })
  })
  const singleValueResults = [
    calculateExponentialMovingAverage(candles),
    calculateAtr(candles),
    calculateParabolicSar(candles),
    calculateRsi(candles),
    calculateWilliamsR(candles),
    calculateCci(candles),
    calculateVwap(candles),
    calculateObv(candles),
    calculateMfi(candles),
  ]
  const multiValueResults = [
    calculateDmi(candles),
    calculateSupertrend(candles),
    calculateKdj(candles),
    calculateStochRsi(candles),
    calculateMomentum(candles),
    calculateEmv(candles),
  ]

  singleValueResults.forEach((result) => {
    assert.ok(result.length > 0)
    assert.ok(result.every((point) => Number.isFinite(point.value)))
  })
  multiValueResults.forEach((result) => {
    assert.ok(result.length > 0)
    assert.ok(result.every((point) => Object.values(point.values).every(Number.isFinite)))
  })
})

test('UTC daily VWAP resets at the day boundary and uses candle volume', () => {
  const candles = [
    candle({ close: 10, high: 12, low: 8, time: 1_704_153_600, volume: 1 }),
    candle({ close: 20, high: 22, low: 18, time: 1_704_157_200, volume: 3 }),
    candle({ close: 30, high: 32, low: 28, time: 1_704_240_000, volume: 2 }),
  ]
  const vwap = calculateVwap(candles)

  assert.deepEqual(vwap.map((point) => point.value), [10, 17.5, 30])
  assert.deepEqual(calculateObv(candles).map((point) => point.value), [0, 3, 5])
})

test('MTM and EMV expose their configured average lines', () => {
  const candles = [10, 12, 15, 14, 18, 20, 19].map((close, index) => candle({
    close,
    high: close + 2,
    low: close - 2,
    open: close - 1,
    time: index + 1,
    volume: 100 + index * 10,
  }))
  const momentum = calculateMomentum(candles, 2, 2)
  const emv = calculateEmv(candles, 2, 2)

  assert.deepEqual(momentum.slice(-2).map((point) => point.values), [
    { momentum: 6, signal: 4.5 },
    { momentum: 1, signal: 3.5 },
  ])
  assert.ok(emv.length > 0)
  assert.ok(emv.every((point) => Number.isFinite(point.values.emv)))
  assert.ok(emv.every((point) => Number.isFinite(point.values.signal)))
})

test('chart price format preserves low-priced asset precision', () => {
  const priceFormat = getMarketChartPriceFormat([candle(0.00001234)])

  assert.equal(priceFormat.formatter?.(0.00001234), '0.00001234')
  assert.equal(priceFormat.minMove, 0.00000001)
})

test('chart indicators default to VOL and MA 7, 20, 100 with supported parameter presets', () => {
  assert.deepEqual(defaultMarketIndicatorIds, ['volume', 'sma'])
  assert.ok(defaultMarketMovingAverageLines.every((line) => line.lineWidth === 1))
  assert.deepEqual(
    defaultMarketMovingAverageLines.filter((line) => line.enabled).map((line) => line.period),
    [7, 20, 100],
  )
  assert.equal(getMarketIndicatorParameterSummary('sma', defaultMarketIndicatorSettings), '20')
  assert.equal(getMarketIndicatorParameterSummary('macd', defaultMarketIndicatorSettings), '12, 26, 9')
  assert.equal(getMarketIndicatorParameterSummary('momentum', defaultMarketIndicatorSettings), '10, 10')
  assert.equal(getMarketIndicatorParameterSummary('emv', defaultMarketIndicatorSettings), '14, 9')
  assert.equal(getMarketIndicatorParameterSummary('cci', defaultMarketIndicatorSettings), '20')
  assert.equal(getMarketIndicatorParameterSummary('vwap', defaultMarketIndicatorSettings), '')
  assert.ok(marketIndicatorParameterDefinitions.sma?.[0].options.includes(5))
  assert.ok(marketIndicatorParameterDefinitions.sma?.[0].options.includes(100))
  assert.ok(marketIndicatorParameterDefinitions.sma?.[0].options.includes(200))
})

test('indicator registry exposes complete appearance and pane contracts', () => {
  marketIndicatorRegistry.forEach((definition) => {
    assert.deepEqual(
      Object.keys(defaultMarketIndicatorAppearanceSettings[definition.id]).sort(),
      definition.seriesDefinitions.map(({ key }) => key).sort(),
    )
  })
  assert.deepEqual(
    marketPaneIndicatorIds,
    marketIndicatorRegistry.filter(({ placement }) => placement === 'pane').map(({ id }) => id),
  )
})

test('plot appearance safely restores colors, widths, and periods', () => {
  const appearance = parseMarketIndicatorAppearanceSettings({
    bollinger: {
      upper: { color: '#112233', enabled: false, lineWidth: 3 },
    },
    ema: {
      ema1: { color: '#223344', enabled: true, lineWidth: 2, period: 999 },
    },
  })

  assert.equal(appearance.bollinger.upper.color, '#112233')
  assert.equal(appearance.bollinger.upper.enabled, false)
  assert.equal(appearance.bollinger.upper.lineWidth, 3)
  assert.equal(appearance.ema.ema1.period, 200)
  assert.equal(
    appearance.rsi.rsi1.period,
    defaultMarketIndicatorAppearanceSettings.rsi.rsi1.period,
  )
})

test('indicator settings normalize persisted values and reject unsafe draft periods', () => {
  assert.deepEqual(normalizeMarketIndicatorSettings('bollinger', {
    multiplier: -10,
    period: 20.5,
  }), {
    multiplier: 0.001,
    period: 21,
  })
  assert.deepEqual(normalizeMarketIndicatorSettings('macd', {
    fastPeriod: 30,
    signalPeriod: 9,
    slowPeriod: 20,
  }), defaultMarketIndicatorSettings.macd)
  assert.equal(isMarketIndicatorSettingsValid('bollinger', { multiplier: 2, period: 20.5 }), false)
  assert.deepEqual(calculateSimpleMovingAverage([candle(1), candle(2), candle(3)], 1.5), [])
})

test('indicator data calculates only indicators that are active', () => {
  const candles = Array.from({ length: 40 }, (_, index) => candle({
    close: index + 1,
    high: index + 2,
    low: index,
    open: index + 0.5,
    time: index + 1,
    volume: index + 10,
  }))
  const data = calculateMarketIndicatorData({
    activeIndicators: ['sma'],
    appearanceSettings: defaultMarketIndicatorAppearanceSettings,
    candles,
    movingAverageLines: defaultMarketMovingAverageLines,
    settings: defaultMarketIndicatorSettings,
    visibleStartTime: 1,
  })

  assert.ok(data.sma.some((line) => line.length > 0))
  assert.deepEqual(data.bollinger, [])
  assert.deepEqual(data.macd, [])
  assert.deepEqual(data.rsi, [])
})

test('stored chart preferences restore indicator selection and five MA lines safely', () => {
  const preferences = parseMarketChartPreferences({
    activeIndicators: ['sma', 'volume', 'rsi', 'unknown'],
    indicatorSettings: {
      rsi: { period: 24 },
    },
    movingAverageLines: [
      { color: '#112233', enabled: true, lineWidth: 3, period: 5 },
      { color: '#223344', enabled: true, lineWidth: 2, period: 20 },
      { color: '#334455', enabled: true, lineWidth: 2, period: 50 },
      { color: '#445566', enabled: false, lineWidth: 1, period: 100 },
      { color: '#556677', enabled: true, lineWidth: 4, period: 999 },
    ],
  })

  assert.deepEqual(preferences.activeIndicators, ['sma', 'volume', 'rsi'])
  assert.equal(preferences.indicatorSettings.rsi.period, 24)
  assert.equal(preferences.movingAverageLines.length, 5)
  assert.equal(preferences.movingAverageLines[4].period, 200)
})

test('chart preferences persist through browser local storage', () => {
  const storage = new Map<string, string>()
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    },
  })

  try {
    const preferences = parseMarketChartPreferences({
      activeIndicators: ['sma', 'volume', 'rsi'],
      indicatorSettings: { rsi: { period: 24 } },
      movingAverageLines: [
        { color: '#112233', enabled: true, lineWidth: 2, period: 5 },
        { color: '#223344', enabled: true, lineWidth: 2, period: 20 },
        { color: '#334455', enabled: false, lineWidth: 2, period: 50 },
        { color: '#445566', enabled: false, lineWidth: 2, period: 100 },
        { color: '#556677', enabled: false, lineWidth: 2, period: 200 },
      ],
    })
    saveMarketChartPreferences(preferences)

    const restored = loadMarketChartPreferences()
    assert.deepEqual(restored.activeIndicators, ['sma', 'volume', 'rsi'])
    assert.equal(restored.indicatorSettings.rsi.period, 24)
    assert.equal(restored.movingAverageLines[0].period, 5)
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

test('legacy default MA preferences migrate to 7, 20, and 100', () => {
  const storage = new Map<string, string>()
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  storage.set('catch-next-trading:market-chart-preferences:v3', JSON.stringify({
    activeIndicators: ['volume', 'sma'],
    indicatorAppearanceSettings: defaultMarketIndicatorAppearanceSettings,
    indicatorSettings: defaultMarketIndicatorSettings,
    movingAverageLines: [
      { color: '#f4b860', enabled: true, lineWidth: 1, period: 20 },
      { color: '#60a5fa', enabled: false, lineWidth: 1, period: 5 },
      { color: '#f472b6', enabled: false, lineWidth: 1, period: 10 },
      { color: '#34d399', enabled: false, lineWidth: 1, period: 50 },
      { color: '#a78bfa', enabled: false, lineWidth: 1, period: 100 },
    ],
  }))
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    },
  })

  try {
    const restored = loadMarketChartPreferences()
    assert.deepEqual(
      restored.movingAverageLines.filter((line) => line.enabled).map((line) => line.period),
      [7, 20, 100],
    )
    assert.ok(storage.has('catch-next-trading:market-chart-preferences:v5'))
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

test('v4 indicator defaults migrate to the current CCI and MTM contracts', () => {
  const storage = new Map<string, string>()
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, 'window')
  storage.set('catch-next-trading:market-chart-preferences:v4', JSON.stringify({
    activeIndicators: ['volume', 'sma'],
    indicatorAppearanceSettings: defaultMarketIndicatorAppearanceSettings,
    indicatorSettings: {
      ...defaultMarketIndicatorSettings,
      cci: { period: 9 },
      emv: { divisor: 10_000, period: 14 },
      momentum: { period: 14 },
      vwap: { period: 14 },
    },
    movingAverageLines: defaultMarketMovingAverageLines,
  }))
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => storage.get(key) ?? null,
        setItem: (key: string, value: string) => storage.set(key, value),
      },
    },
  })

  try {
    const restored = loadMarketChartPreferences()
    assert.deepEqual(restored.indicatorSettings.cci, { period: 20 })
    assert.deepEqual(restored.indicatorSettings.momentum, { period: 10, signalPeriod: 10 })
    assert.deepEqual(restored.indicatorSettings.emv, { period: 14, signalPeriod: 9 })
    assert.deepEqual(restored.indicatorSettings.vwap, {})
    assert.ok(storage.has('catch-next-trading:market-chart-preferences:v5'))
  } finally {
    if (originalWindow) Object.defineProperty(globalThis, 'window', originalWindow)
    else Reflect.deleteProperty(globalThis, 'window')
  }
})

function candle(input: number | Partial<MarketCandle>): MarketCandle {
  const close = typeof input === 'number' ? input : input.close ?? 1

  return {
    close,
    high: close,
    low: close,
    open: close,
    time: 1,
    volume: 1,
    ...(typeof input === 'number' ? {} : input),
  }
}
