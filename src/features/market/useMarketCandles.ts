import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchLatestMarketCandles,
  fetchMarketCandles,
  type MarketCandle,
  type MarketListing,
  type MarketTimeframe,
} from '../../lib/api/marketData'
import { getTimeframeStepSeconds } from './marketTimeframes'
import {
  selectIndicatorCalculationCandles,
  selectLatestDisplayCandles,
  selectRangeDisplayCandles,
  selectSlidingCandleWindow,
} from './marketCandleWindow'
import {
  selectCachedMarketCandleBatch,
  updateMarketCandleCache,
} from './marketCandleCache'

export const maximumMarketCandleRequestCount = 1_000
export const maximumRetainedMarketCandleCount = 5_000
export const maximumCachedMarketCandleCount = 5_000

export type ChartStatus = 'empty' | 'error' | 'loading' | 'success'

export type ChartTargetRange = {
  endTime: number
  highlightEndTime?: number
  highlightStartTime?: number
  listingId: string
  startTime: number
  timeframe: MarketTimeframe
}

type LoadDirection = 'after' | 'before'

type LoadMoreError = {
  direction: LoadDirection
  minimumCandleCount: number
  requestKey: string
}

type LoadedCandleRange = {
  endTime: number
  startTime: number
}

type UseMarketCandlesOptions = {
  chartTargetRange: ChartTargetRange | null
  limit: number
  maximumCachedCandleCount?: number
  maximumRetainedCandleCount?: number
  selectedListing: MarketListing | null
  timeframe: MarketTimeframe
  warmupCandleCount?: number
}

