// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ fetchSessionWithTimeout: vi.fn() }))
vi.mock('../../src/shared/api/request.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/shared/api/request.ts')>(),
  fetchSessionWithTimeout: mocks.fetchSessionWithTimeout,
}))

import { adaptEpisodeDetail, tradingJournalHttpClient } from '../../src/modules/trading-journal/api/tradingJournal.ts'
import { createFixtureTradingJournalClient } from '../../src/modules/trading-journal/api/fixtures.ts'
import { ApiResponseError } from '../../src/shared/api/request.ts'

afterEach(() => vi.resetAllMocks())

const performance = { tradeCount: 10, winningTradeCount: 6, losingTradeCount: 3, breakevenTradeCount: 1,
  winRate: 60, incompleteFinancialTradeCount: 1 }

test('summary preserves server trade statistics, percentage values and null rates for empty directions', async () => {
  const tradeStatistics = { total: performance, longTrades: { ...performance, winRate: 66.67 },
    shortTrades: { tradeCount: 0, winningTradeCount: 0, losingTradeCount: 0, breakevenTradeCount: 0,
      winRate: null, incompleteFinancialTradeCount: 0 } }
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 0,
    commission: 0, fundingFee: 0, deposits: 0, withdrawals: 0, netChange: 0, cumulative: [], tradeStatistics,
  }))
  expect((await tradingJournalHttpClient.getSummary(null)).tradeStatistics).toEqual(tradeStatistics)
})

test.each(['connection', 'connect', 'startSync', 'startHistorySync', 'getSync'])(
  '%s preserves retained counts without deriving them from imported rows', async (endpoint) => {
    mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
      storedFills: 60_001, storedFinancialEvents: 120_002, importedFills: 2, importedLedgerEvents: 3,
    }))
    const result = endpoint === 'connection' ? await tradingJournalHttpClient.getConnection()
      : endpoint === 'connect' ? await tradingJournalHttpClient.connect({ apiKey: 'key', apiSecret: 'secret' })
        : endpoint === 'startSync' ? await tradingJournalHttpClient.startSync()
          : endpoint === 'startHistorySync' ? await tradingJournalHttpClient.startHistorySync()
            : await tradingJournalHttpClient.getSync('sync-id')
    expect(result).toMatchObject({ storedFills: 60_001, storedFinancialEvents: 120_002 })
  },
)

test('old connection and summary responses do not invent zero retained counts or statistics', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValueOnce(Response.json({ importedFills: 2 }))
    .mockResolvedValueOnce(Response.json({
      from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 0,
      commission: 0, fundingFee: 0, deposits: 0, withdrawals: 0, netChange: 0, cumulative: [],
    }))
  expect((await tradingJournalHttpClient.getConnection())?.storedFills).toBeUndefined()
  expect((await tradingJournalHttpClient.getSummary(null)).tradeStatistics).toBeUndefined()
})

test('symbol summary uses the unfiltered endpoint and preserves separate P&L assets and incomplete counts', async () => {
  const items = [
    { symbol: 'BTCUSDT', pnlAsset: 'USDT', closedEpisodeCount: 3, grossProfit: 13, grossLoss: 4, netPnl: 9, incompleteFinancialEpisodeCount: 1 },
    { symbol: 'BTCUSDT', pnlAsset: 'BNB', closedEpisodeCount: 1, grossProfit: 0, grossLoss: 2, netPnl: -2, incompleteFinancialEpisodeCount: 0 },
  ]
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({ items }))
  const result = await tradingJournalHttpClient.getSymbolSummary()
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/summary/symbols')
  expect(url.search).toBe('')
  expect(result.items).toEqual(items)
})

