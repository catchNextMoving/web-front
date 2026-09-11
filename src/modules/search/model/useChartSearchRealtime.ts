import type { ChartSearchStreamFallbackReason, ChartSearchUpdate } from './chartSearchRealtimeTypes'
import { fetchChartSearchRequest } from '../api/chartSearch'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { connectChartSearchSse, type ChartSearchState } from '../api/chartSearchStream'
type ChartSearchStreamStatus = 'connecting' | 'degraded' | 'healthy' | 'unavailable'

type ChartSearchRealtimeOptions = {
  applyStates: (states: ChartSearchState[], update: ChartSearchUpdate) => void
  inProgressRequestIds: number[]
  isAuthenticated: boolean
  messageListThreadId: number | null
  onBeforeConnect: () => void
  enabled: boolean
  selectedThreadId: number | null
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? ''
const chartSearchStreamRecoveryTimeoutMs = 10_000

export function useChartSearchRealtime({
  applyStates,
  inProgressRequestIds,
  isAuthenticated,
  messageListThreadId,
  onBeforeConnect,
  enabled,
  selectedThreadId,
}: ChartSearchRealtimeOptions) {
  const [streamStatus, setStreamStatus] = useState<ChartSearchStreamStatus>('connecting')
  const [streamFallbackReason, setStreamFallbackReason] = useState<ChartSearchStreamFallbackReason | null>(null)
  const [lifecycleVersion, setLifecycleVersion] = useState(0)
  const disconnectRef = useRef<(() => void) | null>(null)
  const pollingStopRef = useRef<(() => void) | null>(null)
  const inProgressRequestIdKey = useMemo(
    () => inProgressRequestIds.join(','),
    [inProgressRequestIds],
  )
  const isPollingFallbackEnabled = streamStatus === 'degraded' || streamStatus === 'unavailable'

  const suspendRealtimeForLogout = useCallback(() => {
    disconnectRef.current?.()
    pollingStopRef.current?.()
  }, [])

  const resumeRealtimeAfterLogoutFailure = useCallback(() => {
    setLifecycleVersion((version) => version + 1)
  }, [])

  const resetRealtime = useCallback(() => {
    setStreamStatus('connecting')
    setStreamFallbackReason(null)
  }, [])

  useEffect(() => {
    if (
      !enabled
      || !isAuthenticated
      || !selectedThreadId
      || messageListThreadId !== selectedThreadId
    ) {
      return
    }

    if (typeof fetch === 'undefined' || typeof TextDecoder === 'undefined') {
      const timeoutId = window.setTimeout(() => {
        setStreamStatus('unavailable')
        setStreamFallbackReason('transport-error')
      }, 0)
      return () => window.clearTimeout(timeoutId)
    }

    onBeforeConnect()
    const connectingTimeoutId = window.setTimeout(() => setStreamStatus('connecting'), 0)
    const recoveryTimeoutId = window.setTimeout(
      () => {
        setStreamStatus('degraded')
        setStreamFallbackReason('transport-error')
      },
      chartSearchStreamRecoveryTimeoutMs,
    )
    const disconnectSource = connectChartSearchSse(
      apiBaseUrl,
      selectedThreadId,
      applyStates,
      {
        onError: (failure) => {
          window.clearTimeout(connectingTimeoutId)
          window.clearTimeout(recoveryTimeoutId)
          setStreamStatus('degraded')
          setStreamFallbackReason(failure.reason)
        },
        onSnapshot: () => {
          window.clearTimeout(connectingTimeoutId)
          window.clearTimeout(recoveryTimeoutId)
          setStreamStatus('healthy')
          setStreamFallbackReason(null)
        },
      },
    )
    let isDisconnected = false
    const disconnectRealtime = () => {
      if (isDisconnected) return

      isDisconnected = true
      window.clearTimeout(connectingTimeoutId)
      window.clearTimeout(recoveryTimeoutId)
      disconnectSource()
      if (disconnectRef.current === disconnectRealtime) disconnectRef.current = null
    }
    disconnectRef.current = disconnectRealtime

    return disconnectRealtime
  }, [
    applyStates,
    isAuthenticated,
    lifecycleVersion,
    messageListThreadId,
    onBeforeConnect,
    enabled,
    selectedThreadId,
  ])

  useEffect(() => {
    if (
      !enabled
      || !isAuthenticated
      || !selectedThreadId
      || !isPollingFallbackEnabled
      || !inProgressRequestIdKey
    ) {
      return
    }

    let isStopped = false
    const requestIds = inProgressRequestIdKey
      .split(',')
      .map((requestId) => Number(requestId))
      .filter((requestId) => Number.isFinite(requestId))

    async function refreshInProgressRequests() {
      const results = await Promise.allSettled(
        requestIds.map((requestId) => fetchChartSearchRequest(requestId)),
      )

      if (isStopped) return

      for (const result of results) {
        if (result.status === 'fulfilled') {
          applyStates([result.value], {
            changedRequestIds: [result.value.requestId],
            source: 'polling',
          })
        }
      }
    }

    void refreshInProgressRequests()
    const intervalId = window.setInterval(refreshInProgressRequests, 3000)

    const stopPolling = () => {
      if (isStopped) return

      isStopped = true
      window.clearInterval(intervalId)
      if (pollingStopRef.current === stopPolling) pollingStopRef.current = null
    }
    pollingStopRef.current = stopPolling

    return stopPolling
  }, [
    applyStates,
    inProgressRequestIdKey,
    isAuthenticated,
    isPollingFallbackEnabled,
    lifecycleVersion,
    enabled,
    selectedThreadId,
  ])

  return {
    resetRealtime,
    resumeRealtimeAfterLogoutFailure,
    streamFallbackReason,
    suspendRealtimeForLogout,
  }
}