export function useMarketCandles({
  chartTargetRange,
  limit,
  maximumCachedCandleCount = maximumCachedMarketCandleCount,
  maximumRetainedCandleCount = maximumRetainedMarketCandleCount,
  selectedListing,
  timeframe,
  warmupCandleCount = 0,
}: UseMarketCandlesOptions) {
  const [candleState, setCandleState] = useState<{
    candles: MarketCandle[]
    indicatorCandles: MarketCandle[]
    requestKey: string
    status: ChartStatus
  }>({
    candles: [],
    indicatorCandles: [],
    requestKey: '',
    status: 'loading',
  })
  const [loadMoreError, setLoadMoreError] = useState<LoadMoreError | null>(null)
  const cachedCandlesRef = useRef<MarketCandle[]>([])
  const lastCacheApplicationKeyRef = useRef('')
  const loadedRangeRef = useRef<LoadedCandleRange | null>(null)
  const inFlightRangeKeysRef = useRef<Set<string>>(new Set())
  const loadingDirectionRef = useRef<LoadDirection | null>(null)
  const hasMoreBeforeRef = useRef(true)
  const hasMoreAfterRef = useRef(true)
  const activeRequestKeyRef = useRef('')
  const activeSeriesKeyRef = useRef('')
  const currentRequestKey = getInitialRequestKey(
    selectedListing,
    timeframe,
    limit,
    chartTargetRange,
    warmupCandleCount,
    maximumCachedCandleCount,
    maximumRetainedCandleCount,
  )

  function resetLazyLoadingState() {
    loadedRangeRef.current = null
    cachedCandlesRef.current = []
    lastCacheApplicationKeyRef.current = ''
    inFlightRangeKeysRef.current.clear()
    loadingDirectionRef.current = null
    hasMoreBeforeRef.current = true
    hasMoreAfterRef.current = true
  }

  useEffect(() => {
    let isMounted = true
    const abortController = new AbortController()

    if (!selectedListing) {
      resetLazyLoadingState()
      return
    }

    const isChartTargetActive =
      chartTargetRange &&
      chartTargetRange.listingId === selectedListing.id &&
      chartTargetRange.timeframe === timeframe

    activeSeriesKeyRef.current = `${selectedListing.id}:${timeframe}`
    activeRequestKeyRef.current = currentRequestKey
    resetLazyLoadingState()

    const stepSeconds = getTimeframeStepSeconds(timeframe)
    const candleRequest = isChartTargetActive
      ? Promise.all([
          fetchMarketCandles({
            endTime: chartTargetRange.endTime,
            listingId: selectedListing.id,
            startTime: chartTargetRange.startTime,
            timeframe,
          }, {
            signal: abortController.signal,
          }),
          fetchLatestMarketCandles({
            endTime: chartTargetRange.startTime - stepSeconds,
            limit: warmupCandleCount,
            listingId: selectedListing.id,
            timeframe,
          }, {
            signal: abortController.signal,
          }),
        ]).then(([rangeResponse, warmupResponse]) => ({
          calculationCandles: mergeCandles(warmupResponse.candles, rangeResponse.candles),
          displayCandles: selectSlidingCandleWindow(
            selectRangeDisplayCandles(
              sortCandles(rangeResponse.candles),
              chartTargetRange.startTime,
              chartTargetRange.endTime,
            ),
            maximumRetainedCandleCount,
            'after',
          ).candles,
        }))
      : fetchLatestMarketCandles({
          limit: limit + warmupCandleCount,
          listingId: selectedListing.id,
          timeframe,
        }, {
          signal: abortController.signal,
        }).then((response) => ({
          calculationCandles: sortCandles(response.candles),
          displayCandles: selectSlidingCandleWindow(
            selectLatestDisplayCandles(sortCandles(response.candles), limit),
            maximumRetainedCandleCount,
            'after',
          ).candles,
        }))

    candleRequest
      .then(({ calculationCandles, displayCandles }) => {
        if (!isMounted || activeRequestKeyRef.current !== currentRequestKey) {
          return
        }

        const indicatorCandles = selectIndicatorCalculationCandles(
          calculationCandles,
          displayCandles,
          warmupCandleCount,
        )
        loadedRangeRef.current = getLoadedCandleRange(displayCandles)
        cachedCandlesRef.current = updateMarketCandleCache({
          activeCandles: displayCandles,
          cachedCandles: [],
          calculationCandles,
          maximumCachedCandleCount,
        })
        setCandleState({
          candles: displayCandles,
          indicatorCandles,
          requestKey: currentRequestKey,
          status: displayCandles.length > 0 ? 'success' : 'empty',
        })
      })
      .catch(() => {
        if (!isMounted || activeRequestKeyRef.current !== currentRequestKey) {
          return
        }

        setCandleState({
          candles: [],
          indicatorCandles: [],
          requestKey: currentRequestKey,
          status: 'error',
        })
      })

    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [
    chartTargetRange,
    currentRequestKey,
    limit,
    maximumCachedCandleCount,
    maximumRetainedCandleCount,
    selectedListing,
    timeframe,
    warmupCandleCount,
  ])

  const applyLoadedCandleBatch = useCallback((
    direction: LoadDirection,
    nextDisplayCandles: MarketCandle[],
    nextCalculationCandles: MarketCandle[],
  ) => {
    setCandleState((current) => {
      if (current.requestKey !== currentRequestKey) {
        return current
      }

      const mergedCandles = mergeCandles(current.candles, nextDisplayCandles)
      const candleWindow = selectSlidingCandleWindow(
        mergedCandles,
        maximumRetainedCandleCount,
        direction,
      )
      const mergedCalculationCandles = mergeCandles(
        current.indicatorCandles,
        nextCalculationCandles,
      )
      const indicatorCandles = selectIndicatorCalculationCandles(
        mergedCalculationCandles,
        candleWindow.candles,
        warmupCandleCount,
      )

      if (candleWindow.trimmedBefore) {
        hasMoreBeforeRef.current = true
      }
      if (candleWindow.trimmedAfter) {
        hasMoreAfterRef.current = true
      }

      cachedCandlesRef.current = updateMarketCandleCache({
        activeCandles: candleWindow.candles,
        cachedCandles: cachedCandlesRef.current,
        calculationCandles: mergedCalculationCandles,
        maximumCachedCandleCount,
      })
      loadedRangeRef.current = getLoadedCandleRange(candleWindow.candles)
      return {
        ...current,
        candles: candleWindow.candles,
        indicatorCandles,
      }
    })
  }, [
    currentRequestKey,
    maximumCachedCandleCount,
    maximumRetainedCandleCount,
    warmupCandleCount,
  ])

  const loadMoreCandles = useCallback(
    (direction: LoadDirection, minimumCandleCount = limit) => {
      if (
        !selectedListing ||
        candleState.requestKey !== currentRequestKey ||
        candleState.status !== 'success'
      ) {
        return
      }

      const loadedRange = loadedRangeRef.current

      if (!loadedRange) {
        return
      }

      if (
        loadingDirectionRef.current !== null ||
        (direction === 'before' ? !hasMoreBeforeRef.current : !hasMoreAfterRef.current)
      ) {
        return
      }

      const normalizedMinimumCandleCount = Number.isFinite(minimumCandleCount)
        ? Math.max(0, Math.ceil(minimumCandleCount))
        : limit
      const requestedCandleCount = Math.min(
        maximumMarketCandleRequestCount,
        maximumRetainedCandleCount,
        Math.max(limit, normalizedMinimumCandleCount),
      )
      const cachedBatch = selectCachedMarketCandleBatch({
        cachedCandles: cachedCandlesRef.current,
        direction,
        loadedRange,
        requestedCandleCount,
        warmupCandleCount,
      })

      if (cachedBatch) {
        const cacheApplicationKey = [
          direction,
          loadedRange.startTime,
          loadedRange.endTime,
          requestedCandleCount,
        ].join(':')
        if (lastCacheApplicationKeyRef.current === cacheApplicationKey) return

        lastCacheApplicationKeyRef.current = cacheApplicationKey
        setLoadMoreError(null)
        applyLoadedCandleBatch(
          direction,
          cachedBatch.displayCandles,
          cachedBatch.calculationCandles,
        )
        return
      }

      loadingDirectionRef.current = direction
      const stepSeconds = getTimeframeStepSeconds(timeframe)
      const startTime = loadedRange.endTime + stepSeconds
      const endTime = loadedRange.endTime + stepSeconds * requestedCandleCount
      const seriesKey = `${selectedListing.id}:${timeframe}`
      const requestKey = direction === 'before'
        ? `${selectedListing.id}:${timeframe}:before:${loadedRange.startTime}:${requestedCandleCount}:${warmupCandleCount}`
        : `${selectedListing.id}:${timeframe}:${startTime}:${endTime}`

      if (inFlightRangeKeysRef.current.has(requestKey)) {
        loadingDirectionRef.current = null
        return
      }

      inFlightRangeKeysRef.current.add(requestKey)
      setLoadMoreError(null)

      const candleRequest = direction === 'before'
        ? fetchLatestMarketCandles({
            endTime: loadedRange.startTime - stepSeconds,
            limit: Math.min(
              maximumMarketCandleRequestCount,
              requestedCandleCount + warmupCandleCount,
            ),
            listingId: selectedListing.id,
            timeframe,
          })
        : fetchMarketCandles({
            endTime,
            listingId: selectedListing.id,
            startTime,
            timeframe,
          })

      candleRequest
        .then((response) => {
          if (
            activeSeriesKeyRef.current !== seriesKey ||
            activeRequestKeyRef.current !== currentRequestKey
          ) {
            return
          }

          const nextCandles = sortCandles(response.candles)
          const nextDisplayCandles = direction === 'before'
            ? selectLatestDisplayCandles(nextCandles, requestedCandleCount)
            : nextCandles

          const madeProgress = direction === 'before'
            ? (nextDisplayCandles[0]?.time ?? loadedRange.startTime) < loadedRange.startTime
            : (nextDisplayCandles[nextDisplayCandles.length - 1]?.time ?? loadedRange.endTime) > loadedRange.endTime

          if (nextDisplayCandles.length === 0 || !madeProgress) {
            if (direction === 'before') {
              hasMoreBeforeRef.current = false
            } else {
              hasMoreAfterRef.current = false
            }
            return
          }

          applyLoadedCandleBatch(direction, nextDisplayCandles, nextCandles)
        })
        .catch(() => {
          if (activeRequestKeyRef.current === currentRequestKey) {
            setLoadMoreError({
              direction,
              minimumCandleCount: requestedCandleCount,
              requestKey: currentRequestKey,
            })
          }
        })
        .finally(() => {
          if (activeRequestKeyRef.current === currentRequestKey) {
            inFlightRangeKeysRef.current.delete(requestKey)
            loadingDirectionRef.current = null
          }
        })
    },
    [
      applyLoadedCandleBatch,
      candleState.requestKey,
      candleState.status,
      currentRequestKey,
      limit,
      maximumRetainedCandleCount,
      selectedListing,
      timeframe,
      warmupCandleCount,
    ],
  )

  const handleLoadMoreBefore = useCallback((minimumCandleCount?: number) => {
    loadMoreCandles('before', minimumCandleCount)
  }, [loadMoreCandles])

  const handleLoadMoreAfter = useCallback((minimumCandleCount?: number) => {
    loadMoreCandles('after', minimumCandleCount)
  }, [loadMoreCandles])

  const activeLoadMoreErrorDirection = loadMoreError?.requestKey === currentRequestKey
    ? loadMoreError.direction
    : null
  const retryLoadMore = useCallback(() => {
    if (activeLoadMoreErrorDirection) {
      loadMoreCandles(
        activeLoadMoreErrorDirection,
        loadMoreError?.minimumCandleCount,
      )
    }
  }, [activeLoadMoreErrorDirection, loadMoreCandles, loadMoreError?.minimumCandleCount])

  return {
    candles: selectedListing && candleState.requestKey === currentRequestKey ? candleState.candles : [],
    indicatorCandles: selectedListing && candleState.requestKey === currentRequestKey
      ? candleState.indicatorCandles
      : [],
    handleLoadMoreAfter,
    handleLoadMoreBefore,
    loadMoreErrorDirection: activeLoadMoreErrorDirection,
    retryLoadMore,
    status: selectedListing && candleState.requestKey === currentRequestKey ? candleState.status : selectedListing ? 'loading' : 'empty',
  }
}

function getInitialRequestKey(
  selectedListing: MarketListing | null,
  timeframe: MarketTimeframe,
  limit: number,
  chartTargetRange: ChartTargetRange | null,
  warmupCandleCount: number,
  maximumCachedCandleCount: number,
  maximumRetainedCandleCount: number,
) {
  if (!selectedListing) {
    return ''
  }

  if (
    chartTargetRange &&
    chartTargetRange.listingId === selectedListing.id &&
    chartTargetRange.timeframe === timeframe
  ) {
    return `${selectedListing.id}:${timeframe}:${chartTargetRange.startTime}:${chartTargetRange.endTime}:warmup:${warmupCandleCount}:cached:${maximumCachedCandleCount}:retained:${maximumRetainedCandleCount}`
  }

  return `${selectedListing.id}:${timeframe}:latest:${limit}:warmup:${warmupCandleCount}:cached:${maximumCachedCandleCount}:retained:${maximumRetainedCandleCount}`
}

function getLoadedCandleRange(candles: MarketCandle[]): LoadedCandleRange | null {
  if (candles.length === 0) {
    return null
  }

  return {
    endTime: candles[candles.length - 1].time,
    startTime: candles[0].time,
  }
}

function mergeCandles(currentCandles: MarketCandle[], nextCandles: MarketCandle[]) {
  const candlesByTime = new Map<number, MarketCandle>()

  currentCandles.forEach((candle) => {
    candlesByTime.set(candle.time, candle)
  })
  nextCandles.forEach((candle) => {
    candlesByTime.set(candle.time, candle)
  })

  return sortCandles(Array.from(candlesByTime.values()))
}

function sortCandles(candles: MarketCandle[]) {
  return [...candles].sort((a, b) => a.time - b.time)
}
