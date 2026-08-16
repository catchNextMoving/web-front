import type {
  AdminSymbolAssetClass,
  AdminSymbolExchange,
  AdminSymbolLifecycleQueryCategory,
} from '../../lib/api/adminBatch.ts'

export type LifecycleFilters = {
  assetClass: AdminSymbolAssetClass
  category: AdminSymbolLifecycleQueryCategory
  exchange: AdminSymbolExchange
  observedOn: string
  page: number
}

export type LifecycleFilterAction =
  | { type: 'assetClass'; value: AdminSymbolAssetClass }
  | { type: 'category'; value: AdminSymbolLifecycleQueryCategory }
  | { type: 'exchange'; value: AdminSymbolExchange }
  | { type: 'observedOn'; value: string }
  | { type: 'page'; value: number }

export const adminBatchRequestResources = [
  'runs',
  'runDetail',
  'symbolRuns',
  'symbolRunDetail',
  'lifecycleSummary',
  'lifecycle',
] as const

export type AdminBatchRequestResource = typeof adminBatchRequestResources[number]

export type AdminBatchRequestVersions = Record<'all' | AdminBatchRequestResource, number>

export type AdminBatchRequestVersionAction =
  | { type: 'all' }
  | { resource: AdminBatchRequestResource; type: 'resource' }

export const initialAdminBatchRequestVersions: AdminBatchRequestVersions = {
  all: 0,
  runs: 0,
  runDetail: 0,
  symbolRuns: 0,
  symbolRunDetail: 0,
  lifecycleSummary: 0,
  lifecycle: 0,
}

export function createInitialLifecycleFilters(now = new Date()): LifecycleFilters {
  return {
    assetClass: 'crypto',
    category: 'ALL',
    exchange: 'BINANCE',
    observedOn: getTodayInSeoul(now),
    page: 1,
  }
}

export function lifecycleFilterReducer(
  state: LifecycleFilters,
  action: LifecycleFilterAction,
): LifecycleFilters {
  switch (action.type) {
    case 'assetClass':
      return { ...state, assetClass: action.value, category: 'ALL', page: 1 }
    case 'category':
      return { ...state, category: action.value, page: 1 }
    case 'exchange':
      return { ...state, category: 'ALL', exchange: action.value, page: 1 }
    case 'observedOn':
      return { ...state, observedOn: action.value, page: 1 }
    case 'page':
      return { ...state, page: action.value }
  }
}

export function adminBatchRequestVersionReducer(
  state: AdminBatchRequestVersions,
  action: AdminBatchRequestVersionAction,
): AdminBatchRequestVersions {
  if (action.type === 'all') {
    return { ...state, all: state.all + 1 }
  }

  return { ...state, [action.resource]: state[action.resource] + 1 }
}

export function getTodayInSeoul(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'Asia/Seoul',
    year: 'numeric',
  }).formatToParts(now)
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${value.year}-${value.month}-${value.day}`
}

export function getYesterdayInSeoul(now = new Date()) {
  const today = new Date(`${getTodayInSeoul(now)}T00:00:00Z`)
  today.setUTCDate(today.getUTCDate() - 1)
  return today.toISOString().slice(0, 10)
}
