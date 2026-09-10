import { useMemo } from 'react'
import type {
  MarketIndicatorAppearanceSettings,
  MarketIndicatorCalculationSettings,
  MarketIndicatorSeriesSetting,
} from './marketIndicatorAppearance'
import type { MarketMovingAverageLine } from './marketMovingAverageSettings'

export type MarketMovingAverageCalculationLine = Pick<MarketMovingAverageLine, 'enabled' | 'period'>

type MarketIndicatorCalculationInputs = {
  appearanceSettings: MarketIndicatorCalculationSettings
  movingAverageLines: MarketMovingAverageCalculationLine[]
}

export function useMarketIndicatorCalculationInputs(
  appearanceSettings: MarketIndicatorAppearanceSettings,
  movingAverageLines: MarketMovingAverageLine[],
) {
  const serializedInputs = serializeCalculationInputs(appearanceSettings, movingAverageLines)
  return useMemo(
    () => JSON.parse(serializedInputs) as MarketIndicatorCalculationInputs,
    [serializedInputs],
  )
}

function serializeCalculationInputs(
  appearanceSettings: MarketIndicatorAppearanceSettings,
  movingAverageLines: MarketMovingAverageLine[],
) {
  return JSON.stringify({
    appearanceSettings: Object.fromEntries(Object.entries(appearanceSettings).map(([
      indicatorId,
      seriesSettings,
    ]) => [
      indicatorId,
      Object.fromEntries(Object.entries(seriesSettings).map(([seriesKey, setting]) => [
        seriesKey,
        pickCalculationSetting(setting),
      ])),
    ])) as MarketIndicatorCalculationSettings,
    movingAverageLines: movingAverageLines.map(({ enabled, period }) => ({ enabled, period })),
  })
}

function pickCalculationSetting(setting: MarketIndicatorSeriesSetting) {
  return {
    enabled: setting.enabled,
    period: setting.period,
  }
}
