import { latestUpdatedAt } from './adminBatchRemoteState'
import { useAdminBatchRuns } from './useAdminBatchRuns'
import { useAdminBatchSymbolRuns } from './useAdminBatchSymbolRuns'
import { useAdminLifecycleEvents } from './useAdminLifecycleEvents'

export function useAdminBatchTargetDay(enabled: boolean) {
  const runs = useAdminBatchRuns(enabled)
  const symbols = useAdminBatchSymbolRuns(enabled, runs.selectedRunId)
  const events = useAdminLifecycleEvents(enabled, runs.targetDay)

  return {
    controllers: {
      events,
      runs,
      symbols,
    },
    forbiddenError: runs.forbiddenError ?? symbols.forbiddenError ?? events.forbiddenError,
    isLoading: runs.isLoading || symbols.isLoading || events.isLoading,
    lastUpdatedAt: latestUpdatedAt(
      runs.lastUpdatedAt,
      symbols.lastUpdatedAt,
      events.lastUpdatedAt,
    ),
    refresh: () => {
      runs.refresh()
      symbols.refresh()
      events.refresh()
    },
    selectRun: (runId: number) => {
      if (runId === runs.selectedRunId) return
      symbols.resetForRun(runId)
      runs.selectRun(runId)
    },
    setRunPage: (page: number) => {
      symbols.resetForRun(null)
      runs.setRunPage(page)
    },
    setTargetDay: (value: string) => {
      if (value === runs.targetDay) return
      events.resetForTargetDay()
      symbols.resetForRun(null)
      runs.setTargetDay(value)
    },
  }
}

export type AdminBatchTargetDayController = ReturnType<typeof useAdminBatchTargetDay>
