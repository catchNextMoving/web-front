import { useCallback, useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type {
  ConnectBinanceInput,
  JournalConnection,
  JournalCursorPage,
  JournalEpisode,
  JournalEpisodeFilters,
  JournalLedgerEvent,
  JournalLedgerFilters,
  JournalSummary,
  JournalSync,
} from '../api/tradingJournal.ts'

export type JournalLoadStatus = 'loading' | 'success' | 'empty' | 'error'

export function useTradingJournalOverview(episodeFilters: JournalEpisodeFilters, ledgerFilters: JournalLedgerFilters) {
  const [connection, setConnection] = useState<JournalConnection | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<JournalLoadStatus>('loading')
  const [connectionMutationStatus, setConnectionMutationStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [sync, setSync] = useState<JournalSync | null>(null)
  const [episodes, setEpisodes] = useState<JournalCursorPage<JournalEpisode> | null>(null)
  const [ledger, setLedger] = useState<JournalCursorPage<JournalLedgerEvent> | null>(null)
  const [summary, setSummary] = useState<JournalSummary | null>(null)
  const [contentStatus, setContentStatus] = useState<JournalLoadStatus>('loading')
  const [ledgerStatus, setLedgerStatus] = useState<JournalLoadStatus>('loading')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getConnection(controller.signal).then((value) => {
      setConnection(value)
      setConnectionStatus('success')
      if (value?.activeSyncId) {
        void tradingJournalClient.getSync(value.activeSyncId, controller.signal).then(setSync).catch((error: unknown) => {
          if (!isAbort(error)) setConnectionMutationStatus('error')
        })
      }
    }).catch((error: unknown) => {
      if (!isAbort(error)) setConnectionStatus('error')
    })
    return () => controller.abort()
  }, [reloadKey])

  useEffect(() => {
    const controller = new AbortController()
    void Promise.all([
      tradingJournalClient.getEpisodes(episodeFilters, controller.signal),
      tradingJournalClient.getSummary(episodeFilters.fromEpochMs, episodeFilters.toEpochMs, controller.signal),
    ]).then(([episodePage, nextSummary]) => {
      setEpisodes(episodePage)
      setSummary(nextSummary)
      setContentStatus(episodePage.items.length ? 'success' : 'empty')
    }).catch((error: unknown) => {
      if (!isAbort(error)) setContentStatus('error')
    })
    return () => controller.abort()
  }, [episodeFilters, reloadKey])

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getLedger(ledgerFilters, controller.signal).then((page) => {
      setLedger(page)
      setLedgerStatus(page.items.length ? 'success' : 'empty')
    }).catch((error: unknown) => {
      if (!isAbort(error)) setLedgerStatus('error')
    })
    return () => controller.abort()
  }, [ledgerFilters, reloadKey])

  useEffect(() => {
    if (!sync || (sync.status !== 'QUEUED' && sync.status !== 'RUNNING')) return
    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => {
      void tradingJournalClient.getSync(sync.syncId, controller.signal).then((nextSync) => {
        setSync(nextSync)
        if (nextSync.status === 'COMPLETED' || nextSync.status === 'FAILED') setReloadKey((value) => value + 1)
      }).catch((error: unknown) => {
        if (!isAbort(error)) setConnectionMutationStatus('error')
      })
    }, 3_000)
    return () => {
      window.clearTimeout(timeoutId)
      controller.abort()
    }
  }, [sync])

  const connect = useCallback(async (input: ConnectBinanceInput) => {
    setConnectionMutationStatus('loading')
    try {
      setConnection(await tradingJournalClient.connect(input))
      setConnectionStatus('success')
      setSync(await tradingJournalClient.startSync())
      setConnectionMutationStatus('idle')
      return true
    } catch {
      setConnectionMutationStatus('error')
      return false
    }
  }, [])

  const startSync = useCallback(async () => {
    setConnectionMutationStatus('loading')
    try {
      setSync(await tradingJournalClient.startSync())
      setConnectionMutationStatus('idle')
    } catch {
      setConnectionMutationStatus('error')
    }
  }, [])

  const disconnect = useCallback(async () => {
    setConnectionMutationStatus('loading')
    try {
      await tradingJournalClient.disconnect()
      setConnection(null)
      setSync(null)
      setConnectionMutationStatus('idle')
    } catch {
      setConnectionMutationStatus('error')
    }
  }, [])

  return {
    connect,
    connection,
    connectionMutationStatus,
    connectionStatus,
    contentStatus,
    disconnect,
    episodes,
    ledger,
    ledgerStatus,
    reload: () => {
      setConnectionStatus('loading')
      setContentStatus('loading')
      setLedgerStatus('loading')
      setReloadKey((value) => value + 1)
    },
    startSync,
    summary,
    sync,
  }
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}
