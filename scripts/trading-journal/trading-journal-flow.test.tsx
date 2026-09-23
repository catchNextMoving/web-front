// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useNavigate } from 'react-router-dom'
import { ApiResponseError, RequestTimeoutError } from '../../src/shared/api/request.ts'

const api = vi.hoisted(() => ({
  connect: vi.fn(), disconnect: vi.fn(), getConnection: vi.fn(), getEpisode: vi.fn(), getEpisodeCursor: vi.fn(), getEpisodes: vi.fn(),
  getHiddenEpisodeCounts: vi.fn(), getLedger: vi.fn(), getSummary: vi.fn(), getSync: vi.fn(),
  getWalletTransactions: vi.fn(), saveNote: vi.fn(), startSync: vi.fn(), updateEpisode: vi.fn(),
}))
vi.mock('../../src/modules/trading-journal/api/client.ts', () => ({ tradingJournalClient: api }))
vi.mock('../../src/modules/trading-journal/components/JournalCandlestickChart.tsx', () => ({
  JournalCandlestickChart: ({ chart }: { chart: { timeframe: string; markers: Array<{ price: number }> } }) => <div>chart-{chart.timeframe}-{chart.markers[0]?.price}</div>,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'
import { TradingJournalPage } from '../../src/modules/trading-journal/pages/TradingJournalPage.tsx'
import { TradingJournalDetailPage } from '../../src/modules/trading-journal/pages/TradingJournalDetailPage.tsx'
import { useJournalConnectionSync } from '../../src/modules/trading-journal/model/useJournalConnectionSync.ts'
import { createPresetJournalSummaryPeriod, journalSummaryPeriodToEpochRange } from '../../src/modules/trading-journal/model/journalPeriod.ts'
import { historyDateToEpochRange } from '../../src/modules/trading-journal/model/historyDate.ts'
import { journalEpisodeGroupRange } from '../../src/modules/trading-journal/model/journalEpisodeGroups.ts'
import { resolveJournalGroupTimeZone } from '../../src/modules/trading-journal/model/journalTimeZone.ts'

const t = createTranslator('ko')
const user: AuthUser = { accountTier: 'FREE', email: 'journal@example.com', emailVerified: true, id: 'journal-user', name: 'Journal User', provider: 'google' }
const chrome = { locale: 'ko' as const, onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onWorkspaceClick: vi.fn(), t, user }

beforeEach(() => {
  api.getConnection.mockResolvedValue({
    exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
    lastSyncedAt: '2026-09-20T00:00:00Z', connectedAt: '2026-09-19T00:00:00Z', activeSyncId: null,
    journalTier: 'PAID', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
  })
  api.getEpisodes.mockResolvedValue({ items: [episode], page: 1, size: 10, totalItems: 21, totalPages: 3, hasPrevious: false, hasNext: true })
  api.getEpisodeCursor.mockResolvedValue({ items: [], nextCursor: null, hasMore: false })
  api.getHiddenEpisodeCounts.mockResolvedValue({ groupTimeZone: 'Asia/Seoul', counts: [] })
  api.getLedger.mockResolvedValue({ items: [ledgerEvent], page: 1, size: 10, totalItems: 21, totalPages: 3, hasPrevious: false, hasNext: true })
  api.getWalletTransactions.mockResolvedValue({ items: [walletTransaction], page: 1, size: 10, totalItems: 21, totalPages: 3, hasPrevious: false, hasNext: true })
  api.getSummary.mockResolvedValue(summary)
  api.getEpisode.mockResolvedValue({ ...episode, averageEntryPrice: 61_000, averageExitPrice: 61_100, note: '기존 메모', events: detailActions })
  api.saveNote.mockResolvedValue(undefined)
  api.startSync.mockResolvedValue(sync)
  api.disconnect.mockResolvedValue(undefined)
  api.updateEpisode.mockImplementation(async (id: string, input: { important?: boolean; hidden?: boolean }) => ({
    episodeId: id,
    important: input.important ?? episode.important,
    hidden: input.hidden ?? episode.hidden,
    importantUsage: { current: input.important ? 1 : 0, limit: 100, unlimited: false },
  }))
})
afterEach(() => { cleanup(); vi.clearAllMocks() })

test('overview keeps server filters and loads the preceding numeric boundary for hidden-group ownership', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?summaryFrom=2026-09-01&summaryTo=2026-09-30&summaryRange=custom&historyDate=2026-09-18&symbol=BTCUSDT&positionSide=BOTH&outcome=PROFIT&eventType=FUTURES_WALLET_TRANSFER']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  expect(screen.getByText('선물 지갑 유입')).toBeTruthy()
  expect(screen.getByText('선물 지갑 유출')).toBeTruthy()
  expect(createTranslator('en')('journal.summary.deposits')).toBe('Futures wallet inflow')
  expect(createTranslator('en')('journal.summary.withdrawals')).toBe('Futures wallet outflow')
  const expectedHistoryRange = historyDateToEpochRange('2026-09-18')
  expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({
    ...expectedHistoryRange, page: 1, size: 10,
    symbol: 'BTCUSDT', positionSide: 'BOTH', outcome: 'PROFIT',
  }), expect.any(AbortSignal))
  expect(api.getHiddenEpisodeCounts).toHaveBeenCalledWith(expect.objectContaining({
    ...expectedHistoryRange, groupTimeZone: resolveJournalGroupTimeZone(),
    symbol: 'BTCUSDT', positionSide: 'BOTH', outcome: 'PROFIT',
  }), expect.any(AbortSignal))
  expect(screen.getByText('61,000')).toBeTruthy()
  expect(screen.getByText('61,100')).toBeTruthy()
  api.getEpisodes.mockClear()
  await visitor.click(screen.getByRole('button', { name: '2페이지' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenCalledTimes(2))
  expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({ page: 2, size: 10 }), expect.any(AbortSignal))
  expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({
    ...expectedHistoryRange, outcome: 'PROFIT', page: 1, positionSide: 'BOTH', size: 10, symbol: 'BTCUSDT',
  }), expect.any(AbortSignal))
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  expect(await screen.findByRole('heading', { name: 'Futures 지갑 이동' })).toBeTruthy()
  expect(screen.getByText(/온체인 입출금이 아닙니다/)).toBeTruthy()
  expect(screen.getByText(/TRANSFER · 거래 ID 99123/)).toBeTruthy()
  expect(api.getLedger).toHaveBeenCalledWith(expect.objectContaining({ eventType: 'FUTURES_WALLET_TRANSFER' }), expect.any(AbortSignal))
  api.getLedger.mockClear()
  await visitor.click(screen.getByRole('button', { name: '2페이지' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenCalledTimes(1))
  expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2, size: 10 }), expect.any(AbortSignal))
  await visitor.click(screen.getByRole('button', { name: '입출금' }))
  expect(await screen.findByText('실제 입출금')).toBeTruthy()
  expect(screen.getByRole('option', { name: '입금' })).toBeTruthy()
  expect(screen.getByRole('option', { name: '출금' })).toBeTruthy()
  expect(screen.getByText(/주소, 주소 태그, 출처 주소/)).toBeTruthy()
  expect(screen.getByText('250 USDT')).toBeTruthy()
  expect(screen.getByText('완료')).toBeTruthy()
  expect(screen.queryByText('bc1q-private-address')).toBeNull()
  expect(api.getWalletTransactions).toHaveBeenCalledWith(expect.objectContaining({ page: 1, size: 10 }), expect.any(AbortSignal))
  api.getWalletTransactions.mockClear()
  await visitor.selectOptions(screen.getByLabelText('입출금 구분'), 'WITHDRAWAL')
  await visitor.click(screen.getByRole('button', { name: '필터 적용' }))
  await waitFor(() => expect(api.getWalletTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ direction: 'WITHDRAWAL', page: 1 }), expect.any(AbortSignal)))
  api.getWalletTransactions.mockClear()
  await visitor.click(screen.getByRole('button', { name: '2페이지' }))
  await waitFor(() => expect(api.getWalletTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ direction: 'WITHDRAWAL', page: 2 }), expect.any(AbortSignal)))
})