test('summary adapter preserves separate daily inflow and outflow totals on the same day', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 0,
    commission: 0, fundingFee: 0, deposits: 500, withdrawals: 300, netChange: 200,
    cumulative: [{ time: '2026-09-18T00:00:00Z', realizedPnl: 0, commission: 0,
      fundingFee: 0, deposits: 500, withdrawals: 300, netChange: 200, cumulativeNetChange: 200 }],
  }))
  const summary = await tradingJournalHttpClient.getSummary({
    fromEpochMs: Date.parse('2026-09-01T00:00:00Z'), toEpochMs: Date.parse('2026-10-01T00:00:00Z'),
  })
  expect(summary.cumulativeChanges[0]).toMatchObject({ deposits: 500, withdrawals: 300, netChange: 200, value: 200 })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.searchParams.get('from')).toBe(String(Date.parse('2026-09-01T00:00:00Z')))
  expect(url.searchParams.get('to')).toBe(String(Date.parse('2026-10-01T00:00:00Z')))
})

test('all-period summary sends no date parameters and preserves server range', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    from: '2020-09-01T00:00:00Z', to: '2026-09-24T00:00:00Z', realizedPnl: 0,
    commission: 0, fundingFee: 0, deposits: 0, withdrawals: 0, netChange: 0, cumulative: [],
  }))
  const summary = await tradingJournalHttpClient.getSummary(null)
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/summary')
  expect(url.search).toBe('')
  expect(summary).toMatchObject({ from: '2020-09-01T00:00:00Z', to: '2026-09-24T00:00:00Z' })
})

test('episode list uses the numeric page contract without summary dates', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [wireEpisode], page: 2, size: 10, totalItems: 21, totalPages: 3, hasPrevious: true, hasNext: true,
  }))
  const result = await tradingJournalHttpClient.getEpisodes({
    page: 2, size: 10, outcome: 'PROFIT', positionSide: 'BOTH', symbol: 'BTCUSDT',
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/episodes')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    outcome: 'PROFIT', page: '2', positionSide: 'BOTH', size: '10', symbol: 'BTCUSDT',
  })
  expect(result).toMatchObject({ page: 2, size: 10, totalItems: 21, totalPages: 3, hasPrevious: true, hasNext: true })
  expect(result.items[0]).toMatchObject({
    id: '4102', direction: 'LONG', averageEntryPrice: 60_123.45,
    averageExitPrice: 60_518.25, fee: 0.42, fillCount: 4, netPnl: 11.84,
  })
})

test('episode list serializes important and visibility filters and adapts both flags', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ ...wireEpisode, hidden: true }], page: 1, size: 10, totalItems: 1, totalPages: 1,
    hasPrevious: false, hasNext: false,
  }))
  const result = await tradingJournalHttpClient.getEpisodes({
    important: true, page: 1, size: 10, visibility: 'HIDDEN',
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    important: 'true', page: '1', size: '10', visibility: 'HIDDEN',
  })
  expect(result.items[0]).toMatchObject({ hidden: true, important: true })
})

test('detailed list requests preview and maps server notional, candles, and exact fill markers', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ ...wireEpisode, entryNotional: 1803.0075, preview: {
      timeframe: '5m', candles: [{ openTimeEpochSeconds: 1789701000, closeTimeEpochSeconds: 1789701299,
        open: 60100, high: 60200, low: 60050, close: 60150, volume: 10 }],
      entryMarker: { executedAtEpochMs: 1789701012345, price: 60123.45 }, exitMarker: null,
    } }], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false,
  }))
  const response = await tradingJournalHttpClient.getEpisodes({ page: 1, size: 10, includePreview: true })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.searchParams.get('includePreview')).toBe('true')
  expect(response.items[0]).toMatchObject({ entryNotional: 1803.0075, preview: {
    timeframe: '5m', candles: [{ time: 1789701000, closeTime: 1789701299, close: 60150 }],
    entryMarker: { executedAtEpochMs: 1789701012345, price: 60123.45 }, exitMarker: null,
  } })
})

