import { useEffect, useMemo, useState } from 'react'
import type { MarketIndicatorAppearanceSettings } from './marketIndicatorAppearance'
import type { MarketIndicatorId } from './marketIndicatorDefinitions'
import {
  loadMarketChartPreferences,
  saveMarketChartPreferences,
} from './marketChartPreferences'
import type { MarketIndicatorSettings } from './marketIndicatorSettings'
import { getRequiredMarketIndicatorWarmup } from './marketIndicatorWarmup'
import type { MarketMovingAverageLine } from './marketMovingAverageSettings'

export function useMarketChartPreferences() {
  const initialPreferences = useMemo(() => loadMarketChartPreferences(), [])
  const [activeIndicators, setActiveIndicators] = useState<MarketIndicatorId[]>(
    initialPreferences.activeIndicators,
  )
  const [indicatorAppearanceSettings, setIndicatorAppearanceSettings] = useState<MarketIndicatorAppearanceSettings>(
    initialPreferences.indicatorAppearanceSettings,
  )
  const [indicatorSettings, setIndicatorSettings] = useState<MarketIndicatorSettings>(
    initialPreferences.indicatorSettings,
  )
  const [movingAverageLines, setMovingAverageLines] = useState<MarketMovingAverageLine[]>(
    initialPreferences.movingAverageLines,
  )
  const warmupCandleCount = useMemo(() => getRequiredMarketIndicatorWarmup({
    activeIndicators,
    appearanceSettings: indicatorAppearanceSettings,
    movingAverageLines,
    settings: indicatorSettings,
  }), [activeIndicators, indicatorAppearanceSettings, indicatorSettings, movingAverageLines])

  useEffect(() => {
    saveMarketChartPreferences({
      activeIndicators,
      indicatorAppearanceSettings,
      indicatorSettings,
      movingAverageLines,
    })
  }, [activeIndicators, indicatorAppearanceSettings, indicatorSettings, movingAverageLines])

  return {
    activeIndicators,
    indicatorAppearanceSettings,
    indicatorSettings,
    movingAverageLines,
    setActiveIndicators,
    setIndicatorAppearanceSettings,
    setIndicatorSettings,
    setMovingAverageLines,
    warmupCandleCount,
  }
}
