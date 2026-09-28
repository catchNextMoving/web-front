import { useCallback, useEffect, useState } from 'react'
import { ApiResponseError, RequestTimeoutError } from '../../../shared/api/request.ts'
import { tradingJournalClient } from '../api/client.ts'
import type { ConnectBinanceInput, JournalConnection, JournalSync } from '../api/tradingJournal.ts'
import { isJournalAbort, type JournalLoadStatus } from './journalOverviewTypes.ts'
import { isJournalSyncActive } from './journalSyncStatus.ts'
import { journalPermissionIssueFromError, type JournalPermissionIssue } from './journalPermissionIssue.ts'

type SyncPollStatus = 'idle' | 'retrying' | 'error'
const pollIntervalMs = 3_000
const maxTransientPollRetries = 3

export function useJournalConnectionSync(onSyncSettled: () => void) {
  const [connection, setConnection] = useState<JournalConnection | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<JournalLoadStatus>('loading')
  const [connectionMutationStatus, setConnectionMutationStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [connectionMutationIssue, setConnectionMutationIssue] = useState<JournalPermissionIssue | null>(null)
  const [sync, setSync] = useState<JournalSync | null>(null)
  const [syncPollStatus, setSyncPollStatus] = useState<SyncPollStatus>('idle')
  const [connectionReloadKey, setConnectionReloadKey] = useState(0)
  const [pollReloadKey, setPollReloadKey] = useState(0)
  const syncId = sync?.syncId
  const syncStatus = sync?.status

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getConnection(controller.signal).then(async (value) => {
      if (controller.signal.aborted) return
      setConnection(value)
      setConnectionStatus('success')
      const restoredSyncId = value?.activeSyncId ?? value?.resumableSyncId
      if (!restoredSyncId) {
        if (!value) setSync(null)
        return
      }
      try {
        const restoredSync = await tradingJournalClient.getSync(restoredSyncId, controller.signal)
        if (!controller.signal.aborted) {
          setSync(restoredSync)
          setSyncPollStatus('idle')
        }
      } catch (error) {
        if (!controller.signal.aborted && !isJournalAbort(error)) setSyncPollStatus('error')
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setConnectionStatus('error')
    })
    return () => controller.abort()
  }, [connectionReloadKey])

  useEffect(() => {
    if (!syncId || !isJournalSyncActive(syncStatus)) return
    const controller = new AbortController()
    let timer: number | undefined
    let transientFailures = 0
    const poll = async () => {
      try {
        const nextSync = await tradingJournalClient.getSync(syncId, controller.signal)
        if (controller.signal.aborted) return
        transientFailures = 0
        setSync(nextSync)
        setSyncPollStatus('idle')
        if (nextSync.status === 'COMPLETED' || nextSync.status === 'FAILED' || nextSync.status === 'WAITING_QUOTA') {
          setConnectionReloadKey((value) => value + 1)
          onSyncSettled()
        } else {
          timer = window.setTimeout(poll, pollIntervalMs)
        }
      } catch (error) {
        if (controller.signal.aborted || isJournalAbort(error)) return
        transientFailures += 1
        if (isTransientPollError(error) && transientFailures <= maxTransientPollRetries) {
          setSyncPollStatus('retrying')
          timer = window.setTimeout(poll, pollIntervalMs * transientFailures)
        } else {
          setSyncPollStatus('error')
        }
      }
    }
    timer = window.setTimeout(poll, pollIntervalMs)
    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      controller.abort()
    }
  }, [onSyncSettled, pollReloadKey, syncId, syncStatus])

  const connect = useCallback(async (input: ConnectBinanceInput) => {
    setConnectionMutationStatus('loading')
    setConnectionMutationIssue(null)
    try {
      setConnection(await tradingJournalClient.connect(input))
      setConnectionStatus('success')
      setSync(await tradingJournalClient.startSync())
      setSyncPollStatus('idle')
      setConnectionMutationStatus('idle')
      return true
    } catch (error) {
      setConnectionMutationIssue(journalPermissionIssueFromError(error))
      setConnectionMutationStatus('error')
      return false
    }
  }, [])

  const startSync = useCallback(async () => {
    setConnectionMutationStatus('loading')
    setConnectionMutationIssue(null)
    try {
      setSync(await tradingJournalClient.startSync())
      setSyncPollStatus('idle')
      setConnectionMutationStatus('idle')
    } catch (error) {
      setConnectionMutationIssue(journalPermissionIssueFromError(error))
      setConnectionMutationStatus('error')
    }
  }, [])

  const disconnect = useCallback(async () => {
    setConnectionMutationStatus('loading')
    setConnectionMutationIssue(null)
    try {
      await tradingJournalClient.disconnect()
      setConnection(null)
      setSync(null)
      setSyncPollStatus('idle')
      setConnectionMutationStatus('idle')
    } catch {
      setConnectionMutationStatus('error')
    }
  }, [])

  const retrySyncStatus = useCallback(() => {
    setSyncPollStatus('idle')
    if (sync?.syncId === connection?.activeSyncId && isJournalSyncActive(sync?.status)) {
      setPollReloadKey((value) => value + 1)
    }
    else setConnectionReloadKey((value) => value + 1)
  }, [connection?.activeSyncId, sync])

  return {
    connect,
    connection,
    connectionMutationIssue,
    connectionMutationStatus,
    connectionStatus,
    disconnect,
    reloadConnection: () => {
      setConnectionStatus('loading')
      setConnectionReloadKey((value) => value + 1)
    },
    retrySyncStatus,
    startSync,
    sync,
    syncPollStatus,
  }
}

function isTransientPollError(error: unknown) {
  if (error instanceof RequestTimeoutError || error instanceof TypeError) return true
  return error instanceof ApiResponseError && [429, 502, 503, 504].includes(error.status)
}