test('important-only and hidden modes reset the episode page and use explicit server filters', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?page=3']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()

  await visitor.click(screen.getByRole('button', { name: '중요 거래만 보기' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({
    important: true, page: 1, visibility: 'VISIBLE',
  }), expect.any(AbortSignal)))

  await visitor.click(screen.getByRole('button', { name: '숨김 거래' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({
    page: 1, visibility: 'HIDDEN',
  }), expect.any(AbortSignal)))
  expect(api.getEpisodes.mock.calls.at(-1)?.[0].important).toBeUndefined()
})

test('card flag controls are optimistic, episode-scoped, and block repeated clicks while pending', async () => {
  const visitor = userEvent.setup()
  let current = { ...episode }
  let resolveUpdate: ((value: unknown) => void) | undefined
  api.getEpisodes.mockImplementation(async () => ({ items: [current], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false }))
  api.updateEpisode.mockImplementation((id: string) => new Promise((resolve) => { resolveUpdate = resolve }).then(() => {
    current = { ...current, important: true }
    return { episodeId: id, important: true, hidden: false, importantUsage: { current: 1, limit: 100, unlimited: false } }
  }))
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  const button = await screen.findByRole('button', { name: '중요 거래로 표시' })
  await visitor.click(button)
  expect(button.getAttribute('aria-pressed')).toBe('true')
  expect((button as HTMLButtonElement).disabled).toBe(true)
  await visitor.click(button)
  expect(api.updateEpisode).toHaveBeenCalledTimes(1)
  resolveUpdate?.({})
  await waitFor(() => expect((screen.getByRole('button', { name: '중요 거래 해제' }) as HTMLButtonElement).disabled).toBe(false))
})

test('free-plan important limit rolls the optimistic star back and shows dedicated copy', async () => {
  const visitor = userEvent.setup()
  api.updateEpisode.mockRejectedValue(new ApiResponseError('TradingJournalApiError', {
    code: 'TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED', details: { current: 100, limit: 100 },
    message: 'limit', status: 409,
  }))
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '중요 거래로 표시' }))
  expect((await screen.findByRole('alert')).textContent).toContain('무료 플랜은 중요 거래를 최대 100개까지 보관할 수 있습니다')
  expect(screen.getByRole('button', { name: '중요 거래로 표시' }).getAttribute('aria-pressed')).toBe('false')
})

