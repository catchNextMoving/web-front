import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  AdminBatchApiError,
  getAdminBatchRun,
  getAdminBatchRuns,
  getAdminBatchSymbolRun,
  getAdminBatchSymbolRuns,
  getAdminSymbolLifecycle,
  getAdminSymbolLifecycleSummary,
  type AdminBatchRunDetail,
  type AdminBatchRunPage,
  type AdminBatchRunStatus,
  type AdminBatchSymbolRunDetail,
  type AdminBatchSymbolRunPage,
  type AdminSymbolAssetClass,
  type AdminSymbolExchange,
  type AdminSymbolLifecycleQueryCategory,
  type AdminSymbolLifecyclePage,
  type AdminSymbolLifecycleSummary,
} from '../../lib/api/adminBatch'
import {
  LIFECYCLE_PAGE_SIZE,
  RUN_PAGE_SIZE,
  SYMBOL_RUN_PAGE_SIZE,
} from './adminBatchPresentation'
import {
  adminBatchRequestVersionReducer,
  createInitialLifecycleFilters,
  getYesterdayInSeoul,
  initialAdminBatchRequestVersions,
  lifecycleFilterReducer,
} from './adminBatchState'

export type AdminBatchRemoteState<T> = {
  data: T | null
  error: AdminBatchApiError | null
  loading: boolean
}

const emptyRemoteState = <T,>(): AdminBatchRemoteState<T> => ({
  data: null,
  error: null,
  loading: false,
})

const loadingRemoteState = <T,>(): AdminBatchRemoteState<T> => ({
  data: null,
  error: null,
  loading: true,
})

