import type { CandidateListing, ChartTarget } from './chartSearchResponse.ts'

export function candidateListingDisplayName(candidate: CandidateListing) {
  return candidate.displayName ?? candidate.symbol
}

export function chartTargetPath(target: ChartTarget) {
  const params = new URLSearchParams({
    endTime: String(target.endTime),
    listingId: target.listingId,
    startTime: String(target.startTime),
    timeframe: target.timeframe,
  })

  params.set('highlightStartTime', String(target.highlightStartTime ?? target.startTime))
  params.set('highlightEndTime', String(target.highlightEndTime ?? target.endTime))

  return `/charts?${params.toString()}`
}

export function chartTargetKey(target: ChartTarget) {
  return [target.listingId, target.timeframe, target.startTime, target.endTime].join(':')
}

export function formatScore(value: number) {
  return `${Math.round(value * 100)}%`
}