test('a date group expands hidden trades in the active group timezone and can restore them inline', async () => {
  const visitor = userEvent.setup()
  const hiddenEpisode = { ...episode, hidden: true, id: 'hidden-1', symbol: 'ETHUSDT' }
  api.getHiddenEpisodeCounts.mockResolvedValue({ groupTimeZone: resolveJournalGroupTimeZone(), counts: [{ date: '2026-09-18', count: 1 }] })
  api.getEpisodes.mockResolvedValue({ items: [episode], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false })
  api.getEpisodeCursor.mockResolvedValueOnce({ items: [hiddenEpisode], nextCursor: null, hasMore: false })
    .mockResolvedValue({ items: [], nextCursor: null, hasMore: false })
  api.updateEpisode.mockResolvedValue({
    episodeId: hiddenEpisode.id, important: false, hidden: false,
    importantUsage: { current: 0, limit: 100, unlimited: false },
  })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 1개 보기' }))
  expect(await screen.findByText('ETHUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenCalledWith(expect.objectContaining({
    ...journalEpisodeGroupRange('2026-09-18', 'day', resolveJournalGroupTimeZone()),
    limit: 10, visibility: 'HIDDEN',
  }))
  await visitor.click(screen.getAllByRole('button', { name: '거래 표시 메뉴' })[1])
  await visitor.click(screen.getByRole('menuitemcheckbox', { name: '숨김 해제' }))
  await waitFor(() => expect(screen.queryByText('ETHUSDT')).toBeNull())
  expect(api.updateEpisode).toHaveBeenCalledWith('hidden-1', { hidden: false })
  expect(api.getEpisodeCursor).toHaveBeenCalledTimes(2)
})

