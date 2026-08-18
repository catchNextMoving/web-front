import { useEffect, useReducer, useRef, useState } from 'react'
import {
  getAdminBatchRun,
  getAdminBatchRuns,
  getAdminBatchSymbolRun,
  getAdminBatchSymbolRuns,
  getAdminSymbolLifecycleEvents,
  getAdminSymbolLifecycleEventSummary,
  type AdminBatchRunDetail,
  type AdminBatchRunPage,
  type AdminBatchSymbolRunDetail,
  type AdminBatchSymbolRunPage,
  type AdminBatchSymbolRunStatusFilter,
  type AdminSymbolLifecycleEventPage,
  type AdminSymbolLifecycleEventSummary,
} from '../../lib/api/adminBatch'
import {
  RUN_PAGE_SIZE,
  SYMBOL_RUN_PAGE_SIZE,
} from './adminBatchPresentation'
import {
  getSymbolRunStatusQuery,
  getYesterdayInSeoul,
  initialLifecycleEventFilters,
  lifecycleEventFilterReducer,
} from './adminBatchState'
import {
  emptyRemoteState,
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminBatchTargetDay(enabled: boolean) {
  const selectedRunIdRef = useRef<number | null>(null)
  const [targetDay, setTargetDayValue] = useState(getYesterdayInSeoul)
  const [runPage, setRunPageValue] = useState(1)
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null)
  const [symbolStatus, setSymbolStatusValue] = useState<AdminBatchSymbolRunStatusFilter>('')
  const [marketType, setMarketTypeValue] = useState('')
  const [symbolQueryDraft, setSymbolQueryDraft] = useState('')
  const [symbolQuery, setSymbolQuery] = useState('')
  const [symbolPage, setSymbolPageValue] = useState(1)
  const [selectedSymbolRunId, setSelectedSymbolRunId] = useState<number | null>(null)
  const [lifecycleEventFilters, dispatchLifecycleEventFilter] = useReducer(
    lifecycleEventFilterReducer,
    initialLifecycleEventFilters,
  )
  const { eventType: lifecycleEventType, page: lifecycleEventPage } = lifecycleEventFilters
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)

  const [refreshVersion, refresh] = useReducer(increment, 0)
  const [runsRetryVersion, retryRunsRequest] = useReducer(increment, 0)
  const [runDetailRetryVersion, retryRunDetailRequest] = useReducer(increment, 0)
  const [symbolRunsRetryVersion, retrySymbolRunsRequest] = useReducer(increment, 0)
  const [symbolDetailRetryVersion, retrySymbolDetailRequest] = useReducer(increment, 0)
  const [eventSummaryRetryVersion, retryEventSummaryRequest] = useReducer(increment, 0)
  const [eventsRetryVersion, retryEventsRequest] = useReducer(increment, 0)

  const [runs, setRuns] = useState<AdminBatchRemoteState<AdminBatchRunPage>>(loadingRemoteState)
  const [runDetail, setRunDetail] =
    useState<AdminBatchRemoteState<AdminBatchRunDetail>>(emptyRemoteState)
  const [symbolRuns, setSymbolRuns] =
    useState<AdminBatchRemoteState<AdminBatchSymbolRunPage>>(emptyRemoteState)
  const [symbolRunDetail, setSymbolRunDetail] =
    useState<AdminBatchRemoteState<AdminBatchSymbolRunDetail>>(emptyRemoteState)
  const [lifecycleEventSummary, setLifecycleEventSummary] =
    useState<AdminBatchRemoteState<AdminSymbolLifecycleEventSummary>>(loadingRemoteState)
  const [lifecycleEvents, setLifecycleEvents] =
    useState<AdminBatchRemoteState<AdminSymbolLifecycleEventPage>>(loadingRemoteState)

  useEffect(() => {
    if (!enabled) {
      return
    }

    const controller = new AbortController()
    getAdminBatchRuns({ page: runPage, size: RUN_PAGE_SIZE, targetDay }, controller.signal)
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
  }, [enabled, refreshVersion, runPage, runsRetryVersion, targetDay])

  useEffect(() => {
    if (!enabled || !selectedRunId) {
      return
    }
    const controller = new AbortController()
    getAdminBatchRun(selectedRunId, controller.signal)
      .then((data) => setRunDetail({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setRunDetail))
    return () => controller.abort()
  }, [enabled, refreshVersion, runDetailRetryVersion, selectedRunId])

  useEffect(() => {
    if (!enabled || !selectedRunId) {
      return
    }
    const controller = new AbortController()
    getAdminBatchSymbolRuns(selectedRunId, {
      marketType,
      page: symbolPage,
      query: symbolQuery,
      size: SYMBOL_RUN_PAGE_SIZE,
      ...getSymbolRunStatusQuery(symbolStatus),
    }, controller.signal)
      .then((data) => setSymbolRuns({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSymbolRuns))
    return () => controller.abort()
  }, [
    enabled,
    marketType,
    refreshVersion,
    selectedRunId,
    symbolPage,
    symbolQuery,
    symbolRunsRetryVersion,
    symbolStatus,
  ])

  useEffect(() => {
    if (!enabled || !selectedSymbolRunId) {
      return
    }
    const controller = new AbortController()
    getAdminBatchSymbolRun(selectedSymbolRunId, controller.signal)
      .then((data) => setSymbolRunDetail({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSymbolRunDetail))
    return () => controller.abort()
  }, [enabled, refreshVersion, selectedSymbolRunId, symbolDetailRetryVersion])

  useEffect(() => {
    if (!enabled) {
      return
    }
    const controller = new AbortController()
    getAdminSymbolLifecycleEventSummary({ targetDay }, controller.signal)
      .then((data) => setLifecycleEventSummary({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(
        error,
        controller.signal,
        setLifecycleEventSummary,
      ))
    return () => controller.abort()
  }, [enabled, eventSummaryRetryVersion, refreshVersion, targetDay])

  useEffect(() => {
    if (!enabled) {
      return
    }
    const controller = new AbortController()
    getAdminSymbolLifecycleEvents({
      eventType: lifecycleEventType,
      page: lifecycleEventPage,
      size: RUN_PAGE_SIZE,
      targetDay,
    }, controller.signal)
      .then((data) => setLifecycleEvents({ data, error: null, loading: false }))
      .catch((error: unknown) => setRemoteError(error, controller.signal, setLifecycleEvents))
    return () => controller.abort()
  }, [enabled, eventsRetryVersion, lifecycleEventPage, lifecycleEventType, refreshVersion, targetDay])

  const remoteStates = [
    runs,
    runDetail,
    symbolRuns,
    symbolRunDetail,
    lifecycleEventSummary,
    lifecycleEvents,
  ]
  const isLoading = enabled && remoteStates.some((state) => state.loading)
  const forbiddenError = enabled
    ? remoteStates.map((state) => state.error).find((error) => error?.status === 403) ?? null
    : null

  function resetSelectedSymbol() {
    setSelectedSymbolRunId(null)
    setSymbolRunDetail(emptyRemoteState())
  }

  function setTargetDay(value: string) {
    if (targetDay === value) {
      return
    }
    setRuns(loadingRemoteState())
    setRunDetail(emptyRemoteState())
    setSymbolRuns(emptyRemoteState())
    setLifecycleEventSummary(loadingRemoteState())
    setLifecycleEvents(loadingRemoteState())
    setTargetDayValue(value)
    setRunPageValue(1)
    dispatchLifecycleEventFilter({ type: 'resetPage' })
    setSymbolPageValue(1)
    selectedRunIdRef.current = null
    setSelectedRunId(null)
    resetSelectedSymbol()
  }

  function selectRun(runId: number) {
    if (selectedRunIdRef.current === runId) {
      return
    }
    setRunDetail(loadingRemoteState())
    setSymbolRuns(loadingRemoteState())
    selectedRunIdRef.current = runId
    setSelectedRunId(runId)
    setSymbolPageValue(1)
    resetSelectedSymbol()
  }

  function resetSymbolList() {
    setSymbolRuns(loadingRemoteState())
    setSymbolPageValue(1)
    resetSelectedSymbol()
  }

  return {
    forbiddenError,
    isLoading,
    lastUpdatedAt,
    lifecycleEventPage,
    lifecycleEvents,
    lifecycleEventSummary,
    lifecycleEventType,
    marketType,
    refresh: () => {
      if (!enabled) {
        return
      }
      setRuns(loadingRemoteState())
      setRunDetail(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      setSymbolRunDetail(selectedSymbolRunId ? loadingRemoteState() : emptyRemoteState())
      setLifecycleEventSummary(loadingRemoteState())
      setLifecycleEvents(loadingRemoteState())
      refresh()
    },
    retryLifecycleEvents: () => {
      setLifecycleEvents(loadingRemoteState())
      retryEventsRequest()
    },
    retryLifecycleEventSummary: () => {
      setLifecycleEventSummary(loadingRemoteState())
      retryEventSummaryRequest()
    },
    retryRunDetail: () => {
      setRunDetail(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      retryRunDetailRequest()
    },
    retryRuns: () => {
      setRuns(loadingRemoteState())
      retryRunsRequest()
    },
    retrySymbolRunDetail: () => {
      setSymbolRunDetail(selectedSymbolRunId ? loadingRemoteState() : emptyRemoteState())
      retrySymbolDetailRequest()
    },
    retrySymbolRuns: () => {
      setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      retrySymbolRunsRequest()
    },
    runDetail,
    runPage,
    runs,
    selectRun,
    selectSymbolRun: (symbolRunId: number) => {
      if (selectedSymbolRunId === symbolRunId) {
        resetSelectedSymbol()
        return
      }
      setSymbolRunDetail(loadingRemoteState())
      setSelectedSymbolRunId(symbolRunId)
    },
    selectedRunId,
    selectedSymbolRunId,
    setLifecycleEventPage: (page: number) => {
      setLifecycleEvents(loadingRemoteState())
      dispatchLifecycleEventFilter({ type: 'page', value: page })
    },
    setLifecycleEventType: (eventType: typeof lifecycleEventType) => {
      setLifecycleEvents(loadingRemoteState())
      dispatchLifecycleEventFilter({ type: 'eventType', value: eventType })
    },
    setMarketType: (value: string) => {
      setMarketTypeValue(value)
      resetSymbolList()
    },
    setRunPage: (page: number) => {
      setRuns(loadingRemoteState())
      setRunDetail(emptyRemoteState())
      setSymbolRuns(emptyRemoteState())
      selectedRunIdRef.current = null
      setSelectedRunId(null)
      setSymbolPageValue(1)
      resetSelectedSymbol()
      setRunPageValue(page)
    },
    setSymbolPage: (page: number) => {
      setSymbolRuns(loadingRemoteState())
      resetSelectedSymbol()
      setSymbolPageValue(page)
    },
    setSymbolQueryDraft,
    setSymbolStatus: (status: AdminBatchSymbolRunStatusFilter) => {
      setSymbolStatusValue(status)
      resetSymbolList()
    },
    submitSymbolQuery: () => {
      setSymbolQuery(symbolQueryDraft.trim())
      resetSymbolList()
    },
    symbolPage,
    symbolQueryDraft,
    symbolRunDetail,
    symbolRuns,
    symbolStatus,
    targetDay,
    setTargetDay,
  }
}
