import { useEffect, useReducer, useState } from 'react'
import { getAdminJobExecution, getAdminJobExecutions, type AdminJobExecutionDetail } from '../../../lib/api/adminBatch'
import { emptyRemoteState, loadingRemoteState, setRemoteError, type AdminBatchRemoteState } from './adminBatchRemoteState'

export function useAdminMonthlyRequestExecution(requestId: number, enabled: boolean) {
  const [version, refresh] = useReducer((value: number) => value + 1, 0)
  const [state, setState] = useState<AdminBatchRemoteState<AdminJobExecutionDetail>>(loadingRemoteState)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    async function load() {
      // The API has no manualRequestId filter. Search server pages rather than
      // assuming a recent page contains the execution for an older request.
      for (let page = 1; !controller.signal.aborted; page += 1) {
        const result = await getAdminJobExecutions({ jobName: 'runHistoricalMonthRecoveryJob', page, size: 100 }, controller.signal)
        if (controller.signal.aborted) return
        const match = result.items.find((item) => item.parameters.manualRequestId === String(requestId))
        if (match) {
          const detail = await getAdminJobExecution(match.executionId, controller.signal)
          if (!controller.signal.aborted) setState({ data: detail, error: null, loading: false })
          return
        }
        if (page >= result.pagination.totalPages || result.items.length === 0) break
      }
      if (!controller.signal.aborted) setState(emptyRemoteState())
    }
    void load().catch((error: unknown) => setRemoteError(error, controller.signal, setState))
    return () => controller.abort()
  }, [enabled, requestId, version])

  return { state, refresh: () => { setState(loadingRemoteState()); refresh() } }
}
