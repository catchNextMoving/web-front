// @vitest-environment jsdom

import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import type { MarketCandle, MarketCandleResponse, MarketListing } from '../src/lib/api/marketData.ts'

const apiMocks = vi.hoisted(() => ({
  fetchLatestMarketCandles: vi.fn(),
  fetchMarketCandles: vi.fn(),
}))

vi.mock('../src/lib/api/marketData.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../src/lib/api/marketData.ts')>(),
  fetchLatestMarketCandles: apiMocks.fetchLatestMarketCandles,
  fetchMarketCandles: apiMocks.fetchMarketCandles,
}))

import { useMarketCandles } from '../src/features/market/useMarketCandles.ts'

afterEach(() => vi.clearAllMocks())

describe('market candle pagination', () => {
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

  test('keeps a bounded bidirectional window and refetches candles trimmed from the other edge', async () => {
    apiMocks.fetchLatestMarketCandles
      .mockResolvedValueOnce(response([candleAtHour(3), candleAtHour(4), candleAtHour(5)]))
      .mockResolvedValueOnce(response([candleAtHour(1), candleAtHour(2)]))
      .mockResolvedValueOnce(response([candleAtHour(-1), candleAtHour(0)]))
    apiMocks.fetchMarketCandles.mockResolvedValueOnce(
      response([candleAtHour(4), candleAtHour(5), candleAtHour(6)]),
    )

    const { result } = renderHook(() => useMarketCandles({
      chartTargetRange: null,
      limit: 3,
      maximumRetainedCandleCount: 5,
      selectedListing: listing,
      timeframe: '1h',
      warmupCandleCount: 0,
    }))

    await waitFor(() => expect(result.current.status).toBe('success'))

    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([1, 2, 3, 4, 5]))

    act(() => result.current.handleLoadMoreBefore())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([-1, 0, 1, 2, 3]))

    act(() => result.current.handleLoadMoreAfter())
    await waitFor(() => expect(candleHours(result.current.candles)).toEqual([2, 3, 4, 5, 6]))
    expect(apiMocks.fetchMarketCandles).toHaveBeenCalledWith({
      endTime: 6 * 3_600,
      listingId: listing.id,
      startTime: 4 * 3_600,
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
  supportedTimeframes: ['1h'],
  tradingSupported: true,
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

function response(candles: MarketCandle[]): MarketCandleResponse {
  return {
    assetClass: listing.assetClass,
    candles,
    dataProvider: listing.dataProvider,
    exchange: listing.exchange,
    instrumentType: listing.instrumentType,
    listingId: listing.id,
    market: listing.market,
    symbol: listing.symbol,
    timeframe: '1h',
  }
}