test('weekly hidden expansion uses a seven-day cursor range and nextCursor for more results', async () => {
  const visitor = userEvent.setup()
  const first = { ...episode, hidden: true, id: 'hidden-week-1', symbol: 'ETHUSDT' }
  const second = { ...episode, hidden: true, id: 'hidden-week-2', symbol: 'SOLUSDT' }
  api.getHiddenEpisodeCounts.mockResolvedValue({
    groupTimeZone: resolveJournalGroupTimeZone(), counts: [{ date: '2026-09-18', count: 2 }],
  })
  api.getEpisodeCursor
    .mockResolvedValueOnce({ items: [first], nextCursor: 'week-cursor-1', hasMore: true })
    .mockResolvedValueOnce({ items: [second], nextCursor: null, hasMore: false })
  render(<MemoryRouter initialEntries={['/trading-journal?group=week']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 2개 보기' }))
  expect(await screen.findByText('ETHUSDT')).toBeTruthy()
  const expectedRange = journalEpisodeGroupRange('2026-09-14', 'week', resolveJournalGroupTimeZone())
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(1, expect.objectContaining({
    ...expectedRange, limit: 10, visibility: 'HIDDEN',
  }))
  expect(api.getEpisodeCursor.mock.calls[0][0]).not.toHaveProperty('page')
  expect(api.getEpisodeCursor.mock.calls[0][0]).not.toHaveProperty('size')

  await visitor.click(screen.getByRole('button', { name: '숨긴 거래 더 보기' }))
  expect(await screen.findByText('SOLUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(2, expect.objectContaining({ cursor: 'week-cursor-1' }))
})

test('a day hidden group retries a failed next cursor with its saved cutoff range and items', async () => {
  const visitor = userEvent.setup()
  const hiddenEpisode = { ...episode, hidden: true, id: 'hidden-day-cutoff', symbol: 'ETHUSDT' }
  const nextHiddenEpisode = { ...episode, hidden: true, id: 'hidden-day-cutoff-next', symbol: 'SOLUSDT' }
  const groupTimeZone = resolveJournalGroupTimeZone()
  const range = journalEpisodeGroupRange('2026-09-18', 'day', groupTimeZone)
  const earliestAllowedAt = range.fromEpochMs + 60 * 60 * 1_000
  api.getEpisodes.mockResolvedValue({ items: [episode], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false })
  api.getHiddenEpisodeCounts.mockResolvedValue({ groupTimeZone, counts: [{ date: '2026-09-18', count: 1 }] })
  api.getEpisodeCursor
    .mockRejectedValueOnce(new ApiResponseError('TradingJournalApiError', {
      code: 'TRADING_JOURNAL_POLICY_RANGE_EXCEEDED', details: { earliestAllowedAt }, message: 'retention', status: 422,
    }))
    .mockImplementationOnce(async (filters: { fromEpochMs: number }) => {
      if (filters.fromEpochMs < earliestAllowedAt + 5_000) throw new Error('cutoff advanced')
      return { items: [hiddenEpisode], nextCursor: 'day-cutoff-next', hasMore: true }
    })
    .mockRejectedValueOnce(new Error('temporary network failure'))
    .mockResolvedValueOnce({ items: [nextHiddenEpisode], nextCursor: null, hasMore: false })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 1개 보기' }))
  expect(await screen.findByText('ETHUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenCalledTimes(2)
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(1, expect.objectContaining({ ...range, visibility: 'HIDDEN' }))
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(2, expect.objectContaining({
    fromEpochMs: earliestAllowedAt + 5_000, toEpochMs: range.toEpochMs, visibility: 'HIDDEN',
  }))
  await visitor.click(screen.getByRole('button', { name: '숨긴 거래 더 보기' }))
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByText('ETHUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(3, expect.objectContaining({
    cursor: 'day-cutoff-next', fromEpochMs: earliestAllowedAt + 5_000, toEpochMs: range.toEpochMs,
  }))
  await visitor.click(screen.getByRole('button', { name: '다시 불러오기' }))
  expect(await screen.findByText('SOLUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(4, expect.objectContaining({
    cursor: 'day-cutoff-next', fromEpochMs: earliestAllowedAt + 5_000, toEpochMs: range.toEpochMs,
  }))
  expect(screen.getAllByText('ETHUSDT')).toHaveLength(1)
})

test('a week hidden group clamps the policy cutoff once without a retry loop', async () => {
  const visitor = userEvent.setup()
  const hiddenEpisode = { ...episode, hidden: true, id: 'hidden-week-cutoff', symbol: 'SOLUSDT' }
  const groupTimeZone = resolveJournalGroupTimeZone()
  const range = journalEpisodeGroupRange('2026-09-14', 'week', groupTimeZone)
  const earliestAllowedAt = range.fromEpochMs + 2 * 24 * 60 * 60 * 1_000
  api.getHiddenEpisodeCounts.mockResolvedValue({ groupTimeZone, counts: [{ date: '2026-09-18', count: 1 }] })
  api.getEpisodeCursor
    .mockRejectedValueOnce(new ApiResponseError('TradingJournalApiError', {
      code: 'TRADING_JOURNAL_POLICY_RANGE_EXCEEDED', details: { earliestAllowedAt: new Date(earliestAllowedAt).toISOString() }, message: 'retention', status: 422,
    }))
    .mockResolvedValueOnce({ items: [hiddenEpisode], nextCursor: null, hasMore: false })
  render(<MemoryRouter initialEntries={['/trading-journal?group=week']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 1개 보기' }))
  expect(await screen.findByText('SOLUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenCalledTimes(2)
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(1, expect.objectContaining({ ...range, visibility: 'HIDDEN' }))
  expect(api.getEpisodeCursor).toHaveBeenNthCalledWith(2, expect.objectContaining({
    fromEpochMs: earliestAllowedAt + 5_000, toEpochMs: range.toEpochMs, visibility: 'HIDDEN',
  }))
})

test('an open hidden panel refreshes from the first cursor after mutation without offset gaps or duplicates', async () => {
  const visitor = userEvent.setup()
  const first = { ...episode, hidden: true, id: 'hidden-refresh-1', symbol: 'ETHUSDT' }
  const second = { ...episode, hidden: true, id: 'hidden-refresh-2', symbol: 'SOLUSDT' }
  const third = { ...episode, hidden: true, id: 'hidden-refresh-3', symbol: 'XRPUSDT' }
  api.getHiddenEpisodeCounts.mockResolvedValue({
    groupTimeZone: resolveJournalGroupTimeZone(), counts: [{ date: '2026-09-18', count: 3 }],
  })
  api.getEpisodeCursor
    .mockResolvedValueOnce({ items: [first, second], nextCursor: 'cursor-after-two', hasMore: true })
    .mockResolvedValueOnce({ items: [{ ...first, important: true }, second], nextCursor: 'cursor-after-two', hasMore: true })
    .mockResolvedValueOnce({ items: [third], nextCursor: null, hasMore: false })
  api.updateEpisode.mockResolvedValue({
    episodeId: first.id, important: true, hidden: true,
    importantUsage: { current: 1, limit: 100, unlimited: false },
  })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 3개 보기' }))
  const importantButtons = await screen.findAllByRole('button', { name: '중요 거래로 표시' })
  await visitor.click(importantButtons[1])
  await waitFor(() => expect(api.getEpisodeCursor).toHaveBeenCalledTimes(2))
  expect(api.getEpisodeCursor.mock.calls[1][0].cursor).toBeUndefined()
  expect(screen.getAllByText('ETHUSDT')).toHaveLength(1)
  expect(screen.getAllByText('SOLUSDT')).toHaveLength(1)

  await visitor.click(screen.getByRole('button', { name: '숨긴 거래 더 보기' }))
  expect(await screen.findByText('XRPUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor.mock.calls[2][0].cursor).toBe('cursor-after-two')
  expect(screen.getAllByText('ETHUSDT')).toHaveLength(1)
})

test('hiding a visible trade refreshes the open date panel and hidden count without duplicates', async () => {
  const visitor = userEvent.setup()
  const hiddenEpisode = { ...episode, hidden: true, id: 'already-hidden', symbol: 'ETHUSDT' }
  let visibleHidden = false
  api.getEpisodes.mockImplementation(async () => visibleHidden
    ? { items: [], page: 1, size: 10, totalItems: 0, totalPages: 0, hasPrevious: false, hasNext: false }
    : { items: [episode], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false })
  api.getHiddenEpisodeCounts.mockImplementation(async () => ({
    groupTimeZone: resolveJournalGroupTimeZone(),
    counts: [{ date: '2026-09-18', count: visibleHidden ? 2 : 1 }],
  }))
  api.getEpisodeCursor
    .mockResolvedValueOnce({ items: [hiddenEpisode], nextCursor: null, hasMore: false })
    .mockImplementation(async () => ({
      items: [{ ...episode, hidden: true }, hiddenEpisode], nextCursor: null, hasMore: false,
    }))
  api.updateEpisode.mockImplementation(async (id: string) => {
    visibleHidden = true
    return {
      episodeId: id, important: false, hidden: true,
      importantUsage: { current: 0, limit: 100, unlimited: false },
    }
  })
  render(<MemoryRouter initialEntries={['/trading-journal?historyDate=2026-09-18']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 1개 보기' }))
  await visitor.click(screen.getAllByRole('button', { name: '거래 표시 메뉴' })[0])
  await visitor.click(screen.getByRole('menuitemcheckbox', { name: '거래 숨기기' }))
  await waitFor(() => expect(api.getEpisodeCursor).toHaveBeenCalledTimes(2))
  expect(await screen.findByRole('button', { name: '숨긴 거래 2개 접기' })).toBeTruthy()
  expect(screen.getAllByText('BTCUSDT')).toHaveLength(1)
  expect(screen.getAllByText('ETHUSDT')).toHaveLength(1)
})

test('a selected date with zero visible and hidden trades still renders its recoverable group', async () => {
  const visitor = userEvent.setup()
  const hiddenEpisode = { ...episode, hidden: true, id: 'hidden-only', symbol: 'ADAUSDT' }
  api.getEpisodes.mockResolvedValue({
    items: [], page: 1, size: 10, totalItems: 0, totalPages: 0, hasPrevious: false, hasNext: false,
  })
  api.getHiddenEpisodeCounts.mockResolvedValue({
    groupTimeZone: resolveJournalGroupTimeZone(), counts: [{ date: '2026-09-18', count: 1 }],
  })
  api.getEpisodeCursor.mockResolvedValue({ items: [hiddenEpisode], nextCursor: null, hasMore: false })
  render(<MemoryRouter initialEntries={['/trading-journal?historyDate=2026-09-18']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  const expander = await screen.findByRole('button', { name: '숨긴 거래 1개 보기' })
  await visitor.click(expander)
  await waitFor(() => expect(api.getEpisodeCursor).toHaveBeenCalledTimes(1))
  expect(await screen.findByText('ADAUSDT')).toBeTruthy()
})

test('an empty unfiltered visible page reports the hidden total and opens recovery mode', async () => {
  const visitor = userEvent.setup()
  api.getEpisodes.mockImplementation(async (filters: { visibility?: string }) => filters.visibility === 'HIDDEN'
    ? { items: [{ ...episode, hidden: true }], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false }
    : { items: [], page: 1, size: 10, totalItems: 0, totalPages: 0, hasPrevious: false, hasNext: false })
  api.getHiddenEpisodeCounts.mockResolvedValue({
    groupTimeZone: resolveJournalGroupTimeZone(),
    counts: [{ date: '2026-09-18', count: 2 }, { date: '2026-09-17', count: 1 }],
  })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  expect(await screen.findByText(/숨긴 거래가 3개 있습니다/)).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '숨김 거래 보기' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({
    page: 1, visibility: 'HIDDEN',
  }), expect.any(AbortSignal)))
})

test('hiding the last episode on a page refetches and corrects the now-empty page', async () => {
  const visitor = userEvent.setup()
  let hidden = false
  api.getEpisodes.mockImplementation(async (filters: { page: number }) => {
    if (filters.page === 3) return hidden
      ? { items: [], page: 3, size: 10, totalItems: 20, totalPages: 2, hasPrevious: true, hasNext: false }
      : { items: [episode], page: 3, size: 10, totalItems: 21, totalPages: 3, hasPrevious: true, hasNext: false }
    return { items: [{ ...episode, id: 'page-2' }], page: 2, size: 10, totalItems: 20, totalPages: 2, hasPrevious: true, hasNext: false }
  })
  api.updateEpisode.mockImplementation(async (id: string) => {
    hidden = true
    return { episodeId: id, important: false, hidden: true, importantUsage: { current: 0, limit: 100, unlimited: false } }
  })
  render(<MemoryRouter initialEntries={['/trading-journal?page=3']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '거래 표시 메뉴' }))
  await visitor.click(screen.getByRole('menuitemcheckbox', { name: '거래 숨기기' }))
  await waitFor(() => expect(api.getEpisodes.mock.calls.some((call) => call[0].page === 2)).toBe(true))
})

test('summary period refreshes only the summary and preserves list pages and date filters', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?historyDate=2026-09-18&page=2&ledgerPage=3']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getSummary.mockClear()
  api.getWalletTransactions.mockClear()

  const period = createPresetJournalSummaryPeriod('3m')
  const expected = journalSummaryPeriodToEpochRange(period)
  await visitor.click(screen.getByRole('button', { name: '3개월' }))

  await waitFor(() => expect(api.getSummary).toHaveBeenCalledWith(expected.fromEpochMs, expected.toEpochMs, expect.any(AbortSignal)))
  expect(api.getEpisodes).not.toHaveBeenCalled()
  expect(api.getLedger).not.toHaveBeenCalled()
  expect(api.getWalletTransactions).not.toHaveBeenCalled()
  expect((screen.getByLabelText('시작일') as HTMLInputElement).value).toBe(period.from)
  expect((screen.getByLabelText('종료일') as HTMLInputElement).value).toBe(period.to)
})

test('history date is independent, resets list pages, and clearing returns to full history', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?page=3&ledgerPage=2']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getWalletTransactions.mockClear()
  fireEvent.change(screen.getByLabelText('매매내역 날짜'), { target: { value: '2026-09-18' } })
  await visitor.click(screen.getByRole('button', { name: '필터 적용' }))
  const expected = historyDateToEpochRange('2026-09-18')
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({ ...expected, page: 1 }), expect.any(AbortSignal)))
  expect(api.getLedger).not.toHaveBeenCalled()
  expect(api.getWalletTransactions).not.toHaveBeenCalled()

  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ ...expected, page: 1 }), expect.any(AbortSignal)))
  await visitor.click(screen.getByRole('button', { name: '입출금' }))
  await waitFor(() => expect(api.getWalletTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ ...expected, page: 1 }), expect.any(AbortSignal)))

  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getWalletTransactions.mockClear()
  await visitor.click(screen.getByRole('button', { name: '날짜 해제' }))
  await waitFor(() => expect(api.getWalletTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
  expect(api.getEpisodes).not.toHaveBeenCalled()
  expect(api.getLedger).not.toHaveBeenCalled()
  await visitor.click(screen.getByRole('button', { name: '포지션' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
  expect(api.getEpisodes.mock.calls.at(-1)?.[0]).not.toHaveProperty('fromEpochMs')
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
  expect(api.getLedger.mock.calls.at(-1)?.[0]).not.toHaveProperty('toEpochMs')
  expect(api.getWalletTransactions.mock.calls.at(-1)?.[0]).not.toHaveProperty('fromEpochMs')
})

test('invalid directly entered history dates show an actionable error without requesting data', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getWalletTransactions.mockClear()
  const dateInput = screen.getByLabelText('매매내역 날짜') as HTMLInputElement
  vi.spyOn(dateInput, 'validity', 'get').mockReturnValue({ badInput: true } as ValidityState)
  fireEvent.input(dateInput)
  await visitor.click(screen.getByRole('button', { name: '필터 적용' }))
  expect(screen.getByRole('alert').textContent).toContain('YYYY-MM-DD')
  expect(api.getEpisodes).not.toHaveBeenCalled()
  expect(api.getLedger).not.toHaveBeenCalled()
  expect(api.getWalletTransactions).not.toHaveBeenCalled()
})

test('an out-of-range page safely recovers to the last valid page', async () => {
  api.getEpisodes.mockImplementation(async (filters: { page: number }) => filters.page === 5
    ? { items: [], page: 5, size: 10, totalItems: 12, totalPages: 2, hasPrevious: true, hasNext: false }
    : { items: [episode], page: 2, size: 10, totalItems: 12, totalPages: 2, hasPrevious: true, hasNext: false })
  render(<MemoryRouter initialEntries={['/trading-journal?page=5']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  await waitFor(() => expect(api.getEpisodes.mock.calls.some((call) => call[0].page === 2)).toBe(true))
  expect(api.getEpisodes.mock.calls.map((call) => call[0].page)).toEqual([5, 4, 2, 1])
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
})

test('a position filter resets only the position page while ledger pagination remains independent', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?page=3&ledgerPage=2']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  const symbolInput = screen.getByLabelText('심볼')
  await visitor.clear(symbolInput)
  await visitor.type(symbolInput, 'ETHUSDT')
  await visitor.click(screen.getByRole('button', { name: '필터 적용' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1, symbol: 'ETHUSDT' }), expect.any(AbortSignal)))
  expect(api.getLedger).not.toHaveBeenCalled()
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
})

test('active sync is restored from the connection and renders server window progress', async () => {
  api.getConnection.mockResolvedValue({ exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE', lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id', journalTier: 'FREE', limits: { historyYears: 1, maxFills: 10_000, maxLedgerEvents: 15_000 } })
  api.getSync.mockResolvedValue(sync)
  render(<MemoryRouter initialEntries={['/trading-journal?summaryFrom=2026-09-01&summaryTo=2026-09-30&summaryRange=custom']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('3 / 8')).toBeTruthy()
  expect(api.getSync).toHaveBeenCalledWith('sync-id', expect.any(AbortSignal))
  expect(screen.getByText('요청 결과 확인 필요')).toBeTruthy()
  expect(screen.getByText('REQUEST_UNCERTAIN')).toBeTruthy()
  expect(screen.getByText('매매일지 무료')).toBeTruthy()
  expect(screen.getByText('최근 1년')).toBeTruthy()
  expect(screen.getByText(/^실제 입금 archive/)).toBeTruthy()
  expect(screen.getByText(/^실제 출금 archive/)).toBeTruthy()
  expect(screen.getByText('가져온 실제 입금')).toBeTruthy()
  expect(screen.getByText('가져온 실제 출금')).toBeTruthy()
})

test('a transient sync status failure retries and reaches the completed state', async () => {
  vi.useFakeTimers()
  try {
    const onSyncSettled = vi.fn()
    const connected = {
      exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
      lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id',
      journalTier: 'FREE', limits: { historyYears: 1, maxFills: 10_000, maxLedgerEvents: 15_000 },
    }
    api.getConnection.mockResolvedValueOnce(connected).mockResolvedValue({ ...connected, activeSyncId: null })
    api.getSync.mockResolvedValueOnce(sync).mockRejectedValueOnce(new RequestTimeoutError())
      .mockResolvedValue({ ...sync, status: 'COMPLETED' })
    function SyncStatus() {
      const flow = useJournalConnectionSync(onSyncSettled)
      return <span>{flow.syncPollStatus}</span>
    }
    render(<SyncStatus />)
    await act(async () => { await Promise.resolve(); await Promise.resolve() })

    await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
    expect(screen.getByText('retrying')).toBeTruthy()
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
    expect(screen.getByText('idle')).toBeTruthy()
    expect(api.getSync).toHaveBeenCalledTimes(3)
    expect(onSyncSettled).toHaveBeenCalledTimes(1)
  } finally {
    vi.useRealTimers()
  }
})

test('a failed initial sync status lookup can be retried without starting a new sync', async () => {
  const visitor = userEvent.setup()
  api.getConnection.mockResolvedValue({
    exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
    lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id',
    journalTier: 'FREE', limits: { historyYears: 1, maxFills: 10_000, maxLedgerEvents: 15_000 },
  })
  api.getSync.mockRejectedValueOnce(new ApiResponseError('TradingJournalApiError', {
    code: 'NOT_FOUND', message: 'Not found', status: 404,
  })).mockResolvedValue(sync)
  const onSyncSettled = vi.fn()
  function SyncStatus() {
    const flow = useJournalConnectionSync(onSyncSettled)
    return <><span>{flow.syncPollStatus}</span><button onClick={flow.retrySyncStatus} type="button">다시 조회</button></>
  }
  render(<SyncStatus />)
  expect(await screen.findByText('error')).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '다시 조회' }))
  await waitFor(() => expect(api.getSync).toHaveBeenCalledTimes(2))
  expect(screen.getByText('idle')).toBeTruthy()
  expect(api.startSync).not.toHaveBeenCalled()
})

test('connected users see only their session-scoped key fingerprint and never receive reusable credentials', async () => {
  render(<MemoryRouter initialEntries={['/trading-journal?summaryFrom=2026-09-01&summaryTo=2026-09-30&summaryRange=custom']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText(/ABCD••••12/)).toBeTruthy()
  expect(screen.queryByLabelText('API Key')).toBeNull()
  expect(screen.queryByLabelText('API Secret')).toBeNull()
  expect(api.getConnection).toHaveBeenCalledWith(expect.any(AbortSignal))
  expect(screen.getByText('매매일지 유료')).toBeTruthy()
  expect(screen.getByText('50,000')).toBeTruthy()
  expect(screen.getByText('100,000')).toBeTruthy()
  expect(screen.queryByText('검색 유료')).toBeNull()
})

test('detail uses one chart with an order-based action navigator and saves a 4,000-character memo flow', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)
  expect(await screen.findByText('매매 액션')).toBeTruthy()
  expect(screen.getByRole('button', { name: /^1진입$/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /추가 진입 1/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /부분 종료 1/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /부분 종료 2/ })).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /전체 종료/ })).toHaveLength(1)
  expect(screen.getAllByText(/chart-/)).toHaveLength(1)
  expect(screen.getAllByRole('button').filter((button) => ['5m', '1h', '4h', '1d', '1w'].includes(button.textContent ?? '')).map((button) => button.textContent)).toEqual(['5m', '1h', '4h', '1d', '1w'])

  await visitor.click(screen.getByRole('button', { name: /부분 종료 2/ }))
  expect(screen.getByText('chart-5m-62600')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '1h' })).toBeNull()
  expect(screen.getByText('0.4')).toBeTruthy()

  await visitor.click(screen.getByRole('button', { name: /전체 종료/ }))
  await visitor.click(screen.getByRole('button', { name: '1h' }))
  expect(screen.getByText('chart-1h-62800')).toBeTruthy()
  expect(screen.getByText('3개 분할 체결')).toBeTruthy()
  expect(screen.getByText(/수량가중 평균가/)).toBeTruthy()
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

