import { useState } from 'react'
import {
  getAdminBatchViewRequestPolicy,
  type AdminBatchViewMode,
} from './adminBatchState'
import { latestUpdatedAt } from './adminBatchRemoteState'
import { useAdminBatchExecutions } from './useAdminBatchExecutions'
import { useAdminBatchManualRequests } from './useAdminBatchManualRequests'
import { useAdminBatchTargetDay } from './useAdminBatchTargetDay'
import { useAdminSymbolLifecycle } from './useAdminSymbolLifecycle'

export function useAdminBatchDashboard() {
  const [viewMode, setViewMode] = useState<AdminBatchViewMode>('executions')
  const requestPolicy = getAdminBatchViewRequestPolicy(viewMode)
  const execution = useAdminBatchExecutions(requestPolicy.executionHistory)
  const targetDay = useAdminBatchTargetDay(requestPolicy.targetDayDetails)
  const manual = useAdminBatchManualRequests(requestPolicy.manualRequests)
  const lifecycle = useAdminSymbolLifecycle()

  return {
    ...execution,
    ...targetDay,
    ...lifecycle,
    ...manual,
    forbiddenError: execution.forbiddenError
      ?? targetDay.forbiddenError
      ?? manual.forbiddenError
      ?? lifecycle.forbiddenError,
    isLoading: execution.isLoading || targetDay.isLoading || manual.isLoading || lifecycle.isLoading,
    lastUpdatedAt: latestUpdatedAt(
      execution.lastUpdatedAt,
      targetDay.lastUpdatedAt,
      manual.lastUpdatedAt,
      lifecycle.lastUpdatedAt,
    ),
    refresh: () => {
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
