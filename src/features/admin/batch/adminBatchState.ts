import type {
  AdminBatchRunStatus,
  AdminBatchSymbolRunStatusFilter,
  AdminBatchSymbolRunStatusGroup,
  AdminSymbolAssetClass,
  AdminSymbolExchange,
  AdminSymbolLifecycleEventQueryType,
  AdminSymbolLifecycleQueryCategory,
} from '../../../lib/api/adminBatch.ts'

export function getSymbolRunStatusQuery(filter: AdminBatchSymbolRunStatusFilter): {
  status?: AdminBatchRunStatus
  statusGroup?: AdminBatchSymbolRunStatusGroup
} {
  if (filter === 'UNFINISHED') {
    return { statusGroup: filter }
  }
  return filter ? { status: filter } : {}
}

export type AdminBatchViewMode = 'jobs' | 'executions' | 'targetDays' | 'manual'

export function getAdminBatchViewRequestPolicy(viewMode: AdminBatchViewMode) {
  return {
    dailyCurrentExecution: viewMode !== 'jobs',
    executionHistory: viewMode === 'executions',
    jobExecutions: viewMode === 'jobs',
    manualRequests: viewMode === 'manual',
    targetDayDetails: viewMode === 'targetDays',
  }
}

export type LifecycleEventFilters = {
  eventType: AdminSymbolLifecycleEventQueryType
  page: number
}

export type LifecycleEventFilterAction =
  | { type: 'eventType'; value: AdminSymbolLifecycleEventQueryType }
  | { type: 'page'; value: number }
  | { type: 'resetPage' }

export const initialLifecycleEventFilters: LifecycleEventFilters = {
  eventType: 'ALL',
  page: 1,
}

export function lifecycleEventFilterReducer(
  state: LifecycleEventFilters,
  action: LifecycleEventFilterAction,
): LifecycleEventFilters {
  switch (action.type) {
    case 'eventType':
      return { eventType: action.value, page: 1 }
    case 'page':
      return { ...state, page: action.value }
    case 'resetPage':
      return { ...state, page: 1 }
  }
}

export function toggleExpandedExecution(currentId: number | null, selectedId: number) {
  return currentId === selectedId ? null : selectedId
}

export type LifecycleFilters = {
  assetClass: AdminSymbolAssetClass
  category: AdminSymbolLifecycleQueryCategory
  exchange: AdminSymbolExchange
  page: number
}

export type LifecycleFilterAction =
  | { type: 'assetClass'; value: AdminSymbolAssetClass }
  | { type: 'category'; value: AdminSymbolLifecycleQueryCategory }
  | { type: 'exchange'; value: AdminSymbolExchange }
  | { type: 'page'; value: number }

export function createInitialLifecycleFilters(): LifecycleFilters {
  return {
    assetClass: 'crypto',
    category: 'ALL',
    exchange: 'BINANCE',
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
    case 'page':
      return { ...state, page: action.value }
  }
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

export function shiftIsoDate(value: string, days: number) {
  const date = new Date(`${value}T00:00:00Z`)
  if (!value || Number.isNaN(date.getTime())) {
    return value
  }
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}
