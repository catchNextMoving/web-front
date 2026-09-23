import { useCallback, useEffect, useMemo, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ApiResponseError } from '../../../shared/api/request.ts'
import { tradingJournalClient } from '../api/client.ts'
import type {
  JournalEpisode, JournalEpisodeFilters, JournalEpisodeUpdate, JournalHiddenEpisodeCounts, JournalPage,
} from '../api/tradingJournal.ts'
import {
  isJournalAbort, journalRequestKey, type JournalEpisodeMutationFeedback,
  type JournalHiddenGroupResult, type JournalLoadStatus,
} from './journalOverviewTypes.ts'

const policyCutoffSafetyMarginMs = 5_000

export function useJournalEpisodeHistory(
  episodeFilters: JournalEpisodeFilters,
  groupTimeZone: string,
  reloadKey: number,
  enabled: boolean,
) {
  const [episodeReloadKey, setEpisodeReloadKey] = useState(0)
  const [pendingEpisodeIds, setPendingEpisodeIds] = useState<Set<string>>(() => new Set())
  const pendingEpisodeIdsRef = useRef(new Set<string>())
  const [episodeMutationFeedback, setEpisodeMutationFeedback] = useState<JournalEpisodeMutationFeedback>(null)
  const [hiddenGroups, setHiddenGroups] = useState<Record<string, JournalHiddenGroupResult>>({})
  const hiddenGroupRequestVersions = useRef(new Map<string, number>())
  const latestEpisodeFilters = useRef(episodeFilters)

  const hiddenCountFilters = useMemo(() => ({
    fromEpochMs: episodeFilters.fromEpochMs,
    groupTimeZone,
    important: episodeFilters.important,
    outcome: episodeFilters.outcome,
    positionSide: episodeFilters.positionSide,
    symbol: episodeFilters.symbol,
    toEpochMs: episodeFilters.toEpochMs,
  }), [episodeFilters, groupTimeZone])
  const episodeRequestKey = journalRequestKey(`${reloadKey}:${episodeReloadKey}`, episodeFilters)
  const previousEpisodeFilters = useMemo(() => episodeFilters.page > 1 && episodeFilters.visibility !== 'HIDDEN'
    ? { ...episodeFilters, page: episodeFilters.page - 1 }
    : null, [episodeFilters])
  const previousEpisodeRequestKey = previousEpisodeFilters
    ? journalRequestKey(`${reloadKey}:${episodeReloadKey}`, previousEpisodeFilters)
    : ''
  const hiddenCountRequestKey = journalRequestKey(`${reloadKey}:${episodeReloadKey}`, hiddenCountFilters)
  const hiddenGroupFilterKey = journalRequestKey(0, { ...hiddenCountFilters, includePreview: episodeFilters.includePreview })
  const [episodeResult, setEpisodeResult] = useState<{
    key: string; page: JournalPage<JournalEpisode> | null; status: JournalLoadStatus
  }>({ key: '', page: null, status: 'loading' })
  const [previousEpisodeResult, setPreviousEpisodeResult] = useState<{
    items: JournalEpisode[] | null; key: string; status: JournalLoadStatus
  }>({ items: null, key: '', status: 'empty' })
  const [hiddenCountResult, setHiddenCountResult] = useState<{
    counts: JournalHiddenEpisodeCounts | null; key: string; status: JournalLoadStatus
  }>({ counts: null, key: '', status: 'loading' })
  const episodes = episodeResult.key === episodeRequestKey ? episodeResult.page : null
  const contentStatus = episodeResult.key === episodeRequestKey ? episodeResult.status : 'loading'
  const previousEpisodes = previousEpisodeResult.key === previousEpisodeRequestKey ? previousEpisodeResult.items : null
  const previousEpisodesStatus = previousEpisodeResult.key === previousEpisodeRequestKey ? previousEpisodeResult.status : 'loading'
  const hiddenCounts = hiddenCountResult.key === hiddenCountRequestKey ? hiddenCountResult.counts : null
  const hiddenCountsStatus = episodeFilters.visibility === 'HIDDEN' ? 'empty'
    : hiddenCountResult.key === hiddenCountRequestKey ? hiddenCountResult.status : 'loading'
  const activeHiddenGroups = useMemo(() => Object.fromEntries(Object.entries(hiddenGroups)
    .filter(([key]) => key.startsWith(`${hiddenGroupFilterKey}:`))), [hiddenGroupFilterKey, hiddenGroups])

  useEffect(() => { latestEpisodeFilters.current = episodeFilters }, [episodeFilters])

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void tradingJournalClient.getEpisodes(episodeFilters, controller.signal).then((page) => {
      if (!controller.signal.aborted) setEpisodeResult({
        key: episodeRequestKey, page, status: page.items.length ? 'success' : 'empty',
      })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setEpisodeResult({ key: episodeRequestKey, page: null, status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, episodeFilters, episodeRequestKey])

  useEffect(() => {
    if (!enabled || !previousEpisodeFilters) return
    const controller = new AbortController()
    void tradingJournalClient.getEpisodes(previousEpisodeFilters, controller.signal).then((page) => {
      if (!controller.signal.aborted) setPreviousEpisodeResult({
        items: page.items, key: previousEpisodeRequestKey, status: page.items.length ? 'success' : 'empty',
      })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setPreviousEpisodeResult({ items: null, key: previousEpisodeRequestKey, status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, previousEpisodeFilters, previousEpisodeRequestKey])

  useEffect(() => {
    if (!enabled || episodeFilters.visibility === 'HIDDEN') return
    const controller = new AbortController()
    void tradingJournalClient.getHiddenEpisodeCounts(hiddenCountFilters, controller.signal).then((counts) => {
      if (!controller.signal.aborted) setHiddenCountResult({ counts, key: hiddenCountRequestKey, status: 'success' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setHiddenCountResult({ counts: null, key: hiddenCountRequestKey, status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, episodeFilters.visibility, hiddenCountFilters, hiddenCountRequestKey])

  const requestHiddenEpisodeCursor = useCallback(async (
    range: { fromEpochMs: number; toEpochMs: number },
    cursor?: string,
  ) => {
    const request = (requestRange: { fromEpochMs: number; toEpochMs: number }) => tradingJournalClient.getEpisodeCursor({
      cursor,
      fromEpochMs: requestRange.fromEpochMs,
      important: episodeFilters.important,
      includePreview: episodeFilters.includePreview,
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
    const prefix = `${hiddenGroupFilterKey}:`
    hiddenGroupRequestVersions.current = new Map([...hiddenGroupRequestVersions.current]
      .filter(([groupKey]) => groupKey.startsWith(prefix)))
    const requestVersion = beginHiddenGroupRequest(hiddenGroupRequestVersions.current, key)
    setHiddenGroups((current) => {
      const active = Object.fromEntries(Object.entries(current).filter(([groupKey]) => groupKey.startsWith(prefix)))
      return { ...active, [key]: { collection: active[key]?.collection ?? null, range, status: 'loading' } }
    })
    try {
      const { collection: nextPage, range: requestedRange } = await requestHiddenEpisodeCursor({
        fromEpochMs: Math.max(range.fromEpochMs, episodeFilters.fromEpochMs ?? range.fromEpochMs),
        toEpochMs: Math.min(range.toEpochMs, episodeFilters.toEpochMs ?? range.toEpochMs),
      }, cursor)
      if (hiddenGroupRequestVersions.current.get(key) !== requestVersion) return
      setHiddenGroups((current) => {
        const previous = current[key]?.collection
        const items = cursor && previous ? uniqueEpisodes([...previous.items, ...nextPage.items]) : nextPage.items
        return {
          ...current,
          [key]: {
            collection: { ...nextPage, items }, range: requestedRange,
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
  }, [episodeFilters, hiddenGroupFilterKey, requestHiddenEpisodeCursor])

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
          collection, range, status: collection.items.length ? 'success' : 'empty',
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
    if (pendingEpisodeIdsRef.current.has(id)) return false
    pendingEpisodeIdsRef.current.add(id)
    setPendingEpisodeIds(new Set(pendingEpisodeIdsRef.current))
    const previous = findEpisode(id, episodeResult.page, activeHiddenGroups)
    setEpisodeMutationFeedback(null)
    patchEpisodeState(id, input, setEpisodeResult, setHiddenGroups)
    try {
      const result = await tradingJournalClient.updateEpisode(id, input)
      patchEpisodeState(id, { important: result.important, hidden: result.hidden },
        setEpisodeResult, setHiddenGroups, latestEpisodeFilters.current)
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
      pendingEpisodeIdsRef.current.delete(id)
      setPendingEpisodeIds(new Set(pendingEpisodeIdsRef.current))
    }
  }, [activeHiddenGroups, episodeResult.page, refreshLoadedHiddenGroups])

  return {
    contentStatus,
    episodes,
    episodeMutationFeedback,
    hiddenCounts,
    hiddenCountsStatus,
    hiddenGroupScopeKey: hiddenGroupFilterKey,
    hiddenGroups: activeHiddenGroups,
    loadHiddenGroup,
    pendingEpisodeIds,
    previousEpisodes,
    previousEpisodesStatus,
    reloadEpisodes: () => setEpisodeReloadKey((value) => value + 1),
    updateEpisode,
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