test('calendar sends matching episode filters and preserves backend day boundaries', async () => {
  const day = { date: '2026-09-18', fromEpochMs: 1789676400000, toEpochMs: 1789762800000,
    episodeCount: 2, netPnlByAsset: { USDT: 11.84 } }
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({ year: 2026, groupTimeZone: 'Asia/Seoul', days: [day] }))
  const result = await tradingJournalHttpClient.getEpisodeCalendar({ year: 2026, groupTimeZone: 'Asia/Seoul',
    symbol: 'BTCUSDT', important: true, visibility: 'HIDDEN' })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/episodes/calendar')
  expect(Object.fromEntries(url.searchParams)).toEqual({ year: '2026', groupTimeZone: 'Asia/Seoul',
    symbol: 'BTCUSDT', important: 'true', visibility: 'HIDDEN' })
  expect(result.days[0]).toEqual(day)
})

test('hidden group cursor requests never mix numeric pagination and continue with nextCursor', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ ...wireEpisode, hidden: true }], nextCursor: 'cursor-2', hasMore: true,
  }))
  const result = await tradingJournalHttpClient.getEpisodeCursor({
    cursor: 'cursor-1', fromEpochMs: 10, important: true, limit: 10,
    symbol: 'BTCUSDT', toEpochMs: 20, visibility: 'HIDDEN',
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    cursor: 'cursor-1', from: '10', important: 'true', limit: '10',
    symbol: 'BTCUSDT', to: '20', visibility: 'HIDDEN',
  })
  expect(url.searchParams.has('page')).toBe(false)
  expect(url.searchParams.has('size')).toBe(false)
  expect(result).toMatchObject({ hasMore: true, nextCursor: 'cursor-2' })
  expect(result.items[0]).toMatchObject({ id: '4102', hidden: true })
})

test('hidden counts use the same optional episode filters with the KST group zone', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    groupTimeZone: 'Asia/Seoul', counts: [{ date: '2026-09-21', count: 3 }],
  }))
  const result = await tradingJournalHttpClient.getHiddenEpisodeCounts({
    fromEpochMs: 10, important: true, outcome: 'PROFIT', symbol: 'BTCUSDT', toEpochMs: 20,
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/episodes/hidden-counts')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    from: '10', groupTimeZone: 'Asia/Seoul', important: 'true', outcome: 'PROFIT', symbol: 'BTCUSDT', to: '20',
  })
  expect(result.counts).toEqual([{ date: '2026-09-21', count: 3 }])
})

test('episode flag updates use a partial PATCH body and adapt usage metadata', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    episodeId: 4102, important: true, hidden: false,
    importantUsage: { current: 17, limit: 100, unlimited: false },
  }))
  const result = await tradingJournalHttpClient.updateEpisode('4102', { important: true })
  const [url, init] = mocks.fetchSessionWithTimeout.mock.calls[0]
  expect(String(url)).toMatch(/\/episodes\/4102$/)
  expect(init).toMatchObject({ method: 'PATCH', body: JSON.stringify({ important: true }) })
  expect(result).toEqual({
    episodeId: '4102', important: true, hidden: false,
    importantUsage: { current: 17, limit: 100, unlimited: false },
  })
})

test('fixture mode excludes hidden trades by default and supports restoring them', async () => {
  const client = createFixtureTradingJournalClient()
  const visible = await client.getEpisodes({ page: 1, size: 100 })
  const hidden = await client.getEpisodes({ page: 1, size: 100, visibility: 'HIDDEN' })
  expect(visible.items.every((item) => !item.hidden)).toBe(true)
  expect(hidden.items).toHaveLength(1)
  await client.updateEpisode(hidden.items[0].id, { hidden: false })
  const restored = await client.getEpisodes({ page: 1, size: 100 })
  expect(restored.items.some((item) => item.id === hidden.items[0].id)).toBe(true)
})

test('fixture serves the same episode metadata in both views and only detailed view includes up to 120 candles', async () => {
  const client = createFixtureTradingJournalClient()
  const compact = await client.getEpisodes({ page: 1, size: 10 })
  const detailed = await client.getEpisodes({ page: 1, size: 10, includePreview: true })
  expect(compact.items[0].entryNotional).toBe(detailed.items[0].entryNotional)
  expect(compact.items[0].preview).toBeNull()
  expect(detailed.items[0].preview?.candles.length).toBeLessThanOrEqual(120)
  expect(['5m', '1h', '4h', '1d', '1w']).toContain(detailed.items[0].preview?.timeframe)
})

