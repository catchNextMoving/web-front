// @vitest-environment jsdom

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { MarketCandle, MarketCandleResponse, MarketListing } from '../../src/modules/market/api/marketData.ts'

const apiMocks = vi.hoisted(() => ({
  fetchLatestMarketCandles: vi.fn(),
  fetchMarketCandles: vi.fn(),
}))

vi.mock('../../src/modules/market/api/marketData.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/modules/market/api/marketData.ts')>(),
  fetchLatestMarketCandles: apiMocks.fetchLatestMarketCandles,
  fetchMarketCandles: apiMocks.fetchMarketCandles,
}))

import { useMarketCandles } from '../../src/modules/market/model/useMarketCandles.ts'
import { updateMarketCandleCache } from '../../src/modules/market/model/marketCandleCache.ts'

afterEach(() => vi.clearAllMocks())

describe('market candle pagination', () => {
  test('bounds inactive candle cache and retains candles nearest to the active window', () => {
    const cachedCandles = updateMarketCandleCache({
      activeCandles: [candle(10), candle(11), candle(12)],
      cachedCandles: [],
      calculationCandles: Array.from({ length: 21 }, (_, index) => candle(index + 1)),
      maximumCachedCandleCount: 5,
    })

    expect(cachedCandles.map((item) => item.time)).toEqual([7, 8, 9, 13, 14])
  })

  test('failed historical loading exposes a retry and merges the successful retry', async () => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candle(3), candle(4), candle(5)]))
      .mockRejectedValueOnce(new Error('temporary failure'))
      .mockResolvedValueOnce(response([candle(1), candle(2)]))

    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null,
      limit: 3,
      selectedListing: listing,
      timeframe: '1h',
      warmupCandleCount: 0,
    }))

    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.candles.map((item) => item.time)).toEqual([3, 4, 5])

    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(result.current.loadMoreErrorDirection).toBe('before'))

    act(() => result.current.retryLoadMore())
    await waitFor(() => expect(result.current.loadMoreErrorDirection).toBeNull())
    await waitFor(() => expect(result.current.candles.map((item) => item.time)).toEqual([1, 2, 3, 4, 5]))
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenCalledTimes(3)
  })

  test('caps the calculated historical shortage at one thousand candles in one request', async () => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candle(3), candle(4), candle(5)]))
      .mockResolvedValueOnce(response([candle(1), candle(2)]))

    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null,
      limit: 3,
      selectedListing: listing,
      timeframe: '1h',
      warmupCandleCount: 0,
    }))

    await waitFor(() => expect(result.current.status).toBe('success'))
    act(() => result.current.handleLoadMoreBefore(4_000))

    await waitFor(() => expect(apiMocks.fetchLatestMarketCandles).toHaveBeenCalledTimes(2))
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenNthCalledWith(2, {
      endTime: 3 - 1,
      limit: 1_000,
      listingId: listing.id,
      timeframe: '1h',
    })
    await waitFor(() => expect(result.current.candles.map((item) => item.time)).toEqual([1, 2, 3, 4, 5]))
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenCalledTimes(2)
  })

  test('restores candles trimmed from the other edge without another network request', async () => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candleAtHour(3), candleAtHour(4), candleAtHour(5)]))
      .mockResolvedValueOnce(response([candleAtHour(0), candleAtHour(1), candleAtHour(2)]))
      .mockResolvedValueOnce(response([candleAtHour(-3), candleAtHour(-2), candleAtHour(-1)]))

    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null,
      limit: 3,
      maximumCachedCandleCount: 5,
      maximumRetainedCandleCount: 5,
      selectedListing: listing,
      timeframe: '1h',
      warmupCandleCount: 0,
    }))

    await waitFor(() => expect(result.current.status).toBe('success'))

    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([0, 1, 2, 3, 4]))

    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([-3, -2, -1, 0, 1]))

    act(() => result.current.handleLoadMoreAfter())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([0, 1, 2, 3, 4]))
    expect(apiMocks.fetchMarketCandles).not.toHaveBeenCalled()
  })

  test('clears the candle cache when the selected symbol changes', async () => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candleAtHour(3), candleAtHour(4), candleAtHour(5)]))
      .mockResolvedValueOnce(response([candleAtHour(0), candleAtHour(1), candleAtHour(2)]))
      .mockResolvedValueOnce(response([candleAtHour(10), candleAtHour(11), candleAtHour(12)]))
      .mockResolvedValueOnce(response([candleAtHour(7), candleAtHour(8), candleAtHour(9)]))

    const { result, rerender } = renderHook(
      ({ selectedListing }: { selectedListing: MarketListing }) => useMarketCandles({
        chartTargetRange: null,
        limit: 3,
        maximumCachedCandleCount: 3,
        maximumRetainedCandleCount: 3,
        selectedListing,
        timeframe: '1h',
        warmupCandleCount: 0,
      }),
      { initialProps: { selectedListing: listing } },
    )

    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([3, 4, 5]))
    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([0, 1, 2]))

    rerender({ selectedListing: secondListing })
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([10, 11, 12]))
    act(() => result.current.handleLoadMoreBefore())

    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([7, 8, 9]))
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenNthCalledWith(4, {
      endTime: 10 * 3_600 - 1,
      limit: 3,
      listingId: secondListing.id,
      timeframe: '1h',
    })
  })

  test('bounds indicator calculations to the retained window plus its required warmup', async () => {
    apiMocks.fetchLatestMarketCandles.mockResolvedValueOnce(
      response([candle(1), candle(2), candle(3), candle(4), candle(5)]),
    )
    apiMocks.fetchMarketCandles.mockResolvedValueOnce(response([candle(6), candle(7), candle(8)]))

    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null,
      limit: 3,
      maximumRetainedCandleCount: 3,
      selectedListing: listing,
      timeframe: '1h',
      warmupCandleCount: 2,
    }))

    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.candles.map((item) => item.time)).toEqual([3, 4, 5])
    expect(result.current.indicatorCandles.map((item) => item.time)).toEqual([1, 2, 3, 4, 5])

    act(() => result.current.handleLoadMoreAfter())
    await waitFor(() => expect(result.current.candles.map((item) => item.time)).toEqual([6, 7, 8]))
    expect(result.current.indicatorCandles.map((item) => item.time)).toEqual([4, 5, 6, 7, 8])
  })
})

