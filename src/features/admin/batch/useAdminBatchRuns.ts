import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  getAdminBatchRun,
  getAdminBatchRuns,
  type AdminBatchRunDetail,
  type AdminBatchRunPage,
} from '../../../lib/api/adminBatch'
import { RUN_PAGE_SIZE } from './adminBatchPresentation'
import { getYesterdayInSeoul } from './adminBatchState'
import {
  emptyRemoteState,
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminBatchRuns(enabled: boolean) {
  const selectedRunIdRef = useRef<number | null>(null)
  const [targetDay, setTargetDayValue] = useState(getYesterdayInSeoul)
  const [runPage, setRunPageValue] = useState(1)
  const [selectedRunId, setSelectedRunId] = useState<number | null>(null)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [refreshVersion, refreshRequest] = useReducer(increment, 0)
  const [runsRetryVersion, retryRunsRequest] = useReducer(increment, 0)
  const [runDetailRetryVersion, retryRunDetailRequest] = useReducer(increment, 0)
  const [runs, setRuns] = useState<AdminBatchRemoteState<AdminBatchRunPage>>(loadingRemoteState)
  const [runDetail, setRunDetail] =
    useState<AdminBatchRemoteState<AdminBatchRunDetail>>(emptyRemoteState)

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

  const forbiddenError = useMemo(
    () => [runs.error, runDetail.error].find((error) => error?.status === 403) ?? null,
    [runDetail.error, runs.error],
  )

  function clearSelection() {
    selectedRunIdRef.current = null
    setSelectedRunId(null)
    setRunDetail(emptyRemoteState())
  }

  return {
    forbiddenError: enabled ? forbiddenError : null,
    isLoading: enabled && (runs.loading || runDetail.loading),
    lastUpdatedAt,
    refresh: () => {
      if (!enabled) return
      setRuns(loadingRemoteState())
      setRunDetail(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      refreshRequest()
    },
    retryRunDetail: () => {
      setRunDetail(selectedRunId ? loadingRemoteState() : emptyRemoteState())
      retryRunDetailRequest()
    },
    retryRuns: () => {
      setRuns(loadingRemoteState())
      retryRunsRequest()
    },
    runDetail,
    runPage,
    runs,
    selectRun: (runId: number) => {
      if (selectedRunIdRef.current === runId) return
      setRunDetail(loadingRemoteState())
      selectedRunIdRef.current = runId
      setSelectedRunId(runId)
    },
    selectedRunId,
    setRunPage: (page: number) => {
      setRuns(loadingRemoteState())
      clearSelection()
      setRunPageValue(page)
    },
    setTargetDay: (value: string) => {
      if (targetDay === value) return
      setRuns(loadingRemoteState())
      clearSelection()
      setTargetDayValue(value)
      setRunPageValue(1)
    },
    targetDay,
  }
}