test('changing the detail route removes the previous episode before the next request resolves', async () => {
  const visitor = userEvent.setup()
  let resolveNext: (value: unknown) => void = () => undefined
  api.getEpisode.mockImplementation((id: string) => id === '4102'
    ? Promise.resolve({ ...episode, note: '이전 메모', events: detailActions })
    : new Promise((resolve) => { resolveNext = resolve }))
  function NextEpisode() {
    const navigate = useNavigate()
    return <button onClick={() => navigate('/trading-journal/4103')} type="button">다음 거래</button>
  }
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><NextEpisode /><Routes>
    <Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} />
  </Routes></MemoryRouter>)
  expect(await screen.findByRole('textbox', { name: '포지션 메모' })).toHaveProperty('value', '이전 메모')

  await visitor.click(screen.getByRole('button', { name: '다음 거래' }))
  expect(screen.queryByRole('textbox', { name: '포지션 메모' })).toBeNull()
  expect(api.getEpisode).toHaveBeenLastCalledWith('4103', expect.any(AbortSignal))
  await act(async () => { resolveNext({ ...episode, id: '4103', symbol: 'ETHUSDT', note: '다음 메모', events: [] }) })
  expect(await screen.findByRole('textbox', { name: '포지션 메모' })).toHaveProperty('value', '다음 메모')
  expect(screen.getByRole('heading', { name: /ETHUSDT/ })).toBeTruthy()
})