const listing: MarketListing = {
  assetClass: 'crypto',
  baseSymbol: 'BTC',
  currency: 'USDT',
  dataProvider: 'binance',
  displayName: 'BTC/USDT Perp',
  exchange: 'BINANCE',
  id: 'binance-perp-btcusdt',
  instrumentType: 'perpetual_future',
  market: 'futures',
  marketType: 'USD_M_FUTURES',
  productForm: 'derivative',
  quoteSymbol: 'USDT',
  status: 'TRADING',
  symbol: 'BTCUSDT',
  supportedTimeframes: ['1h', '1M', '1y'],
  tradingSupported: true,
}

const secondListing: MarketListing = {
  ...listing,
  displayName: 'ETH/USDT Perp',
  id: 'binance-perp-ethusdt',
  symbol: 'ETHUSDT',
}

function candle(time: number): MarketCandle {
  return {
    close: time,
    high: time + 1,
    low: time - 1,
    open: time,
    time,
    volume: time * 10,
  }
}

function candleAtHour(hour: number) {
  return candle(hour * 3_600)
}

function candleHours(candles: MarketCandle[]) {
  return candles.map((item) => item.time / 3_600)
}

function response(candles: MarketCandle[], timeframe = '1h'): MarketCandleResponse {
  return {
    assetClass: listing.assetClass,
    candles,
    dataProvider: listing.dataProvider,
    exchange: listing.exchange,
    instrumentType: listing.instrumentType,
    listingId: listing.id,
    market: listing.market,
    symbol: listing.symbol,
    timeframe,
  }
}

