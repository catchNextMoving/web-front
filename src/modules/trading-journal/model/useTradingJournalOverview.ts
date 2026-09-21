import { useCallback, useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type {
  ConnectBinanceInput,
  JournalConnection,
  JournalPage,
  JournalEpisode,
  JournalEpisodeFilters,
  JournalLedgerEvent,
  JournalLedgerFilters,
  JournalSummary,
  JournalSync,
  JournalWalletFilters,
  JournalWalletTransaction,
} from '../api/tradingJournal.ts'

export type JournalLoadStatus = 'loading' | 'success' | 'empty' | 'error'

export function useTradingJournalOverview(
  episodeFilters: JournalEpisodeFilters,
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  summaryRange: { fromEpochMs: number; toEpochMs: number },
) {
  const [connection, setConnection] = useState<JournalConnection | null>(null)
  const [connectionStatus, setConnectionStatus] = useState<JournalLoadStatus>('loading')
  const [connectionMutationStatus, setConnectionMutationStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [sync, setSync] = useState<JournalSync | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const episodeRequestKey = requestKey(reloadKey, episodeFilters)
  const ledgerRequestKey = requestKey(reloadKey, ledgerFilters)
  const walletRequestKey = requestKey(reloadKey, walletFilters)
  const summaryRequestKey = requestKey(reloadKey, summaryRange)
  const [episodeResult, setEpisodeResult] = useState<{
    key: string; page: JournalPage<JournalEpisode> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const [ledgerResult, setLedgerResult] = useState<{
    key: string; page: JournalPage<JournalLedgerEvent> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const [summaryResult, setSummaryResult] = useState<{
    key: string; summary: JournalSummary | null; status: JournalLoadStatus
  }>({ key: '', status: 'loading', summary: null })
  const [walletResult, setWalletResult] = useState<{
    key: string; page: JournalPage<JournalWalletTransaction> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const episodes = episodeResult.key === episodeRequestKey ? episodeResult.page : null
  const contentStatus = episodeResult.key === episodeRequestKey ? episodeResult.status : 'loading'
  const ledger = ledgerResult.key === ledgerRequestKey ? ledgerResult.page : null
  const ledgerStatus = ledgerResult.key === ledgerRequestKey ? ledgerResult.status : 'loading'
  const walletTransactions = walletResult.key === walletRequestKey ? walletResult.page : null
  const walletStatus = walletResult.key === walletRequestKey ? walletResult.status : 'loading'
  const summary = summaryResult.key === summaryRequestKey ? summaryResult.summary : null
  const summaryStatus = summaryResult.key === summaryRequestKey ? summaryResult.status : 'loading'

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
    void tradingJournalClient.getEpisodes(episodeFilters, controller.signal).then((episodePage) => {
      setEpisodeResult({
        key: episodeRequestKey,
        page: episodePage,
        status: episodePage.items.length ? 'success' : 'empty',
      })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setEpisodeResult({ key: episodeRequestKey, page: null, status: 'error' })
    })
    return () => controller.abort()
  }, [episodeFilters, episodeRequestKey])

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getSummary(
      summaryRange.fromEpochMs,
      summaryRange.toEpochMs,
      controller.signal,
    ).then((nextSummary) => {
      setSummaryResult({ key: summaryRequestKey, status: 'success', summary: nextSummary })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setSummaryResult({ key: summaryRequestKey, status: 'error', summary: null })
    })
    return () => controller.abort()
  }, [summaryRange, summaryRequestKey])

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getLedger(ledgerFilters, controller.signal).then((page) => {
      setLedgerResult({
        key: ledgerRequestKey,
        page,
        status: page.items.length ? 'success' : 'empty',
      })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setLedgerResult({ key: ledgerRequestKey, page: null, status: 'error' })
    })
    return () => controller.abort()
  }, [ledgerFilters, ledgerRequestKey])

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getWalletTransactions(walletFilters, controller.signal).then((page) => {
      setWalletResult({
        key: walletRequestKey,
        page,
        status: page.items.length ? 'success' : 'empty',
      })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setWalletResult({ key: walletRequestKey, page: null, status: 'error' })
    })
    return () => controller.abort()
  }, [walletFilters, walletRequestKey])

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
      setReloadKey((value) => value + 1)
    },
    startSync,
    summary,
    summaryStatus,
    sync,
    walletStatus,
    walletTransactions,
  }
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

function requestKey(reloadKey: number, filters: object) {
  return `${reloadKey}:${JSON.stringify(filters)}`
}