test('detail exposes a compact accessible important action and hide menu with independent persisted states', async () => {
  const visitor = userEvent.setup()
  api.updateEpisode
    .mockResolvedValueOnce({ episodeId: '4102', important: true, hidden: false, importantUsage: { current: 1, limit: 100, unlimited: false } })
    .mockResolvedValueOnce({ episodeId: '4102', important: true, hidden: true, importantUsage: { current: 1, limit: 100, unlimited: false } })
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '중요 거래로 표시' }))
  await waitFor(() => expect(screen.getByRole('button', { name: '중요 거래 해제' }).getAttribute('aria-pressed')).toBe('true'))
  const menuButton = screen.getByRole('button', { name: '거래 표시 메뉴' })
  await visitor.click(menuButton)
  expect(menuButton.getAttribute('aria-expanded')).toBe('true')
  await visitor.click(screen.getByRole('menuitemcheckbox', { name: '거래 숨기기' }))
  await waitFor(() => expect(screen.getByText('숨김')).toBeTruthy())
  await visitor.click(menuButton)
  expect(screen.getByRole('menuitemcheckbox', { name: '숨김 해제' }).getAttribute('aria-checked')).toBe('true')
  expect(api.updateEpisode).toHaveBeenNthCalledWith(1, '4102', { important: true })
  expect(api.updateEpisode).toHaveBeenNthCalledWith(2, '4102', { hidden: true })
  expect(createTranslator('en')('journal.flags.limitError')).toBe('The free plan can retain up to 100 important trades.')
})

