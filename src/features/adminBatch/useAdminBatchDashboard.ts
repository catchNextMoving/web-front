import { useState } from 'react'
import {
  getAdminBatchViewRequestPolicy,
  type AdminBatchViewMode,
} from './adminBatchState'
import { latestUpdatedAt } from './adminBatchRemoteState'
import { useAdminBatchExecutions } from './useAdminBatchExecutions'
import { useAdminBatchJobExecutions } from './useAdminBatchJobExecutions'
import { useAdminBatchManualRequests } from './useAdminBatchManualRequests'
import { useAdminBatchTargetDay } from './useAdminBatchTargetDay'
import { useAdminHistoricalRecoveryTasks } from './useAdminHistoricalRecoveryTasks'
import { useAdminSymbolLifecycle } from './useAdminSymbolLifecycle'

export function useAdminBatchDashboard() {
  const [viewMode, setViewMode] = useState<AdminBatchViewMode>('jobs')
  const requestPolicy = getAdminBatchViewRequestPolicy(viewMode)
  const jobs = useAdminBatchJobExecutions(requestPolicy.jobExecutions)
  const execution = useAdminBatchExecutions(
    requestPolicy.executionHistory,
    requestPolicy.dailyCurrentExecution,
  )
  const targetDay = useAdminBatchTargetDay(requestPolicy.targetDayDetails)
  const manual = useAdminBatchManualRequests(requestPolicy.manualRequests)
  const lifecycle = useAdminSymbolLifecycle()
  const historical = useAdminHistoricalRecoveryTasks(
    requestPolicy.jobExecutions && jobs.selectedJobExecution.data?.historicalRecovery != null,
    jobs.selectedJobExecution.data?.historicalRecovery?.targetMonth ?? '',
  )

  return {
    controllers: {
      daily: execution,
      historical,
      jobs,
      lifecycle,
      manual,
      targetDay,
    },
    forbiddenError: jobs.forbiddenError
      ?? historical.forbiddenError
      ?? execution.forbiddenError
      ?? targetDay.forbiddenError
      ?? manual.forbiddenError
      ?? lifecycle.forbiddenError,
    isLoading: jobs.isLoading
      || historical.isLoading
      || execution.isLoading
      || targetDay.isLoading
      || manual.isLoading
      || lifecycle.isLoading,
    lastUpdatedAt: latestUpdatedAt(
      jobs.lastUpdatedAt,
      historical.lastUpdatedAt,
      execution.lastUpdatedAt,
      targetDay.lastUpdatedAt,
      manual.lastUpdatedAt,
      lifecycle.lastUpdatedAt,
    ),
    refresh: () => {
      jobs.refresh()
      historical.refresh()
      execution.refresh()
      targetDay.refresh()
      manual.refresh()
      lifecycle.refresh()
    },
    openManualRequest: (requestId: number) => {
      if (viewMode !== 'manual') {
        manual.prepare()
      }
      manual.selectManualRequest(requestId)
      setViewMode('manual')
    },
    setViewMode: (nextViewMode: AdminBatchViewMode) => {
      if (nextViewMode === 'manual' && viewMode !== 'manual') {
        manual.prepare()
      }
      setViewMode(nextViewMode)
    },
    viewMode,
  }
}

export type AdminBatchDashboard = ReturnType<typeof useAdminBatchDashboard>