describe('calendar candle loading', () => {
  const epoch = (date: string) => Date.parse(`${date}T00:00:00Z`) / 1_000

  test.each([
    ['1M', '2023-03-01', '2023-02-01', '2023-04-01'],
    ['1M', '2024-03-01', '2024-02-01', '2024-04-01'],
    ['1M', '2024-12-01', '2024-11-01', '2025-01-01'],
    ['1y', '2024-01-01', '2023-01-01', '2025-01-01'],
  ])('%s pagination at %s excludes only the loaded candle and follows UTC boundaries', async (timeframe, current, previous, next) => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candle(epoch(current))], timeframe))
      .mockResolvedValueOnce(response([candle(epoch(previous))], timeframe))
    apiMocks.fetchMarketCandles.mockResolvedValueOnce(response([candle(epoch(next))], timeframe))
    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null, limit: 1, selectedListing: listing, timeframe,
    }))
    await waitFor(() => expect(result.current.status).toBe('success'))
    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(result.current.candles).toHaveLength(2))
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenLastCalledWith({
      endTime: epoch(current) - 1, limit: 1, listingId: listing.id, timeframe,
    })
    act(() => result.current.handleLoadMoreAfter())
    await waitFor(() => expect(result.current.candles).toHaveLength(3))
    expect(apiMocks.fetchMarketCandles).toHaveBeenLastCalledWith({
      startTime: epoch(current) + 1, endTime: epoch(next), listingId: listing.id, timeframe,
    })
    expect(result.current.candles.map((item) => item.time)).toEqual([previous, current, next].map(epoch))
  })

  test.each([0, 2])('exact calendar range loads preceding indicator candles with warmup=%i', async (warmupCandleCount) => {
    const chartTargetRange = {
      startTime: epoch('2024-03-01'), endTime: epoch('2024-04-01'), listingId: listing.id, timeframe: '1M',
    }
    apiMocks.fetchMarketCandles.mockResolvedValueOnce(response([
      candle(epoch('2024-03-01')), candle(epoch('2024-04-01')),
    ], '1M'))
    if (warmupCandleCount > 0) {
      apiMocks.fetchLatestMarketCandles.mockResolvedValueOnce(response([
        candle(epoch('2024-01-01')), candle(epoch('2024-02-01')),
      ], '1M'))
    }
    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange, limit: 2, selectedListing: listing, timeframe: '1M', warmupCandleCount,
    }))
    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.candles).toHaveLength(2)
    expect(result.current.indicatorCandles).toHaveLength(2 + warmupCandleCount)
    if (warmupCandleCount > 0) {
      expect(apiMocks.fetchLatestMarketCandles).toHaveBeenCalledWith({
        endTime: epoch('2024-03-01') - 1, limit: 2, listingId: listing.id, timeframe: '1M',
      }, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    } else {
      expect(apiMocks.fetchLatestMarketCandles).not.toHaveBeenCalled()
    }
  })

  test('short yearly history is successful and empty pagination stops repeated requests', async () => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candle(epoch('2024-01-01'))], '1y'))
      .mockResolvedValueOnce(response([], '1y'))
    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null, limit: 200, selectedListing: listing, timeframe: '1y', warmupCandleCount: 200,
    }))
    await waitFor(() => expect(result.current.status).toBe('success'))
    expect(result.current.candles).toHaveLength(1)
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenCalledWith({
      limit: 400, listingId: listing.id, timeframe: '1y',
    }, expect.objectContaining({ signal: expect.any(AbortSignal) }))
    await act(async () => result.current.handleLoadMoreBefore())
    await act(async () => result.current.handleLoadMoreBefore())
    expect(apiMocks.fetchLatestMarketCandles).toHaveBeenCalledTimes(2)
    expect(result.current.status).toBe('success')
  })
})
