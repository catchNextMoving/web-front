import { useEffect, useMemo, useReducer, useState } from 'react'
import {
  getAdminBatchSymbolRun,
  getAdminBatchSymbolRuns,
  type AdminBatchSymbolRunDetail,
  type AdminBatchSymbolRunPage,
  type AdminBatchSymbolRunStatusFilter,
} from '../../../lib/api/adminBatch'
import { SYMBOL_RUN_PAGE_SIZE } from './adminBatchPresentation'
import { getSymbolRunStatusQuery } from './adminBatchState'
import {
  emptyRemoteState,
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminBatchSymbolRuns(enabled: boolean, selectedRunId: number | null) {
  const [symbolStatus, setSymbolStatusValue] = useState<AdminBatchSymbolRunStatusFilter>('')
  const [marketType, setMarketTypeValue] = useState('')
  const [symbolQueryDraft, setSymbolQueryDraft] = useState('')
  const [symbolQuery, setSymbolQuery] = useState('')
  const [pagination, setPagination] = useState<{ page: number; runId: number | null }>({
    page: 1,
    runId: selectedRunId,
  })
  const [selection, setSelection] = useState<{ runId: number; symbolRunId: number } | null>(null)
  const [refreshVersion, refreshRequest] = useReducer(increment, 0)
  const [symbolRunsRetryVersion, retrySymbolRunsRequest] = useReducer(increment, 0)
  const [symbolDetailRetryVersion, retrySymbolDetailRequest] = useReducer(increment, 0)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [symbolRunsRunId, setSymbolRunsRunId] = useState<number | null>(null)
  const [symbolRunsState, setSymbolRuns] =
    useState<AdminBatchRemoteState<AdminBatchSymbolRunPage>>(emptyRemoteState)
  const [symbolRunDetail, setSymbolRunDetail] =
    useState<AdminBatchRemoteState<AdminBatchSymbolRunDetail>>(emptyRemoteState)
  const symbolPage = pagination.runId === selectedRunId ? pagination.page : 1
  const selectedSymbolRunId = selection?.runId === selectedRunId ? selection.symbolRunId : null
  const symbolRuns = symbolRunsRunId === selectedRunId
    ? symbolRunsState
    : selectedRunId
      ? loadingRemoteState<AdminBatchSymbolRunPage>()
      : emptyRemoteState<AdminBatchSymbolRunPage>()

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
      .then((data) => {
        setSymbolRunsRunId(selectedRunId)
        setSymbolRuns({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setSymbolRunsRunId(selectedRunId)
        setRemoteError(error, controller.signal, setSymbolRuns)
      })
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
      .then((data) => {
        setSymbolRunDetail({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSymbolRunDetail))
    return () => controller.abort()
  }, [enabled, refreshVersion, selectedSymbolRunId, symbolDetailRetryVersion])

  const forbiddenError = useMemo(
    () => [symbolRuns.error, symbolRunDetail.error].find((error) => error?.status === 403) ?? null,
    [symbolRunDetail.error, symbolRuns.error],
  )

  function resetSelectedSymbol() {
    setSelection(null)
    setSymbolRunDetail(emptyRemoteState())
  }

  function resetSymbolList() {
    setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
    setPagination({ page: 1, runId: selectedRunId })
    resetSelectedSymbol()
  }

  return {
    forbiddenError: enabled ? forbiddenError : null,
    isLoading: enabled && (symbolRuns.loading || symbolRunDetail.loading),
    lastUpdatedAt,
    marketType,
    refresh: () => {
      if (!enabled) return
      setSymbolRunsRunId(selectedRunId)
      setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      setSymbolRunDetail(selectedSymbolRunId ? loadingRemoteState() : emptyRemoteState())
      refreshRequest()
    },
    retrySymbolRunDetail: () => {
      setSymbolRunDetail(selectedSymbolRunId ? loadingRemoteState() : emptyRemoteState())
      retrySymbolDetailRequest()
    },
    retrySymbolRuns: () => {
      setSymbolRunsRunId(selectedRunId)
      setSymbolRuns(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      retrySymbolRunsRequest()
    },
    selectSymbolRun: (symbolRunId: number) => {
      if (!selectedRunId) return
      if (selectedSymbolRunId === symbolRunId) {
        resetSelectedSymbol()
        return
      }
      setSymbolRunDetail(loadingRemoteState())
      setSelection({ runId: selectedRunId, symbolRunId })
    },
    selectedSymbolRunId,
    resetForRun: (runId: number | null) => {
      setPagination({ page: 1, runId })
      setSymbolRunsRunId(runId)
      setSymbolRuns(runId ? loadingRemoteState() : emptyRemoteState())
      resetSelectedSymbol()
    },
    setMarketType: (value: string) => {
      setMarketTypeValue(value)
      resetSymbolList()
    },
    setSymbolPage: (page: number) => {
      setSymbolRuns(loadingRemoteState())
      resetSelectedSymbol()
      setPagination({ page, runId: selectedRunId })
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
  }
}
