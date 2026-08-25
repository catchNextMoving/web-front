import {
  marketIndicatorSeriesDefinitions,
  type AnyMarketIndicatorSeriesDefinition,
} from './marketIndicatorAppearance.ts'
import {
  marketIndicatorDefinitions,
  type MarketIndicatorDefinition,
  type MarketIndicatorId,
} from './marketIndicatorDefinitions.ts'
import {
  marketIndicatorParameterDefinitions,
  type MarketIndicatorParameterDefinition,
} from './marketIndicatorSettings.ts'

export type MarketIndicatorRegistryEntry = MarketIndicatorDefinition & {
  parameterDefinitions: MarketIndicatorParameterDefinition[]
  seriesDefinitions: AnyMarketIndicatorSeriesDefinition[]
}

export const marketIndicatorRegistry = marketIndicatorDefinitions.map((definition) => ({
  ...definition,
  parameterDefinitions: marketIndicatorParameterDefinitions[definition.id] ?? [],
  seriesDefinitions: marketIndicatorSeriesDefinitions[definition.id] ?? [],
})) satisfies MarketIndicatorRegistryEntry[]

export const marketIndicatorRegistryById = Object.fromEntries(
  marketIndicatorRegistry.map((definition) => [definition.id, definition]),
) as Record<MarketIndicatorId, MarketIndicatorRegistryEntry>

export const defaultMarketIndicatorIds = marketIndicatorRegistry
  .filter((definition) => definition.defaultActive)
  .sort((left, right) => (left.defaultOrder ?? 0) - (right.defaultOrder ?? 0))
  .map((definition) => definition.id)

export const quickMarketIndicatorIds = marketIndicatorRegistry
  .filter((definition) => definition.quickOrder !== undefined)
  .sort((left, right) => (left.quickOrder ?? 0) - (right.quickOrder ?? 0))
  .map((definition) => definition.id)

export const marketPaneIndicatorIds = marketIndicatorRegistry
  .filter((definition) => definition.placement === 'pane')
  .map((definition) => definition.id)

export function toggleMarketIndicator(
  activeIndicators: MarketIndicatorId[],
  indicatorId: MarketIndicatorId,
) {
  return activeIndicators.includes(indicatorId)
    ? activeIndicators.filter((id) => id !== indicatorId)
    : [...activeIndicators, indicatorId]
}
