import type { AdminBatchApiError } from '../../../lib/api/adminBatch'
import { AdminBatchApiError as AdminBatchRequestError } from '../../../lib/api/adminBatch'

export type AdminBatchRemoteState<T> = {
  data: T | null
  error: AdminBatchApiError | null
  loading: boolean
}

export const emptyRemoteState = <T,>(): AdminBatchRemoteState<T> => ({
  data: null,
  error: null,
  loading: false,
})

export const loadingRemoteState = <T,>(): AdminBatchRemoteState<T> => ({
  data: null,
  error: null,
  loading: true,
})

export function setRemoteError<T>(
  error: unknown,
  signal: AbortSignal,
  setter: (state: AdminBatchRemoteState<T>) => void,
) {
  if (signal.aborted) {
    return
  }

  const apiError = error instanceof AdminBatchRequestError
    ? error
    : new AdminBatchRequestError(
      error instanceof Error ? error.message : 'Admin batch request failed',
      0,
    )
  setter({ data: null, error: apiError, loading: false })
}

export function latestUpdatedAt(...values: Array<Date | null>) {
  return values.reduce<Date | null>((latest, value) => {
    if (!value || (latest && latest >= value)) {
      return latest
    }
    return value
  }, null)
}
