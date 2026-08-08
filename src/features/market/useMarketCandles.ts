import { useCallback, useEffect, useRef, useState } from 'react'
import {
  fetchLatestMarketCandles,
  fetchMarketCandles,
  type MarketCandle,
  type MarketListing,
  type MarketTimeframe,
} from '../../lib/api/marketData'
import { getTimeframeStepSeconds } from './marketTimeframes'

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

type LoadedCandleRange = {
  endTime: number
  startTime: number
}

type UseMarketCandlesOptions = {
  chartTargetRange: ChartTargetRange | null
  limit: number
  selectedListing: MarketListing | null
  timeframe: MarketTimeframe
}

export function useMarketCandles({
  chartTargetRange,
  limit,
  selectedListing,
  timeframe,
}: UseMarketCandlesOptions) {
  const [candleState, setCandleState] = useState<{
    candles: MarketCandle[]
    requestKey: string
    status: ChartStatus
  }>({
    candles: [],
    requestKey: '',
    status: 'loading',
  })
  const loadedRangeRef = useRef<LoadedCandleRange | null>(null)
  const requestedRangeKeysRef = useRef<Set<string>>(new Set())
  const isLoadingMoreBeforeRef = useRef(false)
  const isLoadingMoreAfterRef = useRef(false)
  const hasMoreBeforeRef = useRef(true)
  const hasMoreAfterRef = useRef(true)
  const activeRequestKeyRef = useRef('')
  const activeSeriesKeyRef = useRef('')
  const currentRequestKey = getInitialRequestKey(selectedListing, timeframe, limit, chartTargetRange)

  function resetLazyLoadingState() {
    loadedRangeRef.current = null
    requestedRangeKeysRef.current.clear()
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

    const candleRequest = isChartTargetActive
      ? fetchMarketCandles({
          endTime: chartTargetRange.endTime,
          listingId: selectedListing.id,
          startTime: chartTargetRange.startTime,
          timeframe,
        }, {
          signal: abortController.signal,
        })
      : fetchLatestMarketCandles({
          limit,
          listingId: selectedListing.id,
          timeframe,
        }, {
          signal: abortController.signal,
        })

    candleRequest
      .then((response) => {
        if (!isMounted || activeRequestKeyRef.current !== currentRequestKey) {
          return
        }

        const nextCandles = sortCandles(response.candles)
        loadedRangeRef.current = getLoadedCandleRange(nextCandles)
        setCandleState({
          candles: nextCandles,
          requestKey: currentRequestKey,
          status: nextCandles.length > 0 ? 'success' : 'empty',
        })
      })
      .catch(() => {
        if (!isMounted || activeRequestKeyRef.current !== currentRequestKey) {
          return
        }

        setCandleState({
          candles: [],
          requestKey: currentRequestKey,
          status: 'error',
        })
      })

    return () => {
      isMounted = false
      abortController.abort()
    }
  }, [chartTargetRange, currentRequestKey, limit, selectedListing, timeframe])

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
      const startTime =
        direction === 'before'
          ? loadedRange.startTime - stepSeconds * limit
          : loadedRange.endTime + stepSeconds
      const endTime =
        direction === 'before'
          ? loadedRange.startTime - stepSeconds
          : loadedRange.endTime + stepSeconds * limit
      const seriesKey = `${selectedListing.id}:${timeframe}`
      const requestKey = `${selectedListing.id}:${timeframe}:${startTime}:${endTime}`

      if (requestedRangeKeysRef.current.has(requestKey)) {
        markDirectionLoading(direction, false)
        return
      }

      requestedRangeKeysRef.current.add(requestKey)

      fetchMarketCandles({
        endTime,
        listingId: selectedListing.id,
        startTime,
        timeframe,
      })
        .then((response) => {
          if (
            activeSeriesKeyRef.current !== seriesKey ||
            activeRequestKeyRef.current !== currentRequestKey
          ) {
            return
          }

          const nextCandles = sortCandles(response.candles)

          if (nextCandles.length === 0) {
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

            const mergedCandles = mergeCandles(current.candles, nextCandles)
            loadedRangeRef.current = getLoadedCandleRange(mergedCandles)
            return {
              ...current,
              candles: mergedCandles,
            }
          })
        })
        .catch(() => {
          if (activeRequestKeyRef.current === currentRequestKey) {
            requestedRangeKeysRef.current.delete(requestKey)
          }
        })
        .finally(() => {
          if (activeRequestKeyRef.current === currentRequestKey) {
            markDirectionLoading(direction, false)
          }
        })
    },
    [candleState.requestKey, candleState.status, currentRequestKey, limit, selectedListing, timeframe],
  )

  const handleLoadMoreBefore = useCallback(() => {
    loadMoreCandles('before')
  }, [loadMoreCandles])

  const handleLoadMoreAfter = useCallback(() => {
    loadMoreCandles('after')
  }, [loadMoreCandles])

  return {
    candles: selectedListing && candleState.requestKey === currentRequestKey ? candleState.candles : [],
    handleLoadMoreAfter,
    handleLoadMoreBefore,
    status: selectedListing && candleState.requestKey === currentRequestKey ? candleState.status : selectedListing ? 'loading' : 'empty',
  }
}

function getInitialRequestKey(
  selectedListing: MarketListing | null,
  timeframe: MarketTimeframe,
  limit: number,
  chartTargetRange: ChartTargetRange | null,
) {
  if (!selectedListing) {
    return ''
  }

  if (
    chartTargetRange &&
    chartTargetRange.listingId === selectedListing.id &&
    chartTargetRange.timeframe === timeframe
  ) {
    return `${selectedListing.id}:${timeframe}:${chartTargetRange.startTime}:${chartTargetRange.endTime}`
  }

  return `${selectedListing.id}:${timeframe}:latest:${limit}`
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
