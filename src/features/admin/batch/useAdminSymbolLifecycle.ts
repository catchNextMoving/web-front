import { useEffect, useReducer, useState } from 'react'
import {
  getAdminSymbolLifecycle,
  getAdminSymbolLifecycleSummary,
  type AdminSymbolAssetClass,
  type AdminSymbolExchange,
  type AdminSymbolLifecyclePage,
  type AdminSymbolLifecycleQueryCategory,
  type AdminSymbolLifecycleSummary,
} from '../../../lib/api/adminBatch'
import { LIFECYCLE_PAGE_SIZE } from './adminBatchPresentation'
import {
  createInitialLifecycleFilters,
  lifecycleFilterReducer,
} from './adminBatchState'
import {
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminSymbolLifecycle() {
  const [filters, dispatchFilter] = useReducer(
    lifecycleFilterReducer,
    undefined,
    createInitialLifecycleFilters,
  )
  const [refreshVersion, refresh] = useReducer(increment, 0)
  const [summaryRetryVersion, retrySummaryRequest] = useReducer(increment, 0)
  const [listRetryVersion, retryListRequest] = useReducer(increment, 0)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [lifecycleSummary, setLifecycleSummary] =
    useState<AdminBatchRemoteState<AdminSymbolLifecycleSummary>>(loadingRemoteState)
  const [lifecycle, setLifecycle] =
    useState<AdminBatchRemoteState<AdminSymbolLifecyclePage>>(loadingRemoteState)

  useEffect(() => {
    const controller = new AbortController()
    getAdminSymbolLifecycleSummary({
      assetClass: filters.assetClass,
      exchange: filters.exchange,
    }, controller.signal)
      .then((data) => {
        setLifecycleSummary({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setLifecycleSummary))
    return () => controller.abort()
  }, [filters.assetClass, filters.exchange, refreshVersion, summaryRetryVersion])

  useEffect(() => {
    const controller = new AbortController()
    getAdminSymbolLifecycle({
      assetClass: filters.assetClass,
      category: filters.category,
      exchange: filters.exchange,
      page: filters.page,
      size: LIFECYCLE_PAGE_SIZE,
    }, controller.signal)
      .then((data) => {
        setLifecycle({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setLifecycle))
    return () => controller.abort()
  }, [
    filters.assetClass,
    filters.category,
    filters.exchange,
    filters.page,
    listRetryVersion,
    refreshVersion,
  ])

  return {
    forbiddenError: [lifecycleSummary.error, lifecycle.error]
      .find((error) => error?.status === 403) ?? null,
    isLoading: lifecycleSummary.loading || lifecycle.loading,
    lastUpdatedAt,
    lifecycle,
    lifecycleAssetClass: filters.assetClass,
    lifecycleCategory: filters.category,
    lifecycleExchange: filters.exchange,
    lifecyclePage: filters.page,
    lifecycleSummary,
    refresh: () => {
      setLifecycleSummary(loadingRemoteState())
      setLifecycle(loadingRemoteState())
      refresh()
    },
    retryLifecycle: () => {
      setLifecycle(loadingRemoteState())
      retryListRequest()
    },
    retryLifecycleSummary: () => {
      setLifecycleSummary(loadingRemoteState())
      retrySummaryRequest()
    },
    setLifecycleAssetClass: (assetClass: AdminSymbolAssetClass) => {
      setLifecycleSummary(loadingRemoteState())
      setLifecycle(loadingRemoteState())
      dispatchFilter({ type: 'assetClass', value: assetClass })
    },
    setLifecycleCategory: (category: AdminSymbolLifecycleQueryCategory) => {
      setLifecycle(loadingRemoteState())
      dispatchFilter({ type: 'category', value: category })
    },
    setLifecycleExchange: (exchange: AdminSymbolExchange) => {
      setLifecycleSummary(loadingRemoteState())
      setLifecycle(loadingRemoteState())
      dispatchFilter({ type: 'exchange', value: exchange })
    },
    setLifecyclePage: (page: number) => {
      setLifecycle(loadingRemoteState())
      dispatchFilter({ type: 'page', value: page })
    },
  }
}

export type AdminSymbolLifecycleController = ReturnType<typeof useAdminSymbolLifecycle>
