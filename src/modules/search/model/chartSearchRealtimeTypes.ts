import type { ChartSearchSseChange } from '../api/chartSearchStream'

export type ChartSearchStreamFallbackReason =
  | 'connection-limit-exceeded'
  | 'service-unavailable'
  | 'transport-error'

export type ChartSearchUpdateSource = ChartSearchSseChange['source'] | 'polling'

export type ChartSearchUpdate = {
  changedRequestIds: number[]
  source: ChartSearchUpdateSource
}
