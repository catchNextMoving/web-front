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

export const maximumRetainedMarketCandleCount = 1_000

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
  requestKey: string
}

type LoadedCandleRange = {
  endTime: number
  startTime: number
}

type UseMarketCandlesOptions = {
  chartTargetRange: ChartTargetRange | null
  limit: number
  maximumRetainedCandleCount?: number
  selectedListing: MarketListing | null
  timeframe: MarketTimeframe
  warmupCandleCount?: number
}

export function useMarketCandles({
  chartTargetRange,
  limit,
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
  const loadedRangeRef = useRef<LoadedCandleRange | null>(null)
  const inFlightRangeKeysRef = useRef<Set<string>>(new Set())
  const isLoadingMoreBeforeRef = useRef(false)
  const isLoadingMoreAfterRef = useRef(false)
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
    maximumRetainedCandleCount,
  )

  function resetLazyLoadingState() {
    loadedRangeRef.current = null
    inFlightRangeKeysRef.current.clear()
    isLoadingMoreBeforeRef.current = false
    isLoadingMoreAfterRef.current = false
    hasMoreBeforeRef.current = true
    hasMoreAfterRef.current = true
  }

  function markDirectionLoading(direction: LoadDirection, isLoading: boolean) {
    if (direction === 'before') {
      isLoadingMoreBeforeRef.current = isLoading
    } else {
      isLoadingMoreAfterRef.current = isLoading
    }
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

        loadedRangeRef.current = getLoadedCandleRange(displayCandles)
        setCandleState({
          candles: displayCandles,
          indicatorCandles: selectIndicatorCalculationCandles(
            calculationCandles,
            displayCandles,
            warmupCandleCount,
          ),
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
    maximumRetainedCandleCount,
    selectedListing,
    timeframe,
    warmupCandleCount,
  ])

  const loadMoreCandles = useCallback(
    (direction: LoadDirection) => {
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

      if (direction === 'before') {
        if (isLoadingMoreBeforeRef.current || !hasMoreBeforeRef.current) {
          return
        }
        isLoadingMoreBeforeRef.current = true
      } else {
        if (isLoadingMoreAfterRef.current || !hasMoreAfterRef.current) {
          return
        }
        isLoadingMoreAfterRef.current = true
      }

      const stepSeconds = getTimeframeStepSeconds(timeframe)
      const startTime = loadedRange.endTime + stepSeconds
      const endTime = loadedRange.endTime + stepSeconds * limit
      const seriesKey = `${selectedListing.id}:${timeframe}`
      const requestKey = direction === 'before'
        ? `${selectedListing.id}:${timeframe}:before:${loadedRange.startTime}:${limit}:${warmupCandleCount}`
        : `${selectedListing.id}:${timeframe}:${startTime}:${endTime}`

      if (inFlightRangeKeysRef.current.has(requestKey)) {
        markDirectionLoading(direction, false)
        return
      }

      inFlightRangeKeysRef.current.add(requestKey)
      setLoadMoreError(null)

      const candleRequest = direction === 'before'
        ? fetchLatestMarketCandles({
            endTime: loadedRange.startTime - stepSeconds,
            limit: limit + warmupCandleCount,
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
            ? selectLatestDisplayCandles(nextCandles, limit)
            : nextCandles

          if (nextDisplayCandles.length === 0) {
            if (direction === 'before') {
              hasMoreBeforeRef.current = false
            } else {
              hasMoreAfterRef.current = false
            }
            return
          }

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
            const mergedCalculationCandles = mergeCandles(current.indicatorCandles, nextCandles)

            if (candleWindow.trimmedBefore) {
              hasMoreBeforeRef.current = true
            }
            if (candleWindow.trimmedAfter) {
              hasMoreAfterRef.current = true
            }

            loadedRangeRef.current = getLoadedCandleRange(candleWindow.candles)
            return {
              ...current,
              candles: candleWindow.candles,
              indicatorCandles: selectIndicatorCalculationCandles(
                mergedCalculationCandles,
                candleWindow.candles,
                warmupCandleCount,
              ),
            }
          })
        })
        .catch(() => {
          if (activeRequestKeyRef.current === currentRequestKey) {
            setLoadMoreError({ direction, requestKey: currentRequestKey })
          }
        })
        .finally(() => {
          if (activeRequestKeyRef.current === currentRequestKey) {
            inFlightRangeKeysRef.current.delete(requestKey)
            markDirectionLoading(direction, false)
          }
        })
    },
    [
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

  const handleLoadMoreBefore = useCallback(() => {
    loadMoreCandles('before')
  }, [loadMoreCandles])

  const handleLoadMoreAfter = useCallback(() => {
    loadMoreCandles('after')
  }, [loadMoreCandles])

  const activeLoadMoreErrorDirection = loadMoreError?.requestKey === currentRequestKey
    ? loadMoreError.direction
    : null
  const retryLoadMore = useCallback(() => {
    if (activeLoadMoreErrorDirection) {
      loadMoreCandles(activeLoadMoreErrorDirection)
    }
  }, [activeLoadMoreErrorDirection, loadMoreCandles])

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
    return `${selectedListing.id}:${timeframe}:${chartTargetRange.startTime}:${chartTargetRange.endTime}:warmup:${warmupCandleCount}:retained:${maximumRetainedCandleCount}`
  }

  return `${selectedListing.id}:${timeframe}:latest:${limit}:warmup:${warmupCandleCount}:retained:${maximumRetainedCandleCount}`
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