export function useAdminBatchDashboard() {
  const selectedRunIdRef = useRef<number | null>(null)
  const [requestVersions, bumpRequestVersion] = useReducer(
    adminBatchRequestVersionReducer,
    initialAdminBatchRequestVersions,
  )
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [runStatus, setRunStatusValue] = useState<AdminBatchRunStatus | ''>('')
  const [targetDay, setTargetDayValue] = useState(getYesterdayInSeoul)
  const [runPage, setRunPage] = useState(1)
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null)
  const [symbolStatus, setSymbolStatusValue] = useState<AdminBatchRunStatus | ''>('')
  const [marketType, setMarketTypeValue] = useState('')
  const [symbolQueryDraft, setSymbolQueryDraft] = useState('')
  const [symbolQuery, setSymbolQuery] = useState('')
  const [symbolPage, setSymbolPage] = useState(1)
  const [selectedSymbolRunId, setSelectedSymbolRunId] = useState<number | null>(null)
  const [lifecycleFilters, dispatchLifecycleFilter] = useReducer(
    lifecycleFilterReducer,
    undefined,
    createInitialLifecycleFilters,
  )
  const {
    assetClass: lifecycleAssetClass,
    category: lifecycleCategory,
    exchange: lifecycleExchange,
    observedOn,
    page: lifecyclePage,
  } = lifecycleFilters

  const [runs, setRuns] = useState<AdminBatchRemoteState<AdminBatchRunPage>>(loadingRemoteState)
  const [runDetail, setRunDetail] =
    useState<AdminBatchRemoteState<AdminBatchRunDetail>>(emptyRemoteState)
  const [symbolRuns, setSymbolRuns] =
    useState<AdminBatchRemoteState<AdminBatchSymbolRunPage>>(emptyRemoteState)
  const [symbolRunDetail, setSymbolRunDetail] =
    useState<AdminBatchRemoteState<AdminBatchSymbolRunDetail>>(emptyRemoteState)
  const [lifecycleSummary, setLifecycleSummary] =
    useState<AdminBatchRemoteState<AdminSymbolLifecycleSummary>>(loadingRemoteState)
  const [lifecycle, setLifecycle] =
    useState<AdminBatchRemoteState<AdminSymbolLifecyclePage>>(loadingRemoteState)

  useEffect(() => {
    const controller = new AbortController()
    getAdminBatchRuns({
      page: runPage,
      size: RUN_PAGE_SIZE,
      status: runStatus,
      targetDay,
    }, controller.signal)
      .then((data) => {
        setRuns({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
        const currentRunId = selectedRunIdRef.current
        const nextRunId = currentRunId && data.items.some((run) => run.id === currentRunId)
          ? currentRunId
          : data.items[0]?.id ?? null

        if (nextRunId !== currentRunId) {
          selectedRunIdRef.current = nextRunId
          setRunDetail(nextRunId ? loadingRemoteState() : emptyRemoteState())
          setSymbolRuns(nextRunId ? loadingRemoteState() : emptyRemoteState())
          setSelectedRunId(nextRunId)
        }
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setRuns))

    return () => controller.abort()
  }, [requestVersions.all, requestVersions.runs, runPage, runStatus, targetDay])

  useEffect(() => {
    if (!selectedRunId) {
      return
    }

    const controller = new AbortController()

    getAdminBatchRun(selectedRunId, controller.signal)
      .then((data) => setRunDetail({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setRunDetail))

    return () => controller.abort()
  }, [requestVersions.all, requestVersions.runDetail, selectedRunId])

  useEffect(() => {
    if (!selectedRunId) {
      return
    }

    const controller = new AbortController()

    getAdminBatchSymbolRuns(
      selectedRunId,
      {
        marketType,
        page: symbolPage,
        query: symbolQuery,
        size: SYMBOL_RUN_PAGE_SIZE,
        status: symbolStatus,
      },
      controller.signal,
    )
      .then((data) => setSymbolRuns({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSymbolRuns))

    return () => controller.abort()
  }, [
    marketType,
    requestVersions.all,
    requestVersions.symbolRuns,
    selectedRunId,
    symbolPage,
    symbolQuery,
    symbolStatus,
  ])

  useEffect(() => {
    if (!selectedSymbolRunId) {
      return
    }

    const controller = new AbortController()

    getAdminBatchSymbolRun(selectedSymbolRunId, controller.signal)
      .then((data) => setSymbolRunDetail({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSymbolRunDetail))

    return () => controller.abort()
  }, [requestVersions.all, requestVersions.symbolRunDetail, selectedSymbolRunId])

  useEffect(() => {
    const controller = new AbortController()
    getAdminSymbolLifecycleSummary({
      assetClass: lifecycleAssetClass,
      exchange: lifecycleExchange,
      observedOn,
    }, controller.signal)
      .then((data) => setLifecycleSummary({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setLifecycleSummary))

    return () => controller.abort()
  }, [
    lifecycleAssetClass,
    lifecycleExchange,
    observedOn,
    requestVersions.all,
    requestVersions.lifecycleSummary,
  ])

  useEffect(() => {
    const controller = new AbortController()
    getAdminSymbolLifecycle(
      {
        assetClass: lifecycleAssetClass,
        category: lifecycleCategory,
        exchange: lifecycleExchange,
        observedOn,
        page: lifecyclePage,
        size: LIFECYCLE_PAGE_SIZE,
      },
      controller.signal,
    )
      .then((data) => setLifecycle({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setLifecycle))

    return () => controller.abort()
  }, [
    lifecycleAssetClass,
    lifecycleCategory,
    lifecycleExchange,
    lifecyclePage,
    observedOn,
    requestVersions.all,
    requestVersions.lifecycle,
  ])

  const isLoading = useMemo(
    () => [runs, runDetail, symbolRuns, symbolRunDetail, lifecycleSummary, lifecycle]
      .some((state) => state.loading),
    [lifecycle, lifecycleSummary, runDetail, runs, symbolRunDetail, symbolRuns],
  )
  const forbiddenError = useMemo(
    () => [runs, runDetail, symbolRuns, symbolRunDetail, lifecycleSummary, lifecycle]
      .map((state) => state.error)
      .find((error) => error?.status === 403) ?? null,
    [lifecycle, lifecycleSummary, runDetail, runs, symbolRunDetail, symbolRuns],
  )

  function setRunStatus(status: AdminBatchRunStatus | '') {
    setRuns(loadingRemoteState())
    setRunDetail(emptyRemoteState())
    setSymbolRuns(emptyRemoteState())
    setRunStatusValue(status)
    setRunPage(1)
    setSymbolPage(1)
    selectedRunIdRef.current = null
    setSelectedRunId(null)
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
  }

  function setTargetDay(value: string) {
    setRuns(loadingRemoteState())
    setRunDetail(emptyRemoteState())
    setSymbolRuns(emptyRemoteState())
    setTargetDayValue(value)
    setRunPage(1)
    setSymbolPage(1)
    selectedRunIdRef.current = null
    setSelectedRunId(null)
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
  }

  function selectRun(runId: number) {
    setRunDetail(loadingRemoteState())
    setSymbolRuns(loadingRemoteState())
    selectedRunIdRef.current = runId
    setSelectedRunId(runId)
    setSymbolPage(1)
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
  }

  function setSymbolStatus(status: AdminBatchRunStatus | '') {
    setSymbolRuns(loadingRemoteState())
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
    setSymbolStatusValue(status)
    setSymbolPage(1)
  }

  function setMarketType(value: string) {
    setSymbolRuns(loadingRemoteState())
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
    setMarketTypeValue(value)
    setSymbolPage(1)
  }

  function submitSymbolQuery() {
    setSymbolRuns(loadingRemoteState())
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
    setSymbolQuery(symbolQueryDraft.trim())
    setSymbolPage(1)
  }

  function setObservedOn(value: string) {
    setLifecycleSummary(loadingRemoteState())
    setLifecycle(loadingRemoteState())
    dispatchLifecycleFilter({ type: 'observedOn', value })
  }

  function setLifecycleAssetClass(assetClass: AdminSymbolAssetClass) {
    setLifecycleSummary(loadingRemoteState())
    setLifecycle(loadingRemoteState())
    dispatchLifecycleFilter({ type: 'assetClass', value: assetClass })
  }

  function setLifecycleExchange(exchange: AdminSymbolExchange) {
    setLifecycleSummary(loadingRemoteState())
    setLifecycle(loadingRemoteState())
    dispatchLifecycleFilter({ type: 'exchange', value: exchange })
  }

  function setLifecycleCategory(category: AdminSymbolLifecycleQueryCategory) {
    setLifecycle(loadingRemoteState())
    dispatchLifecycleFilter({ type: 'category', value: category })
  }

  function retryRuns() {
    setRuns(loadingRemoteState())
    bumpRequestVersion({ resource: 'runs', type: 'resource' })
  }

  function retryRunDetail() {
    setRunDetail(selectedRunId ? loadingRemoteState() : emptyRemoteState())
    bumpRequestVersion({ resource: 'runDetail', type: 'resource' })
  }

  function retrySymbolRuns() {
    setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
    bumpRequestVersion({ resource: 'symbolRuns', type: 'resource' })
  }

  function retrySymbolRunDetail() {
    setSymbolRunDetail(selectedSymbolRunId ? loadingRemoteState() : emptyRemoteState())
    bumpRequestVersion({ resource: 'symbolRunDetail', type: 'resource' })
  }

  function retryLifecycleSummary() {
    setLifecycleSummary(loadingRemoteState())
    bumpRequestVersion({ resource: 'lifecycleSummary', type: 'resource' })
  }

  function retryLifecycle() {
    setLifecycle(loadingRemoteState())
    bumpRequestVersion({ resource: 'lifecycle', type: 'resource' })
  }

  return {
    closeSymbolDetail: () => {
      setSelectedSymbolRunId(null)
      setSymbolRunDetail(emptyRemoteState())
    },
    forbiddenError,
    isLoading,
    lastUpdatedAt,
    lifecycle,
    lifecycleAssetClass,
    lifecycleCategory,
    lifecycleExchange,
    lifecyclePage,
    lifecycleSummary,
    marketType,
    observedOn,
    refresh: () => {
      setRuns(loadingRemoteState())
      setRunDetail(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      setSymbolRunDetail(selectedSymbolRunId ? loadingRemoteState() : emptyRemoteState())
      setLifecycleSummary(loadingRemoteState())
      setLifecycle(loadingRemoteState())
      bumpRequestVersion({ type: 'all' })
    },
    retryLifecycle,
    retryLifecycleSummary,
    retryRunDetail,
    retryRuns,
    retrySymbolRunDetail,
    retrySymbolRuns,
    runDetail,
    runPage,
    runs,
    runStatus,
    selectRun,
    selectSymbolRun: (symbolRunId: number) => {
      setSymbolRunDetail(loadingRemoteState())
      setSelectedSymbolRunId(symbolRunId)
    },
    selectedRunId,
    selectedSymbolRunId,
    setLifecycleAssetClass,
    setLifecycleCategory,
    setLifecycleExchange,
    setLifecyclePage: (page: number) => {
      setLifecycle(loadingRemoteState())
      dispatchLifecycleFilter({ type: 'page', value: page })
    },
    setMarketType,
    setObservedOn,
    setRunPage: (page: number) => {
      setRuns(loadingRemoteState())
      setRunDetail(emptyRemoteState())
      setSymbolRuns(emptyRemoteState())
      selectedRunIdRef.current = null
      setSelectedRunId(null)
      setSymbolPage(1)
      setSelectedSymbolRunId(null)
      setSymbolRunDetail(emptyRemoteState())
      setRunPage(page)
    },
    setRunStatus,
    setSymbolPage: (page: number) => {
      setSymbolRuns(loadingRemoteState())
      setSelectedSymbolRunId(null)
      setSymbolRunDetail(emptyRemoteState())
      setSymbolPage(page)
    },
    setSymbolQueryDraft,
    setSymbolStatus,
    submitSymbolQuery,
    symbolPage,
    symbolQueryDraft,
    symbolRunDetail,
    symbolRuns,
    symbolStatus,
    targetDay,
    setTargetDay,
  }
}

function setRemoteError<T>(
  error: unknown,
  signal: AbortSignal,
  setter: (state: AdminBatchRemoteState<T>) => void,
) {
  if (signal.aborted) {
    return
  }

  const apiError = error instanceof AdminBatchApiError
    ? error
    : new AdminBatchApiError(
      error instanceof Error ? error.message : 'Admin batch request failed',
      0,
    )
  setter({ data: null, error: apiError, loading: false })
}
