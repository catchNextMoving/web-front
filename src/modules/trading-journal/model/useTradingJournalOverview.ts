import { useCallback, useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react'
import { ApiResponseError } from '../../../shared/api/request.ts'
import { tradingJournalClient } from '../api/client.ts'
import type {
  ConnectBinanceInput,
  JournalConnection,
  JournalPage,
  JournalEpisode,
  JournalEpisodeFilters,
  JournalEpisodeUpdate,
  JournalHiddenEpisodeCounts,
  JournalLedgerEvent,
  JournalLedgerFilters,
  JournalSummary,
  JournalSync,
  JournalWalletFilters,
  JournalWalletTransaction,
} from '../api/tradingJournal.ts'

export type JournalLoadStatus = 'loading' | 'success' | 'empty' | 'error'
export type JournalEpisodeMutationFeedback = 'success' | 'limit' | 'error' | null
export type JournalHiddenGroupResult = {
  page: JournalPage<JournalEpisode> | null
  status: JournalLoadStatus
}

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
  const [episodeReloadKey, setEpisodeReloadKey] = useState(0)
  const [pendingEpisodeIds, setPendingEpisodeIds] = useState<Set<string>>(() => new Set())
  const [episodeMutationFeedback, setEpisodeMutationFeedback] = useState<JournalEpisodeMutationFeedback>(null)
  const [hiddenGroups, setHiddenGroups] = useState<Record<string, JournalHiddenGroupResult>>({})
  const hiddenCountFilters = useMemo(() => ({
    fromEpochMs: episodeFilters.fromEpochMs,
    groupTimeZone: 'Asia/Seoul',
    important: episodeFilters.important,
    outcome: episodeFilters.outcome,
    positionSide: episodeFilters.positionSide,
    symbol: episodeFilters.symbol,
    toEpochMs: episodeFilters.toEpochMs,
  }), [episodeFilters])
  const episodeRequestKey = requestKey(`${reloadKey}:${episodeReloadKey}`, episodeFilters)
  const hiddenCountRequestKey = requestKey(`${reloadKey}:${episodeReloadKey}`, hiddenCountFilters)
  const hiddenGroupFilterKey = requestKey(0, hiddenCountFilters)
  const ledgerRequestKey = requestKey(reloadKey, ledgerFilters)
  const walletRequestKey = requestKey(reloadKey, walletFilters)
  const summaryRequestKey = requestKey(reloadKey, summaryRange)
  const [episodeResult, setEpisodeResult] = useState<{
    key: string; page: JournalPage<JournalEpisode> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const [hiddenCountResult, setHiddenCountResult] = useState<{
    counts: JournalHiddenEpisodeCounts | null; key: string; status: JournalLoadStatus
  }>({ counts: null, key: '', status: 'loading' })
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
  const hiddenCounts = hiddenCountResult.key === hiddenCountRequestKey ? hiddenCountResult.counts : null
  const hiddenCountsStatus = hiddenCountResult.key === hiddenCountRequestKey ? hiddenCountResult.status : 'loading'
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
    void tradingJournalClient.getHiddenEpisodeCounts(hiddenCountFilters, controller.signal).then((counts) => {
      setHiddenCountResult({ counts, key: hiddenCountRequestKey, status: 'success' })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setHiddenCountResult({ counts: null, key: hiddenCountRequestKey, status: 'error' })
    })
    return () => controller.abort()
  }, [hiddenCountFilters, hiddenCountRequestKey])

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

  const loadHiddenGroup = useCallback(async (
    key: string,
    range: { fromEpochMs: number; toEpochMs: number },
    page = 1,
  ) => {
    setHiddenGroups((current) => ({
      ...current,
      [key]: { page: current[key]?.page ?? null, status: 'loading' },
    }))
    try {
      const nextPage = await tradingJournalClient.getEpisodes({
        ...episodeFilters,
        fromEpochMs: Math.max(range.fromEpochMs, episodeFilters.fromEpochMs ?? range.fromEpochMs),
        page,
        size: 10,
        toEpochMs: Math.min(range.toEpochMs, episodeFilters.toEpochMs ?? range.toEpochMs),
        visibility: 'HIDDEN',
      })
      setHiddenGroups((current) => {
        const previous = current[key]?.page
        return {
          ...current,
          [key]: {
            page: page > 1 && previous
              ? { ...nextPage, items: [...previous.items, ...nextPage.items] }
              : nextPage,
            status: nextPage.items.length ? 'success' : 'empty',
          },
        }
      })
    } catch {
      setHiddenGroups((current) => ({
        ...current,
        [key]: { page: current[key]?.page ?? null, status: 'error' },
      }))
    }
  }, [episodeFilters])

  const updateEpisode = useCallback(async (id: string, input: JournalEpisodeUpdate) => {
    if (pendingEpisodeIds.has(id)) return false
    const previous = findEpisode(id, episodeResult.page, hiddenGroups)
    setEpisodeMutationFeedback(null)
    setPendingEpisodeIds((current) => new Set(current).add(id))
    patchEpisodeState(id, input, setEpisodeResult, setHiddenGroups)
    try {
      const result = await tradingJournalClient.updateEpisode(id, input)
      const next = { important: result.important, hidden: result.hidden }
      patchEpisodeState(id, next, setEpisodeResult, setHiddenGroups, episodeFilters)
      setEpisodeMutationFeedback('success')
      setEpisodeReloadKey((value) => value + 1)
      return true
    } catch (error) {
      if (previous) patchEpisodeState(id, previous, setEpisodeResult, setHiddenGroups)
      setEpisodeMutationFeedback(error instanceof ApiResponseError
        && error.code === 'TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED' ? 'limit' : 'error')
      return false
    } finally {
      setPendingEpisodeIds((current) => {
        const next = new Set(current)
        next.delete(id)
        return next
      })
    }
  }, [episodeFilters, episodeResult.page, hiddenGroups, pendingEpisodeIds])

  return {
    connect,
    connection,
    connectionMutationStatus,
    connectionStatus,
    contentStatus,
    disconnect,
    episodes,
    episodeMutationFeedback,
    hiddenCounts,
    hiddenCountsStatus,
    hiddenGroupScopeKey: hiddenGroupFilterKey,
    hiddenGroups,
    ledger,
    ledgerStatus,
    reload: () => {
      setConnectionStatus('loading')
      setReloadKey((value) => value + 1)
    },
    loadHiddenGroup,
    pendingEpisodeIds,
    startSync,
    summary,
    summaryStatus,
    sync,
    updateEpisode,
    walletStatus,
    walletTransactions,
  }
}

