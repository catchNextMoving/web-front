import type { ChartSearchSseChange } from '../api/chartSearchStream'

export type ChartSearchUpdateSource = ChartSearchSseChange['source'] | 'polling'

export type ChartSearchUpdate = {
  changedRequestIds: number[]
  source: ChartSearchUpdateSource
}
