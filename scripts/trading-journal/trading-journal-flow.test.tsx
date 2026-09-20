// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

const api = vi.hoisted(() => ({
  connect: vi.fn(), disconnect: vi.fn(), getConnection: vi.fn(), getEpisode: vi.fn(), getEpisodes: vi.fn(),
  getLedger: vi.fn(), getSummary: vi.fn(), getSync: vi.fn(), saveNote: vi.fn(), startSync: vi.fn(),
}))
vi.mock('../../src/modules/trading-journal/api/client.ts', () => ({ tradingJournalClient: api }))
vi.mock('../../src/modules/trading-journal/components/JournalCandlestickChart.tsx', () => ({
  JournalCandlestickChart: ({ chart }: { chart: { timeframe: string } }) => <div>chart-{chart.timeframe}</div>,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'
import { TradingJournalPage } from '../../src/modules/trading-journal/pages/TradingJournalPage.tsx'
import { TradingJournalDetailPage } from '../../src/modules/trading-journal/pages/TradingJournalDetailPage.tsx'

const t = createTranslator('ko')
const user: AuthUser = { accountTier: 'FREE', email: 'journal@example.com', emailVerified: true, id: 'journal-user', name: 'Journal User', provider: 'google' }
const chrome = { locale: 'ko' as const, onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onWorkspaceClick: vi.fn(), t, user }

beforeEach(() => {
  api.getConnection.mockResolvedValue({ exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE', lastSyncedAt: '2026-09-20T00:00:00Z', connectedAt: '2026-09-19T00:00:00Z', activeSyncId: null })
  api.getEpisodes.mockResolvedValue({ items: [episode], nextCursor: 'opaque-next', hasMore: true })
  api.getLedger.mockResolvedValue({ items: [ledgerEvent], nextCursor: 'ledger-next', hasMore: true })
  api.getSummary.mockResolvedValue(summary)
  api.getEpisode.mockResolvedValue({ ...episode, averageEntryPrice: 61_000, averageExitPrice: 61_100, note: '기존 메모', events: [{
    id: 'open', sequence: 1, type: 'INITIAL_ENTRY', orderSide: 'BUY', executedAtEpochMs: 1_789_691_402_123,
    averagePrice: 61_000, quantity: 0.1, positionQuantityAfter: 0.1, allocatedRealizedPnl: 0, allocatedCommission: 0.1,
    charts: ['5m', '1h', '4h', '1d', '1w'].map((timeframe) => ({ timeframe, candles: [], markers: [] })),
  }] })
  api.saveNote.mockResolvedValue(undefined)
  api.startSync.mockResolvedValue(sync)
  api.disconnect.mockResolvedValue(undefined)
})
afterEach(() => { cleanup(); vi.clearAllMocks() })

test('overview keeps server episode filters and independent ledger cursor navigation', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?from=2026-09-01&to=2026-10-01&symbol=BTCUSDT&positionSide=BOTH&outcome=PROFIT&eventType=FUTURES_WALLET_TRANSFER']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({
    fromEpochMs: Date.parse('2026-09-01T00:00:00Z'), toEpochMs: Date.parse('2026-10-01T00:00:00Z'), limit: 10,
    symbol: 'BTCUSDT', positionSide: 'BOTH', outcome: 'PROFIT',
  }), expect.any(AbortSignal))
  expect(screen.getByText('61,000')).toBeTruthy()
  expect(screen.getByText('61,100')).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '다음' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'opaque-next' }), expect.any(AbortSignal)))
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  expect(await screen.findByRole('heading', { name: 'Futures 지갑 이동' })).toBeTruthy()
  expect(screen.getByText(/온체인 입출금이 아닙니다/)).toBeTruthy()
  expect(screen.getByText(/TRANSFER · 거래 ID 99123/)).toBeTruthy()
  expect(api.getLedger).toHaveBeenCalledWith(expect.objectContaining({ eventType: 'FUTURES_WALLET_TRANSFER' }), expect.any(AbortSignal))
  await visitor.click(screen.getByRole('button', { name: '다음' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ cursor: 'ledger-next' }), expect.any(AbortSignal)))
})

