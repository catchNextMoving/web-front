// @vitest-environment jsdom
import { afterEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ fetchSessionWithTimeout: vi.fn() }))
vi.mock('../../src/shared/api/request.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../../src/shared/api/request.ts')>(),
  fetchSessionWithTimeout: mocks.fetchSessionWithTimeout,
}))

import { adaptEpisodeDetail, tradingJournalHttpClient } from '../../src/modules/trading-journal/api/tradingJournal.ts'

afterEach(() => vi.resetAllMocks())

test('episode list uses the confirmed epoch-millisecond cursor contract', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({ items: [wireEpisode], nextCursor: 'opaque-next', hasMore: true }))
  const result = await tradingJournalHttpClient.getEpisodes({
    cursor: 'opaque-current', fromEpochMs: 1_757_030_400_000, limit: 30, outcome: 'PROFIT',
    positionSide: 'BOTH', symbol: 'BTCUSDT', toEpochMs: 1_759_622_400_000,
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/episodes')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    cursor: 'opaque-current', from: '1757030400000', limit: '30', outcome: 'PROFIT',
    positionSide: 'BOTH', symbol: 'BTCUSDT', to: '1759622400000',
  })
  expect(result).toMatchObject({ hasMore: true, nextCursor: 'opaque-next' })
  expect(result.items[0]).toMatchObject({
    id: '4102', direction: 'LONG', averageEntryPrice: 60_123.45,
    averageExitPrice: 60_518.25, fee: 0.42, fillCount: 4, netPnl: 11.84,
  })
})

test('ledger list uses its own cursor and event-type contract', async () => {
  mocks.fetchSessionWithTimeout.mockResolvedValue(Response.json({
    items: [{ id: 81, transactionId: 99123, eventType: 'FUTURES_WALLET_TRANSFER', incomeType: 'TRANSFER', asset: 'USDT', symbol: null, amount: 500, occurredAtEpochMs: 1_789_691_402_123, occurredAt: '2026-09-18T03:10:02.123Z' }],
    nextCursor: 'ledger-next', hasMore: true,
  }))
  const result = await tradingJournalHttpClient.getLedger({
    cursor: 'ledger-current', eventType: 'FUTURES_WALLET_TRANSFER', fromEpochMs: 1_757_030_400_000,
    limit: 30, toEpochMs: 1_759_622_400_000,
  })
  const url = new URL(String(mocks.fetchSessionWithTimeout.mock.calls[0][0]), 'https://example.test')
  expect(url.pathname).toBe('/api/v1/trading-journal/ledger')
  expect(Object.fromEntries(url.searchParams)).toEqual({
    cursor: 'ledger-current', eventType: 'FUTURES_WALLET_TRANSFER', from: '1757030400000', limit: '30', to: '1759622400000',
  })
  expect(result.items[0]).toMatchObject({ id: '81', transactionId: '99123', amount: 500 })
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
  expect(detail.events[0].charts[0].markers[0]).toMatchObject({ price: 60_123.45, quantity: 0.02 })
  expect(detail.averageEntryPrice).toBeCloseTo(60_123.45)
  expect(detail.note).toBe('')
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
  await tradingJournalHttpClient.getSync('sync-id')
  expect(String(mocks.fetchSessionWithTimeout.mock.calls[1][0])).toMatch(/\/sync\/sync-id$/)
})

const wireEpisode = {
  id: 4102, symbol: 'BTCUSDT', positionSide: 'BOTH', direction: 'LONG' as const, status: 'CLOSED',
  openedAt: '2026-09-18T03:10:02.123Z', closedAt: '2026-09-18T05:24:41.991Z',
  entryQuantity: 0.03, exitQuantity: 0.03, averageEntryPrice: 60_123.45,
  averageExitPrice: 60_518.25, fillCount: 4, realizedPnl: 12.34, commission: 0.42,
  fundingFee: -0.08, netPnl: 11.84, pnlAsset: 'USDT', commissionByAsset: { USDT: '0.42' },
  financialsComplete: true, fundingAllocationStatus: 'ALLOCATED', outcome: 'PROFIT' as const, memo: 'review',
}
const syncResponse = {
  syncId: 'sync-id', type: 'INITIAL', status: 'QUEUED', from: '2023-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z',
  importedFills: 0, importedLedgerEvents: 0, errorCode: null, completedWindows: 0, totalWindows: 6,
  windows: [], createdAt: '2026-09-20T00:00:00Z', startedAt: null, completedAt: null,
}