test.each([
  ['PROFIT', '수익'],
  ['LOSS', '손실'],
] as const)('%s cards use only the confirmed result label and never infer liquidation', async (result, label) => {
  api.getEpisodes.mockResolvedValue({ items: [{ ...episode, result, netPnl: result === 'PROFIT' ? 95 : -95 }], page: 1, size: 10, totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false })
  render(<MemoryRouter initialEntries={['/trading-journal?summaryFrom=2026-09-01&summaryTo=2026-09-30&summaryRange=custom']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText(label)).toBeTruthy()
  expect(screen.queryByText('강제청산')).toBeNull()
})

const episode = {
  id: '4102', symbol: 'BTCUSDT', positionSide: 'BOTH', direction: 'LONG', status: 'CLOSED',
  openedAt: '2026-09-18T02:15:41.382Z', closedAt: '2026-09-18T03:15:41.382Z', entryQuantity: 0.1, exitQuantity: 0.1,
  averageEntryPrice: 61_000, averageExitPrice: 61_100, realizedPnl: 100, fee: 4, funding: -1, netPnl: 95, pnlAsset: 'USDT',
  commissionByAsset: { USDT: '4' }, financialsComplete: true, fundingAllocationStatus: 'ALLOCATED', result: 'PROFIT', fillCount: 4, notePreview: null,
  important: false, hidden: false,
} as const
const summary = {
  from: '2026-09-01T00:00:00Z', to: '2026-10-01T00:00:00Z', realizedPnl: 100, fee: 4, funding: -1, deposits: 500, withdrawals: 250, netChange: 345,
  cumulativeChanges: [
    { at: '2026-09-10T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 500, withdrawals: 0, netChange: 500, value: 500 },
    { at: '2026-09-18T00:00:00Z', realizedPnl: 0, fee: 0, funding: 0, deposits: 0, withdrawals: 250, netChange: -250, value: 250 },
  ],
}
const ledgerEvent = { id: '81', transactionId: '99123', eventType: 'FUTURES_WALLET_TRANSFER', incomeType: 'TRANSFER', asset: 'USDT', symbol: null, amount: 500, occurredAtEpochMs: 1_789_691_402_123, occurredAt: '2026-09-18T03:10:02.123Z' }
const walletTransaction = {
  id: 'wallet-1', direction: 'WITHDRAWAL', asset: 'USDT', amount: 250, withdrawalFee: 1,
  network: 'TRON', status: 'COMPLETED', occurredAtEpochMs: 1_789_691_402_123,
  occurredAt: '2026-09-18T03:10:02.123Z', completedAt: '2026-09-18T03:13:02.123Z',
  txId: 'fixture-tx', address: 'bc1q-private-address',
}
const detailActions = [
  action('entry', 1, 'INITIAL_ENTRY', '9001', 61_000, 0.1, ['5m', '1h', '4h', '1d', '1w']),
  action('add', 2, 'SCALE_IN', '9002', 61_200, 0.2, ['5m']),
  action('partial-1', 3, 'PARTIAL_EXIT', '9003', 62_400, 0.15, ['5m']),
  action('partial-2', 4, 'PARTIAL_EXIT', '9004', 62_600, 0.1, ['5m'], 0.4),
  action('final', 5, 'FINAL_EXIT', '9005', 62_800, 0.4, ['5m', '1h', '4h', '1d', '1w'], 0, 3),
]
function action(id: string, sequence: number, type: 'INITIAL_ENTRY' | 'SCALE_IN' | 'PARTIAL_EXIT' | 'FINAL_EXIT', orderId: string,
  averagePrice: number, quantity: number, timeframes: string[], positionQuantityAfter = quantity, fillCount = 1) {
  return {
    id, sequence, type, orderId, orderSide: type === 'INITIAL_ENTRY' || type === 'SCALE_IN' ? 'BUY' : 'SELL',
    executedAtEpochMs: 1_789_691_402_123 + sequence * 60_000, averagePrice, quantity, positionQuantityAfter,
    allocatedRealizedPnl: type === 'PARTIAL_EXIT' || type === 'FINAL_EXIT' ? 10 : 0, allocatedCommission: 0.1,
    fillCount, aggregated: fillCount > 1,
    fills: Array.from({ length: fillCount }, (_, index) => ({
      id: `${id}-${index}`, tradeId: `${id}-trade-${index}`, orderId,
      executedAtEpochMs: 1_789_691_402_123 + sequence * 60_000 + index,
      price: averagePrice, quantity: quantity / fillCount, commission: 0.1 / fillCount,
      realizedPnl: 0, maker: false,
    })),
    charts: timeframes.map((timeframe) => ({
      timeframe, candles: [], markers: [{ id: `${id}-${timeframe}`, eventType: type, executedAtEpochMs: 1_789_691_402_123,
        orderSide: type === 'INITIAL_ENTRY' || type === 'SCALE_IN' ? 'BUY' : 'SELL', price: averagePrice, quantity }],
    })),
  }
}
const sync = {
  syncId: 'sync-id', type: 'INITIAL', status: 'RUNNING', from: '2023-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', importedFills: 0,
  importedLedgerEvents: 0, importedDeposits: 2, importedWithdrawals: 1, errorCode: null, completedWindows: 3, totalWindows: 8,
  windows: [
    { kind: 'TRADE', from: '2023-09-20T00:00:00Z', to: '2024-09-20T00:00:00Z', status: 'IMPORTED', attemptCount: 1, errorCode: null },
    { kind: 'INCOME', from: '2023-09-20T00:00:00Z', to: '2024-09-20T00:00:00Z', status: 'IMPORTED', attemptCount: 1, errorCode: null },
    { kind: 'TRADE', from: '2024-09-20T00:00:00Z', to: '2025-09-20T00:00:00Z', status: 'IMPORTED', attemptCount: 1, errorCode: null },
    { kind: 'INCOME', from: '2024-09-20T00:00:00Z', to: '2025-09-20T00:00:00Z', status: 'REQUEST_UNCERTAIN', attemptCount: 1, errorCode: 'REQUEST_UNCERTAIN' },
    { kind: 'TRADE', from: '2025-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', status: 'POLLING', attemptCount: 1, errorCode: null },
    { kind: 'INCOME', from: '2025-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', status: 'REQUESTED', attemptCount: 0, errorCode: null },
    { kind: 'DEPOSIT', from: '2025-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', status: 'REQUESTED', attemptCount: 0, errorCode: null },
    { kind: 'WITHDRAWAL', from: '2025-09-20T00:00:00Z', to: '2026-09-20T00:00:00Z', status: 'REQUESTED', attemptCount: 0, errorCode: null },
  ], createdAt: '2026-09-20T00:00:00Z', startedAt: '2026-09-20T00:00:01Z', completedAt: null,
}