test('ledger list sends its own page, event type, and optional history-day range', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ id: 81, transactionId: 99123, eventType: 'FUTURES_WALLET_TRANSFER', incomeType: 'TRANSFER', asset: 'USDT', symbol: null, amount: 500, occurredAtEpochMs: 1_789_691_402_123, occurredAt: '2026-09-18T03:10:02.123Z' }],
    page: 4, size: 10, totalItems: 42, totalPages: 5, hasPrevious: true, hasNext: true,
  }))
  const result = await tradingJournalHttpClient.getLedger({
    page: 4, size: 10, eventType: 'FUTURES_WALLET_TRANSFER', fromEpochMs: 1_757_030_400_000,
    toEpochMs: 1_759_622_400_000,
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/ledger')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    eventType: 'FUTURES_WALLET_TRANSFER', from: '1757030400000', page: '4', size: '10', to: '1759622400000',
  })
  expect(result).toMatchObject({ page: 4, totalPages: 5 })
  expect(result.items[0]).toMatchObject({ id: '81', transactionId: '99123', amount: 500 })
})

test('wallet transaction list uses numeric pages and drops all address fields at the adapter boundary', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{
      id: 91, direction: 'WITHDRAWAL', recordId: 'withdrawal-record-91', asset: 'USDT', amount: '250.5', withdrawalFee: '1',
      network: 'TRON', statusOriginal: '6', statusNormalized: 'UNRECOGNIZED_BY_CLIENT',
      occurredAt: '2026-09-18T03:10:02.123Z', completedAt: '2026-09-18T03:13:02.123Z',
      txId: 'fixture-tx', address: 'private-address', addressTag: 'private-tag', sourceAddress: 'private-source',
    }],
    page: 2, size: 10, totalItems: 12, totalPages: 2, hasPrevious: true, hasNext: false,
  }))
  const result = await tradingJournalHttpClient.getWalletTransactions({
    page: 2, size: 10, direction: 'WITHDRAWAL', fromEpochMs: 1_789_689_600_000, toEpochMs: 1_789_776_000_000,
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/wallet-transactions')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    direction: 'WITHDRAWAL', from: '1789689600000', page: '2', size: '10', to: '1789776000000',
  })
  expect(result.items[0]).toEqual({
    id: '91', direction: 'WITHDRAWAL', asset: 'USDT', amount: 250.5, withdrawalFee: 1,
    network: 'TRON', status: 'UNKNOWN', occurredAtEpochMs: 1_789_701_002_123,
    occurredAt: '2026-09-18T03:10:02.123Z', completedAt: '2026-09-18T03:13:02.123Z', txId: 'fixture-tx',
  })
  expect(result.items[0]).not.toHaveProperty('address')
  expect(result.items[0]).not.toHaveProperty('recordId')
  expect(result.items[0]).not.toHaveProperty('statusOriginal')
})

test('detail adapter maps the concrete chart record and preserves exact fill milliseconds', () => {
  const detail = adaptEpisodeDetail({
    episode: { ...wireEpisode, memo: null },
    events: [{
      sequence: 1, type: 'INITIAL_ENTRY', allocatedQuantity: 0.02, positionQuantityAfter: 0.02,
      allocatedRealizedPnl: 0, allocatedCommission: 0.12,
      fill: {
        id: 501, tradeId: 991, orderId: 881, executedAtEpochMs: 1_789_691_402_123,
        executedAt: '2026-09-18T03:10:02.123Z', side: 'BUY', positionSide: 'BOTH',
        price: 60_123.45, quantity: 0.02, quoteQuantity: 1_202.469, commission: 0.12,
        commissionAsset: 'USDT', realizedPnl: 0, maker: false,
      },
      charts: { '5m': {
        timeframe: '5m', marker: { executedAtEpochMs: 1_789_691_402_123, price: 60_123.45 },
        candles: [{ openTimeEpochSeconds: 1_789_691_400, closeTimeEpochSeconds: 1_789_691_699, open: 60_100, high: 60_180, low: 60_090, close: 60_150, volume: 120.5 }],
      } },
    }],
  })
  expect(detail.events[0]).toMatchObject({ type: 'INITIAL_ENTRY', executedAtEpochMs: 1_789_691_402_123 })
  expect(detail.events[0].charts[0].candles[0]).toMatchObject({ time: 1_789_691_400, closeTime: 1_789_691_699 })
  expect(detail.events[0].charts[0].markers[0].price).toBeCloseTo(60_123.45)
  expect(detail.events[0].charts[0].markers[0].quantity).toBe(0.02)
  expect(detail.averageEntryPrice).toBeCloseTo(60_123.45)
  expect(detail.note).toBe('')
})

