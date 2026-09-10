import type { MarketIndicatorAppearanceSettings } from './marketIndicatorAppearance.ts'
import type { MarketIndicatorId } from './marketIndicatorDefinitions.ts'
import {
  getMarketIndicatorSetting,
  type MarketIndicatorSettings,
} from './marketIndicatorSettings.ts'
import type { MarketMovingAverageLine } from './marketMovingAverageSettings.ts'

export const minimumMarketIndicatorWarmup = 200

type MarketIndicatorWarmupOptions = {
  activeIndicators: MarketIndicatorId[]
  appearanceSettings: MarketIndicatorAppearanceSettings
  movingAverageLines: MarketMovingAverageLine[]
  settings: MarketIndicatorSettings
}

export function getRequiredMarketIndicatorWarmup({
  activeIndicators,
  appearanceSettings,
  movingAverageLines,
  settings,
}: MarketIndicatorWarmupOptions) {
  const active = new Set(activeIndicators)
  const setting = (indicatorId: MarketIndicatorId, key: Parameters<typeof getMarketIndicatorSetting>[2]) => (
    getMarketIndicatorSetting(settings, indicatorId, key)
  )
  const requirements: number[] = [minimumMarketIndicatorWarmup]

  if (active.has('sma')) {
    requirements.push(maximumEnabledPeriod(movingAverageLines))
  }
  if (active.has('ema')) {
    requirements.push(maximumEnabledPeriod(Object.values(appearanceSettings.ema)))
  }
  if (active.has('bollinger')) {
    requirements.push(setting('bollinger', 'period') - 1)
  }
  if (active.has('rsi')) {
    requirements.push(maximumEnabledPeriod(Object.values(appearanceSettings.rsi)))
  }
  if (active.has('macd')) {
    requirements.push(setting('macd', 'slowPeriod') + setting('macd', 'signalPeriod') - 2)
  }
  if (active.has('dmi')) {
    requirements.push(setting('dmi', 'period') * 2 - 2)
  }
  if (active.has('sar')) {
    requirements.push(1)
  }
  if (active.has('supertrend')) {
    requirements.push(setting('supertrend', 'period'))
  }
  if (active.has('kdj')) {
    requirements.push(setting('kdj', 'period') - 1)
  }
  if (active.has('stochRsi')) {
    requirements.push(
      setting('stochRsi', 'period')
      + setting('stochRsi', 'stochasticPeriod')
      + setting('stochRsi', 'smoothK')
      + setting('stochRsi', 'smoothD')
      - 3,
    )
  }
  if (active.has('williamsR')) {
    requirements.push(setting('williamsR', 'period') - 1)
  }
  if (active.has('cci')) {
    requirements.push(setting('cci', 'period') - 1)
  }
  if (active.has('momentum')) {
    requirements.push(setting('momentum', 'period') + setting('momentum', 'signalPeriod') - 1)
  }
  if (active.has('atr')) {
    requirements.push(setting('atr', 'period') - 1)
  }
  if (active.has('obv')) {
    requirements.push(maximumEnabledPeriod(Object.values(appearanceSettings.obv)))
  }
  if (active.has('mfi')) {
    requirements.push(maximumEnabledPeriod(Object.values(appearanceSettings.mfi)))
  }
  if (active.has('emv')) {
    requirements.push(setting('emv', 'period') + setting('emv', 'signalPeriod') - 1)
  }

  return Math.max(...requirements)
}

function maximumEnabledPeriod(lines: Array<{ enabled: boolean; period?: number }>) {
  return lines.reduce((maximum, line) => (
    line.enabled && line.period ? Math.max(maximum, line.period) : maximum
  ), 0)
}
