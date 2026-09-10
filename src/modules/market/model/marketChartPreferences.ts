import {
  type MarketIndicatorId,
} from './marketIndicatorDefinitions.ts'
import {
  defaultMarketIndicatorIds,
  marketIndicatorRegistry,
} from './marketIndicatorRegistry.ts'
import {
  defaultMarketIndicatorSettings,
  normalizeMarketIndicatorSettings,
  type MarketIndicatorSettings,
} from './marketIndicatorSettings.ts'
import {
  cloneMarketIndicatorAppearanceSettings,
  defaultMarketIndicatorAppearanceSettings,
  parseMarketIndicatorAppearanceSettings,
  type MarketIndicatorAppearanceSettings,
} from './marketIndicatorAppearance.ts'
import {
  defaultMarketMovingAverageLines,
  maximumMovingAverageLineCount,
  type MarketMovingAverageLine,
  type MarketMovingAverageLineWidth,
} from './marketMovingAverageSettings.ts'

export type MarketChartPreferences = {
  activeIndicators: MarketIndicatorId[]
  indicatorAppearanceSettings: MarketIndicatorAppearanceSettings
  indicatorSettings: MarketIndicatorSettings
  movingAverageLines: MarketMovingAverageLine[]
}

const storageKey = 'catch-next-trading:market-chart-preferences:v5'
const legacyStorageKeys = [
  'catch-next-trading:market-chart-preferences:v4',
  'catch-next-trading:market-chart-preferences:v3',
  'catch-next-trading:market-chart-preferences:v2',
  'catch-next-trading:market-chart-preferences:v1',
]
const previousDefaultMovingAverageLines: MarketMovingAverageLine[] = [
  { color: '#f4b860', enabled: true, lineWidth: 1, period: 20 },
  { color: '#60a5fa', enabled: false, lineWidth: 1, period: 5 },
  { color: '#f472b6', enabled: false, lineWidth: 1, period: 10 },
  { color: '#34d399', enabled: false, lineWidth: 1, period: 50 },
  { color: '#a78bfa', enabled: false, lineWidth: 1, period: 100 },
]
const validIndicatorIds = new Set(marketIndicatorRegistry.map((definition) => definition.id))

export function loadMarketChartPreferences(): MarketChartPreferences {
  const defaults = createDefaultPreferences()

  if (typeof window === 'undefined') return defaults

  try {
    const stored = window.localStorage.getItem(storageKey)
    if (stored) return parseMarketChartPreferences(JSON.parse(stored))

    const legacyEntry = legacyStorageKeys
      .map((key) => ({ key, value: window.localStorage.getItem(key) }))
      .find((entry) => entry.value !== null)
    if (!legacyEntry?.value) return defaults

    const legacyValue: unknown = JSON.parse(legacyEntry.value)
    const migrated = parseMarketChartPreferences(legacyValue)
    if (legacyEntry.key.endsWith(':v4')) {
      migratePreviousIndicatorDefaults(migrated, legacyValue)
    }
    if (legacyEntry.key.endsWith(':v3') && hasMovingAverageLines(
      migrated.movingAverageLines,
      previousDefaultMovingAverageLines,
    )) {
      migrated.movingAverageLines = defaultMarketMovingAverageLines.map((line) => ({ ...line }))
    }
    if (legacyEntry.key.endsWith(':v1')) {
      migrated.movingAverageLines = migrated.movingAverageLines.map((line) => ({
        ...line,
        lineWidth: 1,
      }))
    }
    saveMarketChartPreferences(migrated)
    return migrated
  } catch {
    return defaults
  }
}

function migratePreviousIndicatorDefaults(
  preferences: MarketChartPreferences,
  legacyValue: unknown,
) {
  const storedSettings = isRecord(legacyValue) && isRecord(legacyValue.indicatorSettings)
    ? legacyValue.indicatorSettings
    : {}
  const storedCci = isRecord(storedSettings.cci) ? storedSettings.cci : {}
  const storedMomentum = isRecord(storedSettings.momentum) ? storedSettings.momentum : {}

  if (storedCci.period === 9) {
    preferences.indicatorSettings.cci.period = defaultMarketIndicatorSettings.cci.period
  }
  if (storedMomentum.period === 14 && storedMomentum.signalPeriod === undefined) {
    preferences.indicatorSettings.momentum = {
      ...defaultMarketIndicatorSettings.momentum,
    }
  }
}