test('detail requests only presentation charts while preserving original fills', async () => {
  const rawEvent = legacyEvent(1, 7001, 'INITIAL_ENTRY', 1_789_691_402_123, 60_100, 0.1, 0.1)
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    episode: wireEpisode,
    events: [{ ...rawEvent, charts: {} }],
    actions: [{
      id: '4102:1-1', sequence: 1, type: 'INITIAL_ENTRY', orderId: 7001, fillCount: 1,
      totalAllocatedQuantity: 0.1, weightedAveragePrice: 60_100,
      summedAllocatedRealizedPnl: 0, summedAllocatedCommission: 0,
      firstExecutedAtEpochMs: rawEvent.fill.executedAtEpochMs,
      lastExecutedAtEpochMs: rawEvent.fill.executedAtEpochMs,
      positionQuantityAfter: 0.1, aggregated: false, representativeEventSequence: 1,
      charts: rawEvent.charts,
    }],
  }))

  const detail = await tradingJournalHttpClient.getEpisode('4102')
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.searchParams.get('includeEventCharts')).toBe('false')
  expect(detail.events[0].fills).toHaveLength(1)
  expect(detail.events[0].charts).toHaveLength(1)
})

test('legacy fill events aggregate consecutive same-order exits while keeping distinct partial exits', () => {
  const sameSecond = 1_789_691_500_000
  const detail = adaptEpisodeDetail({
    episode: wireEpisode,
    events: [
      legacyEvent(1, 7001, 'PARTIAL_EXIT', sameSecond, 60_400, 0.1, 0.5),
      legacyEvent(2, 7002, 'PARTIAL_EXIT', sameSecond, 60_500, 0.1, 0.4),
      legacyEvent(3, 7003, 'PARTIAL_EXIT', sameSecond + 1_000, 60_600, 0.15, 0.25),
      legacyEvent(4, 7003, 'FINAL_EXIT', sameSecond + 1_500, 60_900, 0.25, 0),
    ],
  })

  expect(detail.events.map((action) => [action.orderId, action.type])).toEqual([
    ['7001', 'PARTIAL_EXIT'], ['7002', 'PARTIAL_EXIT'], ['7003', 'FINAL_EXIT'],
  ])
  expect(detail.events[2]).toMatchObject({
    fillCount: 2,
    executedAtEpochMs: sameSecond + 1_500,
    positionQuantityAfter: 0,
    quantity: 0.4,
  })
  expect(detail.events[2].averagePrice).toBeCloseTo(60_787.5)
  expect(detail.events[2].charts[0].markers[0]).toMatchObject({
    eventType: 'FINAL_EXIT', executedAtEpochMs: sameSecond + 1_500, price: 60_787.5,
  })
})

