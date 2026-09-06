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

// Calendar candles open at UTC month/year boundaries, not at fixed day intervals.
export function advanceTimeframe(time: number, timeframe: MarketTimeframe, count: number) {
  const parsed = parseTimeframe(timeframe)

  if (parsed?.unit === 'M' || parsed?.unit === 'y') {
    const date = new Date(time * 1_000)
    const amount = Number(parsed.amount) * count
    date.setUTCHours(0, 0, 0, 0)
    date.setUTCDate(1)
    if (parsed.unit === 'M') {
      date.setUTCMonth(date.getUTCMonth() + amount)
    } else {
      date.setUTCFullYear(date.getUTCFullYear() + amount, 0, 1)
    }
    return date.getTime() / 1_000
  }

  if (!parsed) {
    // Keep the existing one-day request-window fallback for provider-specific codes.
    return time + timeframeUnitSeconds.d * count
  }

  return time + Number(parsed.amount) * timeframeUnitSeconds[parsed.unit] * count
}

function parseTimeframe(timeframe: MarketTimeframe) {
  const match = /^(\d+)(s|m|h|d|w|M|y)$/.exec(timeframe)

  if (!match) {
    return null
  }

  return {
    amount: match[1],
    unit: match[2],
  }
}
