import { useEffect, useMemo, useReducer, useState } from 'react'
import {
  getAdminCurrentJobExecutions,
  getAdminJobExecution,
  getAdminJobExecutions,
  type AdminCurrentJobExecutions,
  type AdminJobExecutionDetail,
  type AdminJobExecutionPage,
  type AdminJobExecutionStatus,
} from '../../../lib/api/adminBatch'
import { JOB_EXECUTION_PAGE_SIZE } from './adminBatchPresentation'
import { getTodayInSeoul } from './adminBatchState'
import {
  emptyRemoteState,
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminBatchJobExecutions(enabled: boolean) {
  const [executedOn, setExecutedOnValue] = useState(getTodayInSeoul)
  const [jobName, setJobNameValue] = useState('')
  const [status, setStatusValue] = useState<AdminJobExecutionStatus | ''>('')
  const [page, setPageValue] = useState(1)
  const [selectedExecutionId, setSelectedExecutionId] = useState<number | null>(null)
  const [selectedExecutionSource, setSelectedExecutionSource] = useState<'current' | 'history' | null>(null)
  const [refreshVersion, refreshRequest] = useReducer(increment, 0)
  const [listRetryVersion, retryList] = useReducer(increment, 0)
  const [currentRetryVersion, retryCurrent] = useReducer(increment, 0)
  const [detailRetryVersion, retryDetail] = useReducer(increment, 0)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [jobExecutions, setJobExecutions] =
    useState<AdminBatchRemoteState<AdminJobExecutionPage>>(loadingRemoteState)
  const [currentJobExecutions, setCurrentJobExecutions] =
    useState<AdminBatchRemoteState<AdminCurrentJobExecutions>>(loadingRemoteState)
  const [selectedJobExecution, setSelectedJobExecution] =
    useState<AdminBatchRemoteState<AdminJobExecutionDetail>>(emptyRemoteState)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getAdminJobExecutions({
      executedOn,
      jobName: jobName || undefined,
      page,
      size: JOB_EXECUTION_PAGE_SIZE,
      status,
    }, controller.signal)
      .then((data) => {
        setJobExecutions({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setJobExecutions))
    return () => controller.abort()
  }, [enabled, executedOn, jobName, listRetryVersion, page, refreshVersion, status])

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getAdminCurrentJobExecutions(controller.signal)
      .then((data) => {
        setCurrentJobExecutions({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setCurrentJobExecutions))
    return () => controller.abort()
  }, [currentRetryVersion, enabled, refreshVersion])

  useEffect(() => {
    if (!enabled || selectedExecutionId === null) return
    const controller = new AbortController()
    getAdminJobExecution(selectedExecutionId, controller.signal)
      .then((data) => {
        setSelectedJobExecution({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSelectedJobExecution))
    return () => controller.abort()
  }, [
    detailRetryVersion,
    enabled,
    refreshVersion,
    selectedExecutionId,
    selectedExecutionSource,
  ])

  const forbiddenError = useMemo(
    () => enabled
      ? [jobExecutions.error, currentJobExecutions.error, selectedJobExecution.error]
        .find((error) => error?.status === 403) ?? null
      : null,
    [currentJobExecutions.error, enabled, jobExecutions.error, selectedJobExecution.error],
  )

  function clearSelection() {
    setSelectedExecutionId(null)
    setSelectedExecutionSource(null)
    setSelectedJobExecution(emptyRemoteState())
  }

  function resetList(next: () => void) {
    setJobExecutions(loadingRemoteState())
    setPageValue(1)
    clearSelection()
    next()
  }

  return {
    currentJobExecutions,
    executedOn,
    forbiddenError,
    isLoading: enabled && (
      currentJobExecutions.loading || jobExecutions.loading || selectedJobExecution.loading
    ),
    jobExecutionPage: page,
    jobExecutionStatus: status,
    jobExecutions,
    jobName,
    lastUpdatedAt,
    refresh: () => {
      if (!enabled) return
      setCurrentJobExecutions(loadingRemoteState())
      setJobExecutions(loadingRemoteState())
      if (selectedExecutionId !== null) setSelectedJobExecution(loadingRemoteState())
      refreshRequest()
    },
    retryCurrentJobExecutions: () => {
      setCurrentJobExecutions(loadingRemoteState())
      retryCurrent()
    },
    retryJobExecutionDetail: () => {
      if (selectedExecutionId === null) return
      setSelectedJobExecution(loadingRemoteState())
      retryDetail()
    },
    retryJobExecutions: () => {
      setJobExecutions(loadingRemoteState())
      retryList()
    },
    selectedJobExecution,
    selectedJobExecutionId: selectedExecutionId,
    selectedJobExecutionSource: selectedExecutionSource,
    selectJobExecution: (executionId: number, source: 'current' | 'history') => {
      if (selectedExecutionId === executionId && selectedExecutionSource === source) {
        clearSelection()
        return
      }
      setSelectedExecutionId(executionId)
      setSelectedExecutionSource(source)
      setSelectedJobExecution(loadingRemoteState())
    },
    setJobExecutedOn: (value: string) => {
      if (executedOn === value) return
      resetList(() => setExecutedOnValue(value))
    },
    setJobExecutionPage: (nextPage: number) => {
      setJobExecutions(loadingRemoteState())
      clearSelection()
      setPageValue(nextPage)
    },
    setJobExecutionStatus: (value: AdminJobExecutionStatus | '') => {
      if (status === value) return
      resetList(() => setStatusValue(value))
    },
    setJobName: (value: string) => {
      const normalized = value.trim()
      if (jobName === normalized) return
      resetList(() => setJobNameValue(normalized))
    },
  }
}

export type AdminBatchJobExecutionsController = ReturnType<typeof useAdminBatchJobExecutions>