test('legacy fallback keeps the first same-order split entry as INITIAL_ENTRY and preserves later runs', () => {
  const baseTime = 1_789_691_400_000
  const detail = adaptEpisodeDetail({
    episode: wireEpisode,
    events: [
      legacyEvent(1, 6001, 'INITIAL_ENTRY', baseTime, 60_000, 0.1, 0.1),
      legacyEvent(2, 6001, 'SCALE_IN', baseTime + 200, 60_100, 0.2, 0.3),
      legacyEvent(3, 6002, 'SCALE_IN', baseTime + 400, 60_200, 0.1, 0.4),
      legacyEvent(4, 6001, 'SCALE_IN', baseTime + 600, 60_300, 0.1, 0.5),
    ],
  })

  expect(detail.events.map((action) => [action.orderId, action.type, action.fillCount])).toEqual([
    ['6001', 'INITIAL_ENTRY', 2],
    ['6002', 'SCALE_IN', 1],
    ['6001', 'SCALE_IN', 1],
  ])
  expect(detail.events[0].averagePrice).toBeCloseTo(60_066.66666667)
  expect(detail.events[0].charts[0].markers[0].eventType).toBe('INITIAL_ENTRY')
})

test('detail adapter accepts additive entry-continuation fields without breaking legacy charts', () => {
  const entry = legacyEvent(1, 6101, 'INITIAL_ENTRY', 1_789_691_402_123, 60_100, 0.1, 0.1)
  entry.charts['5m'] = {
    ...entry.charts['5m'],
    continuationStartIndex: 1,
    continuationStatus: 'FINAL_EXIT_INCLUDED',
    finalExitMarker: { executedAtEpochMs: 1_789_691_702_123, price: '60800.125', orderSide: 'SELL', quantity: 0.1 },
    candles: [
      entry.charts['5m'].candles[0],
      { ...entry.charts['5m'].candles[0], openTimeEpochSeconds: 1_789_691_700, closeTimeEpochSeconds: 1_789_691_999 },
    ],
  }
  const detail = adaptEpisodeDetail({ episode: wireEpisode, events: [entry] })

  expect(detail.events[0].charts[0]).toMatchObject({
    continuationStartIndex: 1,
    continuationStatus: 'FINAL_EXIT_INCLUDED',
  })
  expect(detail.events[0].charts[0].markers.map((marker) => [marker.eventType, marker.price])).toEqual([
    ['INITIAL_ENTRY', 60_100],
    ['FINAL_EXIT', 60_800.125],
  ])
})

test('legacy response derives a final-exit point only when the entry chart contains its candle', () => {
  const entry = legacyEvent(1, 6201, 'INITIAL_ENTRY', 1_789_691_402_123, 60_100, 0.1, 0.1)
  entry.charts['5m'].candles.push({
    ...entry.charts['5m'].candles[0],
    openTimeEpochSeconds: 1_789_691_700,
    closeTimeEpochSeconds: 1_789_691_999,
  })
  const includedExit = legacyEvent(2, 6202, 'FINAL_EXIT', 1_789_691_702_123, 60_800, 0.1, 0)
  const included = adaptEpisodeDetail({ episode: wireEpisode, events: [entry, includedExit] })
  expect(included.events[0].charts[0].markers.map((marker) => marker.eventType)).toEqual(['INITIAL_ENTRY', 'FINAL_EXIT'])

  const excludedEntry = legacyEvent(1, 6301, 'INITIAL_ENTRY', 1_789_691_402_123, 60_100, 0.1, 0.1)
  const distantExit = legacyEvent(2, 6302, 'FINAL_EXIT', 1_789_791_702_123, 60_800, 0.1, 0)
  const excluded = adaptEpisodeDetail({ episode: wireEpisode, events: [excludedEntry, distantExit] })
  expect(excluded.events[0].charts[0].markers.map((marker) => marker.eventType)).toEqual(['INITIAL_ENTRY'])
})

