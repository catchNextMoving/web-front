import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import {
  AdminBatchApiError,
  createAdminBatchManualRequest,
  createAdminBatchMonthlyRequest,
  getAdminBatchManualRequest,
  getAdminBatchManualRequests,
  type AdminBatchManualSubmission,
  type AdminBatchManualRequestPage,
  type AdminBatchManualRequestSummary,
} from '../../../lib/api/adminBatch.ts'
import {
  emptyRemoteState,
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState.ts'
import { MANUAL_REQUEST_PAGE_SIZE } from './adminBatchPresentation.ts'

const increment = (value: number) => value + 1

export function useAdminBatchManualRequests(enabled: boolean) {
  const [page, setPageValue] = useState(1)
  const [selectedRequestId, setSelectedRequestId] = useState<number | null>(null)
  const [refreshVersion, refreshRequests] = useReducer(increment, 0)
  const [listRetryVersion, retryList] = useReducer(increment, 0)
  const [detailRetryVersion, retryDetail] = useReducer(increment, 0)
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [manualRequests, setManualRequests] =
    useState<AdminBatchRemoteState<AdminBatchManualRequestPage>>(emptyRemoteState)
  const [selectedManualRequest, setSelectedManualRequest] =
    useState<AdminBatchRemoteState<AdminBatchManualRequestSummary>>(emptyRemoteState)
  const [submitError, setSubmitError] = useState<AdminBatchApiError | null>(null)
  const [createdRequestId, setCreatedRequestId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const submittingRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!enabled) {
      return
    }
    const controller = new AbortController()
    getAdminBatchManualRequests({ page, size: MANUAL_REQUEST_PAGE_SIZE }, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setManualRequests({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setManualRequests))
    return () => controller.abort()
  }, [enabled, listRetryVersion, page, refreshVersion])

  useEffect(() => {
    if (!enabled || selectedRequestId === null) {
      return
    }
    const controller = new AbortController()
    getAdminBatchManualRequest(selectedRequestId, controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return
        setSelectedManualRequest({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSelectedManualRequest))
    return () => controller.abort()
  }, [detailRetryVersion, enabled, refreshVersion, selectedRequestId])

  const forbiddenError = useMemo(
    () => [manualRequests.error, selectedManualRequest.error, submitError]
      .find((error) => error?.status === 403) ?? null,
    [manualRequests.error, selectedManualRequest.error, submitError],
  )

  async function createManualRequest(input: AdminBatchManualSubmission) {
    if (submittingRef.current) {
      return null
    }
    submittingRef.current = true
    setSubmitting(true)
    setSubmitError(null)
    setCreatedRequestId(null)

    try {
      const created = await ('targetMonth' in input
        ? createAdminBatchMonthlyRequest(input)
        : createAdminBatchManualRequest(input))
      if (!mountedRef.current) {
        return created
      }
      setCreatedRequestId(created.requestId)
      setSelectedRequestId(created.requestId)
      setSelectedManualRequest({ data: created, error: null, loading: false })
      setPageValue(1)
      refreshRequests()
      return created
    } catch (error) {
      if (mountedRef.current) {
        setSubmitError(toApiError(error))
        // POST has no idempotency key: refresh history before the operator retries.
        setPageValue(1)
        refreshRequests()
      }
      return null
    } finally {
      submittingRef.current = false
      if (mountedRef.current) {
        setSubmitting(false)
      }
    }
  }

  return {
    createManualRequest,
    createdRequestId,
    refreshVersion,
    forbiddenError,
    isLoading: enabled && (manualRequests.loading || selectedManualRequest.loading || submitting),
    lastUpdatedAt,
    manualRequestPage: page,
    manualRequests,
    prepare: () => setManualRequests(loadingRemoteState()),
    refresh: () => {
      if (enabled) {
        setManualRequests(loadingRemoteState())
        if (selectedRequestId !== null) {
          setSelectedManualRequest(loadingRemoteState())
        }
        refreshRequests()
      }
    },
    retryManualRequest: () => retryDetail(),
    retryManualRequests: () => retryList(),
    selectedManualRequest,
    selectedManualRequestId: selectedRequestId,
    selectManualRequest: (requestId: number) => {
      setSelectedRequestId(requestId)
      setSelectedManualRequest(loadingRemoteState())
    },
    setManualRequestPage: (nextPage: number) => {
      setPageValue(nextPage)
      setSelectedRequestId(null)
      setSelectedManualRequest(emptyRemoteState())
    },
    submitError,
    submitting,
  }
}

function toApiError(error: unknown) {
  return error instanceof AdminBatchApiError
    ? error
    : new AdminBatchApiError(
      error instanceof Error ? error.message : 'Admin batch request failed',
      0,
    )
}

export type AdminBatchManualRequestsController = ReturnType<typeof useAdminBatchManualRequests>
