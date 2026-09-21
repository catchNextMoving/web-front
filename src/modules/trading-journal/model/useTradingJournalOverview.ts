import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ApiResponseError } from '../../../shared/api/request.ts'
import { tradingJournalClient } from '../api/client.ts'
import type {
  ConnectBinanceInput,
  JournalConnection,
  JournalCursorPage,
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
  collection: JournalCursorPage<JournalEpisode> | null
  range: { fromEpochMs: number; toEpochMs: number }
  status: JournalLoadStatus
}

const policyCutoffSafetyMarginMs = 5_000

export function useTradingJournalOverview(
  episodeFilters: JournalEpisodeFilters,
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  summaryRange: { fromEpochMs: number; toEpochMs: number },
  groupTimeZone: string,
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
  const hiddenGroupRequestVersions = useRef(new Map<string, number>())
  const hiddenCountFilters = useMemo(() => ({
    fromEpochMs: episodeFilters.fromEpochMs,
    groupTimeZone,
    important: episodeFilters.important,
    outcome: episodeFilters.outcome,
    positionSide: episodeFilters.positionSide,
    symbol: episodeFilters.symbol,
    toEpochMs: episodeFilters.toEpochMs,
  }), [episodeFilters, groupTimeZone])
  const episodeRequestKey = requestKey(`${reloadKey}:${episodeReloadKey}`, episodeFilters)
  const previousEpisodeFilters = useMemo(() => episodeFilters.page > 1 && episodeFilters.visibility !== 'HIDDEN'
    ? { ...episodeFilters, page: episodeFilters.page - 1 }
    : null, [episodeFilters])
  const previousEpisodeRequestKey = previousEpisodeFilters
    ? requestKey(`${reloadKey}:${episodeReloadKey}`, previousEpisodeFilters)
    : ''
  const hiddenCountRequestKey = requestKey(`${reloadKey}:${episodeReloadKey}`, hiddenCountFilters)
  const hiddenGroupFilterKey = requestKey(0, hiddenCountFilters)
  const ledgerRequestKey = requestKey(reloadKey, ledgerFilters)
  const walletRequestKey = requestKey(reloadKey, walletFilters)
  const summaryRequestKey = requestKey(reloadKey, summaryRange)
  const [episodeResult, setEpisodeResult] = useState<{
    key: string; page: JournalPage<JournalEpisode> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const [previousEpisodeResult, setPreviousEpisodeResult] = useState<{
    items: JournalEpisode[] | null; key: string; status: JournalLoadStatus
  }>({ items: null, key: '', status: 'empty' })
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
  const previousEpisodes = previousEpisodeResult.key === previousEpisodeRequestKey ? previousEpisodeResult.items : null
  const previousEpisodesStatus = previousEpisodeResult.key === previousEpisodeRequestKey ? previousEpisodeResult.status : 'loading'
  const hiddenCounts = hiddenCountResult.key === hiddenCountRequestKey ? hiddenCountResult.counts : null
  const hiddenCountsStatus = hiddenCountResult.key === hiddenCountRequestKey ? hiddenCountResult.status : 'loading'
  const ledger = ledgerResult.key === ledgerRequestKey ? ledgerResult.page : null
  const ledgerStatus = ledgerResult.key === ledgerRequestKey ? ledgerResult.status : 'loading'
  const walletTransactions = walletResult.key === walletRequestKey ? walletResult.page : null
  const walletStatus = walletResult.key === walletRequestKey ? walletResult.status : 'loading'
  const summary = summaryResult.key === summaryRequestKey ? summaryResult.summary : null
  const summaryStatus = summaryResult.key === summaryRequestKey ? summaryResult.status : 'loading'
  const activeHiddenGroups = useMemo(() => Object.fromEntries(Object.entries(hiddenGroups)
    .filter(([key]) => key.startsWith(`${hiddenGroupFilterKey}:`))), [hiddenGroupFilterKey, hiddenGroups])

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
    if (!previousEpisodeFilters) return
    const controller = new AbortController()
    void tradingJournalClient.getEpisodes(previousEpisodeFilters, controller.signal).then((episodePage) => {
      setPreviousEpisodeResult({
        items: episodePage.items,
        key: previousEpisodeRequestKey,
        status: episodePage.items.length ? 'success' : 'empty',
      })
    }).catch((error: unknown) => {
      if (!isAbort(error)) setPreviousEpisodeResult({ items: null, key: previousEpisodeRequestKey, status: 'error' })
    })
    return () => controller.abort()
  }, [previousEpisodeFilters, previousEpisodeRequestKey])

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

  const requestHiddenEpisodeCursor = useCallback(async (
    range: { fromEpochMs: number; toEpochMs: number },
    cursor?: string,
  ) => {
    const request = (requestRange: { fromEpochMs: number; toEpochMs: number }) => tradingJournalClient.getEpisodeCursor({
      cursor,
      fromEpochMs: requestRange.fromEpochMs,
      important: episodeFilters.important,
      limit: 10,
      outcome: episodeFilters.outcome,
      positionSide: episodeFilters.positionSide,
      symbol: episodeFilters.symbol,
      toEpochMs: requestRange.toEpochMs,
      visibility: 'HIDDEN',
    })
    try {
      return { collection: await request(range), range }
    } catch (error) {
      const earliestAllowedAt = readEarliestAllowedAt(error)
      if (earliestAllowedAt === null || earliestAllowedAt <= range.fromEpochMs || earliestAllowedAt >= range.toEpochMs) throw error
      const clampedFromEpochMs = earliestAllowedAt + policyCutoffSafetyMarginMs
      if (clampedFromEpochMs >= range.toEpochMs) throw error
      const clampedRange = { ...range, fromEpochMs: clampedFromEpochMs }
      return { collection: await request(clampedRange), range: clampedRange }
    }
  }, [episodeFilters])

  const loadHiddenGroup = useCallback(async (
    key: string,
    range: { fromEpochMs: number; toEpochMs: number },
    cursor?: string,
  ) => {
    const requestVersion = beginHiddenGroupRequest(hiddenGroupRequestVersions.current, key)
    setHiddenGroups((current) => ({
      ...current,
      [key]: { collection: current[key]?.collection ?? null, range, status: 'loading' },
    }))
    try {
      const { collection: nextPage, range: requestedRange } = await requestHiddenEpisodeCursor({
        fromEpochMs: Math.max(range.fromEpochMs, episodeFilters.fromEpochMs ?? range.fromEpochMs),
        toEpochMs: Math.min(range.toEpochMs, episodeFilters.toEpochMs ?? range.toEpochMs),
      }, cursor)
      if (hiddenGroupRequestVersions.current.get(key) !== requestVersion) return
      setHiddenGroups((current) => {
        const previous = current[key]?.collection
        const items = cursor && previous
          ? uniqueEpisodes([...previous.items, ...nextPage.items])
          : nextPage.items
        return {
          ...current,
          [key]: {
            collection: { ...nextPage, items },
            range: requestedRange,
            status: items.length ? 'success' : 'empty',
          },
        }
      })
    } catch {
      if (hiddenGroupRequestVersions.current.get(key) !== requestVersion) return
      setHiddenGroups((current) => ({
        ...current,
        [key]: { collection: current[key]?.collection ?? null, range, status: 'error' },
      }))
    }
  }, [episodeFilters, requestHiddenEpisodeCursor])

  const refreshLoadedHiddenGroups = useCallback(async () => {
    const entries = Object.entries(hiddenGroups).filter(([key]) => key.startsWith(`${hiddenGroupFilterKey}:`))
    if (!entries.length) return
    const requestVersions = new Map(entries.map(([key]) => [
      key, beginHiddenGroupRequest(hiddenGroupRequestVersions.current, key),
    ]))
    const activeKeys = new Set(entries.map(([key]) => key))
    setHiddenGroups((current) => Object.fromEntries(Object.entries(current).map(([key, result]) => [key,
      activeKeys.has(key) ? { ...result, status: 'loading' } : result,
    ])))
    const refreshed = await Promise.all(entries.map(async ([key, result]) => {
      try {
        const { collection, range } = await requestHiddenEpisodeCursor({
          fromEpochMs: Math.max(result.range.fromEpochMs, episodeFilters.fromEpochMs ?? result.range.fromEpochMs),
          toEpochMs: Math.min(result.range.toEpochMs, episodeFilters.toEpochMs ?? result.range.toEpochMs),
        })
        return [key, {
          collection,
          range,
          status: collection.items.length ? 'success' : 'empty',
        }, requestVersions.get(key)] as const
      } catch {
        return [key, { ...result, status: 'error' }, requestVersions.get(key)] as const
      }
    }))
    const accepted = refreshed.filter(([key, , version]) => hiddenGroupRequestVersions.current.get(key) === version)
      .map(([key, result]) => [key, result] as const)
    if (accepted.length) setHiddenGroups((current) => ({ ...current, ...Object.fromEntries(accepted) }))
  }, [episodeFilters, hiddenGroupFilterKey, hiddenGroups, requestHiddenEpisodeCursor])

  const updateEpisode = useCallback(async (id: string, input: JournalEpisodeUpdate) => {
    if (pendingEpisodeIds.has(id)) return false
    const previous = findEpisode(id, episodeResult.page, activeHiddenGroups)
    setEpisodeMutationFeedback(null)
    setPendingEpisodeIds((current) => new Set(current).add(id))
    patchEpisodeState(id, input, setEpisodeResult, setHiddenGroups)
    try {
      const result = await tradingJournalClient.updateEpisode(id, input)
      const next = { important: result.important, hidden: result.hidden }
      patchEpisodeState(id, next, setEpisodeResult, setHiddenGroups, episodeFilters)
      setEpisodeMutationFeedback('success')
      setEpisodeReloadKey((value) => value + 1)
      await refreshLoadedHiddenGroups()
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
  }, [activeHiddenGroups, episodeFilters, episodeResult.page, pendingEpisodeIds, refreshLoadedHiddenGroups])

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
    hiddenGroups: activeHiddenGroups,
    ledger,
    ledgerStatus,
    reload: () => {
      setConnectionStatus('loading')
      setReloadKey((value) => value + 1)
    },
    loadHiddenGroup,
    pendingEpisodeIds,
    previousEpisodes,
    previousEpisodesStatus,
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
  setHiddenGroups((current) => Object.fromEntries(Object.entries(current).map(([key, result]) => [key, result.collection ? {
    ...result,
    collection: {
      ...result.collection,
      items: result.collection.items.map((item) => item.id === id ? { ...item, ...patch } : item),
    },
  } : result])))
}

function findEpisode(
  id: string,
  page: JournalPage<JournalEpisode> | null,
  hiddenGroups: Record<string, JournalHiddenGroupResult>,
) {
  const episode = page?.items.find((item) => item.id === id)
    ?? Object.values(hiddenGroups).flatMap((result) => result.collection?.items ?? []).find((item) => item.id === id)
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

function uniqueEpisodes(items: JournalEpisode[]) {
  return Array.from(new Map(items.map((item) => [item.id, item])).values())
}

function beginHiddenGroupRequest(versions: Map<string, number>, key: string) {
  const version = (versions.get(key) ?? 0) + 1
  versions.set(key, version)
  return version
}

function readEarliestAllowedAt(error: unknown) {
  if (!(error instanceof ApiResponseError) || error.code !== 'TRADING_JOURNAL_POLICY_RANGE_EXCEEDED') return null
  const value = error.details?.earliestAllowedAt
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value !== 'string') return null
  const numeric = Number(value)
  if (Number.isFinite(numeric)) return numeric
  const parsed = Date.parse(value)
  return Number.isFinite(parsed) ? parsed : null
}
