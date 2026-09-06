import { useEffect, useReducer, useState } from 'react'
import {
  getAdminSymbolLifecycleEvents,
  getAdminSymbolLifecycleEventSummary,
  type AdminSymbolLifecycleEventPage,
  type AdminSymbolLifecycleEventSummary,
} from '../../../lib/api/adminBatch'
import { RUN_PAGE_SIZE } from './adminBatchPresentation'
import {
  initialLifecycleEventFilters,
  lifecycleEventFilterReducer,
} from './adminBatchState'
import {
  loadingRemoteState,
  setRemoteError,
  type AdminBatchRemoteState,
} from './adminBatchRemoteState'

const increment = (value: number) => value + 1

export function useAdminLifecycleEvents(enabled: boolean, targetDay: string) {
  const [filters, dispatchFilter] = useReducer(
    lifecycleEventFilterReducer,
    initialLifecycleEventFilters,
  )
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null)
  const [refreshVersion, refreshRequest] = useReducer(increment, 0)
  const [summaryRetryVersion, retrySummaryRequest] = useReducer(increment, 0)
  const [eventsRetryVersion, retryEventsRequest] = useReducer(increment, 0)
  const [summary, setSummary] =
    useState<AdminBatchRemoteState<AdminSymbolLifecycleEventSummary>>(loadingRemoteState)
  const [events, setEvents] =
    useState<AdminBatchRemoteState<AdminSymbolLifecycleEventPage>>(loadingRemoteState)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getAdminSymbolLifecycleEventSummary({ targetDay }, controller.signal)
      .then((data) => {
        setSummary({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setSummary))
    return () => controller.abort()
  }, [enabled, refreshVersion, summaryRetryVersion, targetDay])

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    getAdminSymbolLifecycleEvents({
      eventType: filters.eventType,
      page: filters.page,
      size: RUN_PAGE_SIZE,
      targetDay,
    }, controller.signal)
      .then((data) => {
        setEvents({ data, error: null, loading: false })
        setLastUpdatedAt(new Date())
      })
      .catch((error: unknown) => setRemoteError(error, controller.signal, setEvents))
    return () => controller.abort()
  }, [enabled, eventsRetryVersion, filters.eventType, filters.page, refreshVersion, targetDay])

  const forbiddenError = enabled
    ? [summary.error, events.error].find((error) => error?.status === 403) ?? null
    : null

  return {
    forbiddenError,
    isLoading: enabled && (summary.loading || events.loading),
    lastUpdatedAt,
    lifecycleEventPage: filters.page,
    lifecycleEvents: events,
    lifecycleEventSummary: summary,
    lifecycleEventType: filters.eventType,
    refresh: () => {
      if (!enabled) return
      setSummary(loadingRemoteState())
      setEvents(loadingRemoteState())
      refreshRequest()
    },
    resetForTargetDay: () => {
      setSummary(loadingRemoteState())
      setEvents(loadingRemoteState())
      dispatchFilter({ type: 'resetPage' })
    },
    retryLifecycleEvents: () => {
      setEvents(loadingRemoteState())
      retryEventsRequest()
    },
    retryLifecycleEventSummary: () => {
      setSummary(loadingRemoteState())
      retrySummaryRequest()
    },
    setLifecycleEventPage: (page: number) => {
      setEvents(loadingRemoteState())
      dispatchFilter({ type: 'page', value: page })
    },
    setLifecycleEventType: (eventType: typeof filters.eventType) => {
      setEvents(loadingRemoteState())
      dispatchFilter({ type: 'eventType', value: eventType })
    },
  }
}
