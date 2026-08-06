import type { MarketListing, MarketTimeframe } from '../../lib/api/marketData'

export type TimeframeGroup = {
  items: MarketTimeframe[]
  label: string
}

const timeframeUnitSeconds: Record<string, number> = {
  s: 1,
  m: 60,
  h: 60 * 60,
  d: 24 * 60 * 60,
  w: 7 * 24 * 60 * 60,
  M: 30 * 24 * 60 * 60,
}

export function createTimeframeGroups(timeframes: MarketTimeframe[]): TimeframeGroup[] {
  const groups = new Map<string, MarketTimeframe[]>()

  timeframes.forEach((timeframe) => {
    const label = parseTimeframe(timeframe)?.unit ?? 'other'
    const items = groups.get(label) ?? []
    groups.set(label, [...items, timeframe])
  })

  return Array.from(groups, ([label, items]) => ({ items, label }))
}

export function formatTimeframeOption(timeframe: MarketTimeframe) {
  return parseTimeframe(timeframe)?.amount ?? timeframe
}

export function getDefaultTimeframe(listing: MarketListing) {
  return listing.supportedTimeframes.includes('1d')
    ? '1d'
    : listing.supportedTimeframes[0]
}

export function getTimeframeStepSeconds(timeframe: MarketTimeframe) {
  const parsed = parseTimeframe(timeframe)

  if (!parsed) {
    // The catalog remains open to provider-specific values. One day is used only
    // to choose an initial request window until candle spacing can be inferred.
    return timeframeUnitSeconds.d
  }

  return Number(parsed.amount) * timeframeUnitSeconds[parsed.unit]
}

function parseTimeframe(timeframe: MarketTimeframe) {
  const match = /^(\d+)(s|m|h|d|w|M)$/.exec(timeframe)

  if (!match) {
    return null
  }

  return {
    amount: match[1],
    unit: match[2],
  }
}
