import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiResponseError, RequestTimeoutError } from '../../../shared/api/request.ts'
import { tradingJournalClient } from '../api/client.ts'
import type { ConnectBinanceInput, JournalConnection, JournalSync } from '../api/tradingJournal.ts'
import { isJournalAbort, type JournalLoadStatus } from './journalOverviewTypes.ts'
import { hasActiveJournalSync, isJournalSyncActive } from './journalSyncStatus.ts'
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
  const requestVersion = useRef(0)
  const mutationInFlight = useRef(false)
  const syncId = sync?.syncId
  const syncStatus = sync?.status

  const receiveSync = useCallback((value: JournalSync) => {
    setSync(value)
    setConnection((current) => current ? {
      ...current,
      ...(value.storedFills !== undefined ? { storedFills: value.storedFills } : {}),
      ...(value.storedFinancialEvents !== undefined ? { storedFinancialEvents: value.storedFinancialEvents } : {}),
    } : current)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const version = requestVersion.current
    void tradingJournalClient.getConnection(controller.signal).then(async (value) => {
      if (controller.signal.aborted || version !== requestVersion.current) return
      setConnection(value)
      setConnectionStatus('success')
      const restoredSyncId = value?.activeSyncId ?? value?.lastSyncId
      if (!restoredSyncId) {
        if (!value) setSync(null)
        return
      }
      try {
        const restoredSync = await tradingJournalClient.getSync(restoredSyncId, controller.signal)
        if (!controller.signal.aborted && version === requestVersion.current) {
          receiveSync(restoredSync)
          setSyncPollStatus('idle')
        }
      } catch (error) {
        if (!controller.signal.aborted && version === requestVersion.current && !isJournalAbort(error)) setSyncPollStatus('error')
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && version === requestVersion.current && !isJournalAbort(error)) setConnectionStatus('error')
    })
    return () => controller.abort()
  }, [connectionReloadKey, receiveSync])

  useEffect(() => {
    if (!syncId || !isJournalSyncActive(syncStatus)) return
    const controller = new AbortController()
    const version = requestVersion.current
    let timer: number | undefined
    let transientFailures = 0
    const poll = async () => {
      try {
        const nextSync = await tradingJournalClient.getSync(syncId, controller.signal)
        if (controller.signal.aborted || version !== requestVersion.current) return
        transientFailures = 0
        receiveSync(nextSync)
        setSyncPollStatus('idle')
        if (nextSync.status === 'COMPLETED' || nextSync.status === 'FAILED' || nextSync.status === 'PARTIALLY_COMPLETED' || nextSync.status === 'WAITING_QUOTA') {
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
  }, [onSyncSettled, pollReloadKey, receiveSync, syncId, syncStatus])

  const connect = useCallback(async (input: ConnectBinanceInput) => {
    if (mutationInFlight.current) return false
    mutationInFlight.current = true
    requestVersion.current += 1
    setConnectionMutationStatus('loading')
    setConnectionMutationIssue(null)
    try {
      setConnection(await tradingJournalClient.connect(input))
      setConnectionStatus('success')
      const nextSync = await tradingJournalClient.startSync()
      receiveSync(nextSync)
      if (!isJournalSyncActive(nextSync.status)) {
        setConnectionReloadKey((value) => value + 1)
        onSyncSettled()
      }
      setSyncPollStatus('idle')
      setConnectionMutationStatus('idle')
      return true
    } catch (error) {
      setConnectionMutationIssue(journalPermissionIssueFromError(error))
      setConnectionMutationStatus('error')
      return false
    } finally { mutationInFlight.current = false }
  }, [onSyncSettled, receiveSync])

  const startSync = useCallback(async () => {
    if (mutationInFlight.current || hasActiveJournalSync(sync, connection?.activeSyncId, connection?.historyBackfill?.status)) return
    mutationInFlight.current = true
    requestVersion.current += 1
    setConnectionMutationStatus('loading')
    setConnectionMutationIssue(null)
    try {
      const nextSync = await tradingJournalClient.startSync()
      receiveSync(nextSync)
      setSyncPollStatus('idle')
      if (!isJournalSyncActive(nextSync.status)) {
        setConnectionReloadKey((value) => value + 1)
        onSyncSettled()
      }
      setConnectionMutationStatus('idle')
    } catch (error) {
      setConnectionMutationIssue(journalPermissionIssueFromError(error))
      setConnectionMutationStatus('error')
    } finally { mutationInFlight.current = false }
  }, [connection?.activeSyncId, connection?.historyBackfill?.status, onSyncSettled, receiveSync, sync])

  const startHistorySync = useCallback(async () => {
    if (mutationInFlight.current || connection?.historyBackfill?.status !== 'FAILED'
      || hasActiveJournalSync(sync, connection?.activeSyncId, connection?.historyBackfill?.status)) return
    mutationInFlight.current = true
    requestVersion.current += 1
    setConnectionMutationStatus('loading')
    setConnectionMutationIssue(null)
    try {
      const nextSync = await tradingJournalClient.startHistorySync()
      receiveSync(nextSync)
      setSyncPollStatus('idle')
      setConnectionReloadKey((value) => value + 1)
      if (!isJournalSyncActive(nextSync.status)) onSyncSettled()
      setConnectionMutationStatus('idle')
    } catch (error) {
      setConnectionMutationIssue(journalPermissionIssueFromError(error))
      setConnectionMutationStatus('error')
    } finally { mutationInFlight.current = false }
  }, [connection?.activeSyncId, connection?.historyBackfill?.status, onSyncSettled, receiveSync, sync])

  const disconnect = useCallback(async () => {
    if (mutationInFlight.current || connectionMutationStatus === 'loading' || hasActiveJournalSync(sync, connection?.activeSyncId, connection?.historyBackfill?.status)) return
    mutationInFlight.current = true
    requestVersion.current += 1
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
    } finally { mutationInFlight.current = false }
  }, [connection?.activeSyncId, connection?.historyBackfill?.status, connectionMutationStatus, sync])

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
    startHistorySync,
    sync,
    syncPollStatus,
  }
}

function isTransientPollError(error: unknown) {
  if (error instanceof RequestTimeoutError || error instanceof TypeError) return true
  return error instanceof ApiResponseError && [429, 502, 503, 504].includes(error.status)
}