test('confirmed backend actions take precedence and map the exact presentation-action contract', () => {
  const firstFill = legacyEvent(1, 8801, 'PARTIAL_EXIT', 1_789_691_599_000, 61_000, 0.1, 0.2)
  const finalFill = legacyEvent(2, 8801, 'FINAL_EXIT', 1_789_691_600_000, 61_150, 0.2, 0)
  const detail = adaptEpisodeDetail({
    episode: wireEpisode,
    actions: [{
      id: '4102:1-2', sequence: 1, type: 'FINAL_EXIT', orderId: 8801, fillCount: 2,
      totalAllocatedQuantity: 0.3, weightedAveragePrice: 61_100,
      summedAllocatedRealizedPnl: 15, summedAllocatedCommission: 0.3,
      firstExecutedAtEpochMs: 1_789_691_599_000, lastExecutedAtEpochMs: 1_789_691_600_000,
      positionQuantityAfter: 0, aggregated: true, representativeEventSequence: 2,
      charts: finalFill.charts,
    }],
    events: [firstFill, finalFill, legacyEvent(3, 9901, 'PARTIAL_EXIT', 1_789_691_600_000, 60_400, 0.1, 0.5)],
  })

  expect(detail.events).toHaveLength(1)
  expect(detail.events[0]).toMatchObject({
    id: '4102:1-2', orderId: '8801', type: 'FINAL_EXIT', fillCount: 2,
    averagePrice: 61_100, executedAtEpochMs: 1_789_691_600_000, aggregated: true,
  })
  expect(detail.events[0].fills).toHaveLength(2)
  expect(detail.events[0].charts[0].markers[0]).toMatchObject({
    price: 61_100, executedAtEpochMs: 1_789_691_600_000,
  })
})

test('memo update follows PATCH /memo with a 204 response body', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(new Response(null, { status: 204 }))
  await tradingJournalHttpClient.saveNote('4102', 'updated')
  const [url, init] = mocks.fetchSessionWithTimeout.mock.calls[0]
  expect(String(url)).toMatch(/episodes\/4102\/memo$/)
  expect(init).toMatchObject({ method: 'PATCH', body: JSON.stringify({ memo: 'updated' }) })
})

test('sync routes match POST /sync and GET /sync/{syncId}', async () => {
  mocks.fetchSessionWithTimeout.mockImplementation(() => Promise.resolve(Response.json(syncResponse)))
  await tradingJournalHttpClient.startSync()
  expect(String(mocks.fetchSessionWithTimeout.mock.calls[0][0])).toMatch(/\/sync$/)
  expect(mocks.fetchSessionWithTimeout.mock.calls[0][1]).toMatchObject({ method: 'POST' })
  await tradingJournalHttpClient.startHistorySync()
  expect(String(mocks.fetchSessionWithTimeout.mock.calls[1][0])).toMatch(/\/sync\/history$/)
  expect(mocks.fetchSessionWithTimeout.mock.calls[1][1]).toMatchObject({ method: 'POST' })
  await tradingJournalHttpClient.getSync('sync-id')
  expect(String(mocks.fetchSessionWithTimeout.mock.calls[2][0])).toMatch(/\/sync\/sync-id$/)
})

test('connection and sync start preserve unsafe-permission details from the 422 response', async () => {
  const response = () => Response.json({
    code: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS',
    message: 'Unsafe permissions',
    details: { enabledPermissions: ['enableFutures', 'enableWithdrawals'] },
  }, { status: 422 })
  mocks.fetchSessionWithTimeout.mockImplementation(() => Promise.resolve(response()))
  for (const request of [
    () => tradingJournalHttpClient.connect({ apiKey: 'key', apiSecret: 'secret' }),
    () => tradingJournalHttpClient.startSync(),
  ]) {
    await expect(request()).rejects.toMatchObject({
      code: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS', status: 422,
      details: { enabledPermissions: ['enableFutures', 'enableWithdrawals'] },
    } satisfies Partial<ApiResponseError>)
  }
})

test('failed sync preserves its top-level enabled permissions', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    ...syncResponse, status: 'FAILED', errorCode: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS',
    enabledPermissions: ['enableInternalTransfer'],
  }))
  await expect(tradingJournalHttpClient.getSync('sync-id')).resolves.toMatchObject({
    status: 'FAILED', errorCode: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS',
    enabledPermissions: ['enableInternalTransfer'],
  })
})

