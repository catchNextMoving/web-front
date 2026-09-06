import { useEffect, useMemo, useReducer, useState } from 'react'
import {
  AdminBatchApiError,
  getAdminHistoricalRecoveryTask,
  getAdminHistoricalRecoveryTasks,
  type AdminBatchManualMarketType,
  type AdminHistoricalRecoveryTaskPage,
  type AdminHistoricalRecoveryTaskStatus,
  type AdminHistoricalRecoveryTaskSummary,
} from '../../../lib/api/adminBatch'
import { HISTORICAL_RECOVERY_TASK_PAGE_SIZE } from './adminBatchPresentation'
import {
  emptyRemoteState,
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

type RecoveryFilters = {
  executionTargetMonth: string
  marketType: AdminBatchManualMarketType | ''
  page: number
  query: string
  status: AdminHistoricalRecoveryTaskStatus | ''
  targetMonth: string
}

export type AdminHistoricalRecoveryTasksController =
  ReturnType<typeof useAdminHistoricalRecoveryTasks>

type TaskSelection = {
  executionTargetMonth: string
  taskId: number | null
}

function initialFilters(executionTargetMonth: string): RecoveryFilters {
  return {
    executionTargetMonth,
    marketType: '',
    page: 1,
    query: '',
    status: '',
    targetMonth: executionTargetMonth,
  }
}

export function useAdminHistoricalRecoveryTasks(enabled: boolean, executionTargetMonth: string) {
  const [storedFilters, setStoredFilters] = useState(() => initialFilters(executionTargetMonth))
  const filters = storedFilters.executionTargetMonth === executionTargetMonth
    ? storedFilters
    : initialFilters(executionTargetMonth)
  const [selection, setSelection] = useState<TaskSelection>({
    executionTargetMonth,
    taskId: null,
  })
  const selectedTaskId = selection.executionTargetMonth === executionTargetMonth
    ? selection.taskId
    : null
  const [refreshVersion, refreshRequest] = useReducer(increment, 0)
  const [listRetryVersion, retryList] = useReducer(increment, 0)
  const [detailRetryVersion, retryDetail] = useReducer(increment, 0)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const requestKey = [
    executionTargetMonth,
    filters.targetMonth,
    filters.status,
    filters.marketType,
    filters.query,
    filters.page,
  ].join('|')
  const [taskRequest, setTaskRequest] = useState<{
    key: string
    state: AdminBatchRemoteState<AdminHistoricalRecoveryTaskPage>
  }>({ key: '', state: emptyRemoteState<AdminHistoricalRecoveryTaskPage>() })
  const [detailRequest, setDetailRequest] = useState<{
    taskId: number | null
    state: AdminBatchRemoteState<AdminHistoricalRecoveryTaskSummary>
  }>({ taskId: null, state: emptyRemoteState<AdminHistoricalRecoveryTaskSummary>() })
  const historicalRecoveryTasks = taskRequest.key === requestKey
    ? taskRequest.state
    : enabled && filters.targetMonth
      ? loadingRemoteState<AdminHistoricalRecoveryTaskPage>()
      : emptyRemoteState<AdminHistoricalRecoveryTaskPage>()
  const historicalRecoveryTaskDetail = detailRequest.taskId === selectedTaskId
    ? detailRequest.state
    : selectedTaskId === null
      ? emptyRemoteState<AdminHistoricalRecoveryTaskSummary>()
      : loadingRemoteState<AdminHistoricalRecoveryTaskSummary>()

  useEffect(() => {
    if (!enabled || !filters.targetMonth) return
    const controller = new AbortController()
    getAdminHistoricalRecoveryTasks({
      marketType: filters.marketType,
      page: filters.page,
      query: filters.query || undefined,
      size: HISTORICAL_RECOVERY_TASK_PAGE_SIZE,
      status: filters.status,
      targetMonth: filters.targetMonth,
    }, controller.signal)
      .then((data) => {
        setTaskRequest({ key: requestKey, state: { data, error: null, loading: false } })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError<AdminHistoricalRecoveryTaskPage>(
        error,
        controller.signal,
        (state) => setTaskRequest({ key: requestKey, state }),
      ))
    return () => controller.abort()
  }, [enabled, filters.marketType, filters.page, filters.query, filters.status, filters.targetMonth, listRetryVersion, refreshVersion, requestKey])

  useEffect(() => {
    if (!enabled || selectedTaskId === null) return
    const controller = new AbortController()
    getAdminHistoricalRecoveryTask(selectedTaskId, controller.signal)
      .then((data) => {
        setDetailRequest({
          state: { data, error: null, loading: false },
          taskId: selectedTaskId,
        })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError<AdminHistoricalRecoveryTaskSummary>(
        error,
        controller.signal,
        (state) => setDetailRequest({ state, taskId: selectedTaskId }),
      ))
    return () => controller.abort()
  }, [detailRetryVersion, enabled, refreshVersion, selectedTaskId])

  const forbiddenError = useMemo(
    () => enabled
      ? [historicalRecoveryTasks.error, historicalRecoveryTaskDetail.error]
        .find((error) => error instanceof AdminBatchApiError && error.status === 403) ?? null
      : null,
    [enabled, historicalRecoveryTaskDetail.error, historicalRecoveryTasks.error],
  )

  function clearTask() {
    setSelection({ executionTargetMonth, taskId: null })
    setDetailRequest({
      taskId: null,
      state: emptyRemoteState<AdminHistoricalRecoveryTaskSummary>(),
    })
  }

  function updateFilters(update: Partial<Omit<RecoveryFilters, 'executionTargetMonth'>>) {
    setStoredFilters({ ...filters, ...update, executionTargetMonth })
    clearTask()
  }

  return {
    forbiddenError,
    historicalRecoveryMarketType: filters.marketType,
    historicalRecoveryPage: filters.page,
    historicalRecoveryQuery: filters.query,
    historicalRecoveryStatus: filters.status,
    historicalRecoveryTargetMonth: filters.targetMonth,
    historicalRecoveryTaskDetail,
    historicalRecoveryTasks,
    isLoading: enabled && (
      historicalRecoveryTasks.loading || historicalRecoveryTaskDetail.loading
    ),
    lastUpdatedAt,
    refresh: () => {
      if (!enabled || !filters.targetMonth) return
      setTaskRequest({ key: requestKey, state: loadingRemoteState() })
      if (selectedTaskId !== null) {
        setDetailRequest({ taskId: selectedTaskId, state: loadingRemoteState() })
      }
      refreshRequest()
    },
    retryHistoricalRecoveryTaskDetail: () => {
      if (selectedTaskId === null) return
      setDetailRequest({ taskId: selectedTaskId, state: loadingRemoteState() })
      retryDetail()
    },
    retryHistoricalRecoveryTasks: () => {
      setTaskRequest({ key: requestKey, state: loadingRemoteState() })
      retryList()
    },
    selectedHistoricalRecoveryTaskId: selectedTaskId,
    selectHistoricalRecoveryTask: (taskId: number) => {
      if (selectedTaskId === taskId) {
        clearTask()
        return
      }
      setSelection({ executionTargetMonth, taskId })
      setDetailRequest({ taskId, state: loadingRemoteState() })
    },
    setHistoricalRecoveryMarketType: (marketType: AdminBatchManualMarketType | '') => {
      if (filters.marketType === marketType) return
      updateFilters({ marketType, page: 1 })
    },
    setHistoricalRecoveryPage: (page: number) => updateFilters({ page }),
    setHistoricalRecoveryQuery: (value: string) => {
      const query = value.trim().toUpperCase()
      if (filters.query === query) return
      updateFilters({ page: 1, query })
    },
    setHistoricalRecoveryStatus: (status: AdminHistoricalRecoveryTaskStatus | '') => {
      if (filters.status === status) return
      updateFilters({ page: 1, status })
    },
    setHistoricalRecoveryTargetMonth: (targetMonth: string) => {
      if (!targetMonth || filters.targetMonth === targetMonth) return
      updateFilters({ marketType: '', page: 1, query: '', status: '', targetMonth })
    },
  }
}
