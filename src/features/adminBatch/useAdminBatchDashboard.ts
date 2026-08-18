import { useState } from 'react'
import {
  getAdminBatchViewRequestPolicy,
  type AdminBatchViewMode,
} from './adminBatchState'
import { latestUpdatedAt } from './adminBatchRemoteState'
import { useAdminBatchExecutions } from './useAdminBatchExecutions'
import { useAdminBatchTargetDay } from './useAdminBatchTargetDay'
import { useAdminSymbolLifecycle } from './useAdminSymbolLifecycle'

export function useAdminBatchDashboard() {
  const [viewMode, setViewMode] = useState<AdminBatchViewMode>('executions')
  const requestPolicy = getAdminBatchViewRequestPolicy(viewMode)
  const execution = useAdminBatchExecutions(requestPolicy.executionHistory)
  const targetDay = useAdminBatchTargetDay(requestPolicy.targetDayDetails)
  const lifecycle = useAdminSymbolLifecycle()

  return {
    ...execution,
    ...targetDay,
    ...lifecycle,
    forbiddenError: execution.forbiddenError
      ?? targetDay.forbiddenError
      ?? lifecycle.forbiddenError,
    isLoading: execution.isLoading || targetDay.isLoading || lifecycle.isLoading,
    lastUpdatedAt: latestUpdatedAt(
      execution.lastUpdatedAt,
      targetDay.lastUpdatedAt,
      lifecycle.lastUpdatedAt,
    ),
    refresh: () => {
      execution.refresh()
      targetDay.refresh()
      lifecycle.refresh()
    },
    setViewMode,
    viewMode,
  }
}

export type AdminBatchDashboard = ReturnType<typeof useAdminBatchDashboard>
