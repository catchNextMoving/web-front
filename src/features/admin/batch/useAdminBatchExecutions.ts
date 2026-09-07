import { useEffect, useMemo, useReducer, useState } from 'react'
import {
  getAdminBatchCurrentExecution,
  getAdminBatchExecutions,
  type AdminBatchCurrentExecutionResponse,
  type AdminBatchExecutionPage,
} from '../../../lib/api/adminBatch'
import { EXECUTION_PAGE_SIZE } from './adminBatchPresentation'
import { getTodayInSeoul } from './adminBatchState'
import {
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminBatchExecutions(historyEnabled: boolean, currentEnabled = true) {
  const [executionDate, setExecutionDateValue] = useState(getTodayInSeoul)
  const [executionPage, setExecutionPageValue] = useState(1)
  const [refreshVersion, refresh] = useReducer(increment, 0)
  const [historyRetryVersion, retryHistory] = useReducer(increment, 0)
  const [currentRetryVersion, retryCurrent] = useReducer(increment, 0)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [executions, setExecutions] =
    useState<AdminBatchRemoteState<AdminBatchExecutionPage>>(loadingRemoteState)
  const [currentExecution, setCurrentExecution] =
    useState<AdminBatchRemoteState<AdminBatchCurrentExecutionResponse>>(loadingRemoteState)

  useEffect(() => {
    if (!historyEnabled) {
      return
    }

    const controller = new AbortController()
    getAdminBatchExecutions({
      executedOn: executionDate,
      page: executionPage,
      size: EXECUTION_PAGE_SIZE,
    }, controller.signal)
      .then((data) => {
        setExecutions({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setExecutions))

    return () => controller.abort()
  }, [executionDate, executionPage, historyEnabled, historyRetryVersion, refreshVersion])

  useEffect(() => {
    if (!currentEnabled) {
      return
    }
    const controller = new AbortController()
    getAdminBatchCurrentExecution(controller.signal)
      .then((data) => {
        setCurrentExecution({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setCurrentExecution))

    return () => controller.abort()
  }, [currentEnabled, currentRetryVersion, refreshVersion])

  const isLoading = (currentEnabled && currentExecution.loading) || (historyEnabled && executions.loading)
  const forbiddenError = useMemo(
    () => [currentEnabled ? currentExecution.error : null, historyEnabled ? executions.error : null]
      .find((error) => error?.status === 403) ?? null,
    [currentEnabled, currentExecution.error, executions.error, historyEnabled],
  )

  function setExecutionDate(value: string) {
    if (executionDate === value) {
      return
    }
    setExecutions(loadingRemoteState())
    setExecutionDateValue(value)
    setExecutionPageValue(1)
  }

  return {
    currentExecution,
    executionDate,
    executionPage,
    executions,
    forbiddenError,
    isLoading,
    lastUpdatedAt,
    refresh: () => {
      if (currentEnabled) {
        setCurrentExecution(loadingRemoteState())
      }
      if (historyEnabled) {
        setExecutions(loadingRemoteState())
      }
      refresh()
    },
    retryCurrentExecution: () => {
      setCurrentExecution(loadingRemoteState())
      retryCurrent()
    },
    retryExecutions: () => {
      setExecutions(loadingRemoteState())
      retryHistory()
    },
    setExecutionDate,
    setExecutionPage: (page: number) => {
      setExecutions(loadingRemoteState())
      setExecutionPageValue(page)
    },
  }
}

export type AdminBatchExecutionsController = ReturnType<typeof useAdminBatchExecutions>
