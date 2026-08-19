import { latestUpdatedAt } from './adminBatchRemoteState'
import { useAdminBatchRuns } from './useAdminBatchRuns'
import { useAdminBatchSymbolRuns } from './useAdminBatchSymbolRuns'
import { useAdminLifecycleEvents } from './useAdminLifecycleEvents'

export function useAdminBatchTargetDay(enabled: boolean) {
  const runs = useAdminBatchRuns(enabled)
  const symbolRuns = useAdminBatchSymbolRuns(enabled, runs.selectedRunId)
  const { resetForRun, ...symbols } = symbolRuns
  const lifecycleEvents = useAdminLifecycleEvents(enabled, runs.targetDay)
  const { resetForTargetDay, ...events } = lifecycleEvents

  return {
    ...runs,
    ...symbols,
    ...events,
    forbiddenError: runs.forbiddenError ?? symbols.forbiddenError ?? events.forbiddenError,
    isLoading: runs.isLoading || symbols.isLoading || events.isLoading,
    lastUpdatedAt: latestUpdatedAt(runs.lastUpdatedAt, events.lastUpdatedAt),
    refresh: () => {
      runs.refresh()
      symbols.refresh()
      events.refresh()
    },
    selectRun: (runId: number) => {
      if (runId === runs.selectedRunId) return
      resetForRun(runId)
      runs.selectRun(runId)
    },
    setRunPage: (page: number) => {
      resetForRun(null)
      runs.setRunPage(page)
    },
    setTargetDay: (value: string) => {
      if (value === runs.targetDay) return
      resetForTargetDay()
      resetForRun(null)
      runs.setTargetDay(value)
    },
  }
}