export function saveMarketChartPreferences(preferences: MarketChartPreferences) {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(storageKey, JSON.stringify(preferences))
  } catch {
    // Storage can be unavailable in private browsing or when its quota is full.
  }
}

export function parseMarketChartPreferences(value: unknown): MarketChartPreferences {
  const defaults = createDefaultPreferences()
  if (!isRecord(value)) return defaults

  const activeIndicators = Array.isArray(value.activeIndicators)
    ? [...new Set(value.activeIndicators.filter((indicator): indicator is MarketIndicatorId => (
      typeof indicator === 'string' && validIndicatorIds.has(indicator as MarketIndicatorId)
    )))]
    : defaults.activeIndicators
  const indicatorSettings = isRecord(value.indicatorSettings)
    ? mergeIndicatorSettings(value.indicatorSettings)
    : defaults.indicatorSettings
  const indicatorAppearanceSettings = parseMarketIndicatorAppearanceSettings(
    value.indicatorAppearanceSettings,
  )
  const movingAverageLines = Array.isArray(value.movingAverageLines)
    ? value.movingAverageLines
      .slice(0, maximumMovingAverageLineCount)
      .map((line, index) => parseMovingAverageLine(line, defaults.movingAverageLines[index]))
    : defaults.movingAverageLines

  return {
    activeIndicators,
    indicatorAppearanceSettings,
    indicatorSettings,
    movingAverageLines: movingAverageLines.length === maximumMovingAverageLineCount
      ? movingAverageLines
      : defaults.movingAverageLines,
  }
}

function createDefaultPreferences(): MarketChartPreferences {
  return {
    activeIndicators: [...defaultMarketIndicatorIds],
    indicatorAppearanceSettings: cloneMarketIndicatorAppearanceSettings(
      defaultMarketIndicatorAppearanceSettings,
    ),
    indicatorSettings: cloneIndicatorSettings(defaultMarketIndicatorSettings),
    movingAverageLines: defaultMarketMovingAverageLines.map((line) => ({ ...line })),
  }
}

function mergeIndicatorSettings(value: Record<string, unknown>) {
  return Object.fromEntries(marketIndicatorRegistry.map(({ id }) => [
    id,
    normalizeMarketIndicatorSettings(id, value[id]),
  ])) as MarketIndicatorSettings
}

function cloneIndicatorSettings(settings: MarketIndicatorSettings) {
  return Object.fromEntries(Object.entries(settings).map(([id, values]) => [id, { ...values }])) as MarketIndicatorSettings
}

function parseMovingAverageLine(value: unknown, fallback: MarketMovingAverageLine) {
  if (!isRecord(value)) return { ...fallback }
  const period = typeof value.period === 'number' && Number.isInteger(value.period)
    ? Math.min(200, Math.max(1, value.period))
    : fallback.period
  const lineWidth = isLineWidth(value.lineWidth) ? value.lineWidth : fallback.lineWidth
  const color = typeof value.color === 'string' && /^#[0-9a-f]{6}$/i.test(value.color)
    ? value.color
    : fallback.color

  return {
    color,
    enabled: typeof value.enabled === 'boolean' ? value.enabled : fallback.enabled,
    lineWidth,
    period,
  }
}

function isLineWidth(value: unknown): value is MarketMovingAverageLineWidth {
  return value === 1 || value === 2 || value === 3 || value === 4
}

function hasMovingAverageLines(left: MarketMovingAverageLine[], right: MarketMovingAverageLine[]) {
  return left.length === right.length && left.every((line, index) => {
    const other = right[index]
    return other !== undefined
      && line.color === other.color
      && line.enabled === other.enabled
      && line.lineWidth === other.lineWidth
      && line.period === other.period
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