type EpisodeResultSetter = Dispatch<SetStateAction<{
  key: string; page: JournalPage<JournalEpisode> | null; status: JournalLoadStatus
}>>
type HiddenGroupsSetter = Dispatch<SetStateAction<Record<string, JournalHiddenGroupResult>>>

function patchEpisodeState(
  id: string,
  patch: JournalEpisodeUpdate,
  setEpisodeResult: EpisodeResultSetter,
  setHiddenGroups: HiddenGroupsSetter,
  filters?: JournalEpisodeFilters,
) {
  setEpisodeResult((current) => current.page ? {
    ...current,
    page: {
      ...current.page,
      items: current.page.items
        .map((item) => item.id === id ? { ...item, ...patch } : item)
        .filter((item) => !filters || matchesEpisodeView(item, filters)),
    },
  } : current)
  setHiddenGroups((current) => Object.fromEntries(Object.entries(current).map(([key, result]) => [key, result.page ? {
    ...result,
    page: {
      ...result.page,
      items: result.page.items
        .map((item) => item.id === id ? { ...item, ...patch } : item)
        .filter((item) => !filters || item.hidden),
    },
  } : result])))
}

function findEpisode(
  id: string,
  page: JournalPage<JournalEpisode> | null,
  hiddenGroups: Record<string, JournalHiddenGroupResult>,
) {
  const episode = page?.items.find((item) => item.id === id)
    ?? Object.values(hiddenGroups).flatMap((result) => result.page?.items ?? []).find((item) => item.id === id)
  return episode ? { hidden: episode.hidden, important: episode.important } : null
}

function matchesEpisodeView(episode: JournalEpisode, filters: JournalEpisodeFilters) {
  const visibility = filters.visibility ?? 'VISIBLE'
  return (visibility === 'ALL' || (visibility === 'HIDDEN' ? episode.hidden : !episode.hidden))
    && (filters.important === undefined || episode.important === filters.important)
}

function isAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}

function requestKey(reloadKey: number | string, filters: object) {
  return `${reloadKey}:${JSON.stringify(filters)}`
}