test('active sync is restored from the connection and renders server window progress', async () => {
  api.getConnection.mockResolvedValue({ exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE', lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id' })
  api.getSync.mockResolvedValue(sync)
  render(<MemoryRouter initialEntries={['/trading-journal?from=2026-09-01&to=2026-10-01']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('3 / 6')).toBeTruthy()
  expect(api.getSync).toHaveBeenCalledWith('sync-id', expect.any(AbortSignal))
  expect(screen.getByText('요청 결과 확인 필요')).toBeTruthy()
  expect(screen.getByText('REQUEST_UNCERTAIN')).toBeTruthy()
})

test('detail offers confirmed event timeframes and saves a 4,000-character memo flow', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)
  expect(await screen.findByText('체결 타임라인')).toBeTruthy()
  expect(screen.getAllByRole('button').filter((button) => ['5m', '1h', '4h', '1d', '1w'].includes(button.textContent ?? '')).map((button) => button.textContent)).toEqual(['5m', '1h', '4h', '1d', '1w'])
  const note = screen.getByRole('textbox', { name: '포지션 메모' })
  expect(note.getAttribute('maxlength')).toBe('4000')
  await visitor.clear(note); await visitor.type(note, '수정 메모'); await visitor.click(screen.getByRole('button', { name: '메모 저장' }))
  await waitFor(() => expect(api.saveNote).toHaveBeenCalledWith('4102', '수정 메모'))
  expect(await screen.findByText('저장되었습니다.')).toBeTruthy()
})

test('detail treats a nullable backend memo as an empty editable note', async () => {
  api.getEpisode.mockResolvedValue({ ...episode, averageEntryPrice: null, averageExitPrice: null, note: null, events: [] })
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)
  const note = await screen.findByRole('textbox', { name: '포지션 메모' })
  expect((note as HTMLTextAreaElement).value).toBe('')
  expect(screen.getByText('0/4,000 · 최대 4,000자')).toBeTruthy()
})

const episode = {
  id: '4102', symbol: 'BTCUSDT', positionSide: 'BOTH', direction: 'LONG', status: 'CLOSED',
  openedAt: '2026-09-18T02:15:41.382Z', closedAt: '2026-09-18T03:15:41.382Z', entryQuantity: 0.1, exitQuantity: 0.1,
  averageEntryPrice: 61_000, averageExitPrice: 61_100, realizedPnl: 100, fee: 4, funding: -1, netPnl: 95, pnlAsset: 'USDT',
  commissionByAsset: { USDT: '4' }, financialsComplete: true, fundingAllocationStatus: 'ALLOCATED', result: 'PROFIT', fillCount: 4, notePreview: null,
} as const
const summary = {
  from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 100, fee: 4, funding: -1, deposits: 500, withdrawals: 250, netChange: 345,
  cumulativeChanges: [
    { at: '2026-09-10T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 500, withdrawals: 0, netChange: 500, value: 500 },
    { at: '2026-09-18T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 0, withdrawals: 250, netChange: -250, value: 250 },
  ],
}
const ledgerEvent = { id: '81', transactionId: '99123', eventType: 'FUTURES_WALLET_TRANSFER', incomeType: 'TRANSFER', asset: 'USDT', symbol: null, amount: 500, occurredAtEpochMs: 1_789_691_402_123, occurredAt: '2026-09-18T03:10:02.123Z' }
const sync = {
  syncId: 'sync-id', type: 'INITIAL', status: 'RUNNING', from: '2023-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', importedFills: 0,
  importedLedgerEvents: 0, errorCode: null, completedWindows: 3, totalWindows: 6,
  windows: [
    { kind: 'TRADE', from: '2023-09-20T00:00:00Z', to: '2024-09-20T00:00:00Z', status: 'IMPORTED', attemptCount: 1, errorCode: null },
    { kind: 'INCOME', from: '2023-09-20T00:00:00Z', to: '2024-09-20T00:00:00Z', status: 'IMPORTED', attemptCount: 1, errorCode: null },
    { kind: 'TRADE', from: '2024-09-20T00:00:00Z', to: '2025-09-20T00:00:00Z', status: 'IMPORTED', attemptCount: 1, errorCode: null },
    { kind: 'INCOME', from: '2024-09-20T00:00:00Z', to: '2025-09-20T00:00:00Z', status: 'REQUEST_UNCERTAIN', attemptCount: 1, errorCode: 'REQUEST_UNCERTAIN' },
    { kind: 'TRADE', from: '2025-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', status: 'POLLING', attemptCount: 1, errorCode: null },
    { kind: 'INCOME', from: '2025-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', status: 'REQUESTED', attemptCount: 0, errorCode: null },
  ], createdAt: '2026-09-20T00:00:00Z', startedAt: '2026-09-20T00:00:01Z', completedAt: null,
}