const wireEpisode = {
  id: 4102, symbol: 'BTCUSDT', positionSide: 'BOTH', direction: 'LONG' as const, status: 'CLOSED',
  openedAt: '2026-09-18T03:10:02.123Z', closedAt: '2026-09-18T05:24:41.991Z',
  entryQuantity: 0.03, exitQuantity: 0.03, averageEntryPrice: 60_123.45,
  averageExitPrice: 60_518.25, fillCount: 4, realizedPnl: 12.34, commission: 0.42,
  fundingFee: -0.08, netPnl: 11.84, pnlAsset: 'USDT', commissionByAsset: { USDT: '0.42' },
  financialsComplete: true, fundingAllocationStatus: 'ALLOCATED', outcome: 'PROFIT' as const, memo: 'review',
  important: true, hidden: false,
}
test('sync status preserves rate-limit waiting and its next-attempt timestamp', async () => {
  const response = { ...syncResponse, status: 'WAITING_RATE_LIMIT', errorCode: 'BINANCE_RATE_LIMIT_WAIT', retryAt: '2026-09-28T00:01:00Z' }
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json(response))
  expect(await tradingJournalHttpClient.getSync('sync-id')).toEqual(response)
  expect(String(mocks.fetchSessionWithTimeout.mock.calls[0][0])).toContain('/sync/sync-id')
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json(syncResponse))
  expect((await tradingJournalHttpClient.getSync('sync-id')).retryAt).toBeUndefined()
})

const syncResponse = {
  syncId: 'sync-id', type: 'INITIAL', status: 'QUEUED', from: '2023-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z',
  importedFills: 0, importedLedgerEvents: 0, importedDeposits: 0, importedWithdrawals: 0,
  errorCode: null, completedWindows: 0, totalWindows: 6,
  windows: [], createdAt: '2026-09-20T00:00:00Z', startedAt: null, completedAt: null,
}

function legacyEvent(sequence: number, orderId: number, type: 'INITIAL_ENTRY' | 'SCALE_IN' | 'PARTIAL_EXIT' | 'FINAL_EXIT', executedAtEpochMs: number,
  price: number, allocatedQuantity: number, positionQuantityAfter: number) {
  const entry = type === 'INITIAL_ENTRY' || type === 'SCALE_IN'
  return {
    sequence, type, allocatedQuantity, positionQuantityAfter,
    allocatedRealizedPnl: 10, allocatedCommission: 0.1,
    fill: {
      id: sequence, tradeId: sequence, orderId, executedAtEpochMs,
      executedAt: new Date(executedAtEpochMs).toISOString(), side: entry ? 'BUY' as const : 'SELL' as const, positionSide: 'BOTH',
      price, quantity: allocatedQuantity, quoteQuantity: price * allocatedQuantity,
      commission: 0.1, commissionAsset: 'USDT', realizedPnl: 10, maker: false,
    },
    charts: { '5m': {
      timeframe: '5m' as const, marker: { executedAtEpochMs, price },
      candles: [{ openTimeEpochSeconds: Math.floor(executedAtEpochMs / 1000), closeTimeEpochSeconds: Math.floor(executedAtEpochMs / 1000) + 299,
        open: price, high: price, low: price, close: price, volume: 1 }],
    } },
  }
}


test('connection and partial sync retain the new foreground and scheduled history contract', async () => {
  const historyBackfill = { syncId: 'history-sync', status: 'WAITING_QUOTA', remainingWindows: 10, retryAt: '2026-10-01T00:00:00Z' }
  mocks.fetchSessionWithTimeout.mockResolvedValueOnce(Response.json({ activeSyncId: null, lastSyncId: 'partial-sync', historyBackfill }))
    .mockResolvedValueOnce(Response.json({ ...syncResponse, status: 'PARTIALLY_COMPLETED', retryAt: historyBackfill.retryAt }))
  await expect(tradingJournalHttpClient.getConnection()).resolves.toMatchObject({ activeSyncId: null, lastSyncId: 'partial-sync', historyBackfill })
  await expect(tradingJournalHttpClient.getSync('partial-sync')).resolves.toMatchObject({ status: 'PARTIALLY_COMPLETED', retryAt: historyBackfill.retryAt })
})
