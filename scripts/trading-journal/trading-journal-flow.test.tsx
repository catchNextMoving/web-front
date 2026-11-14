// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { ApiResponseError, RequestTimeoutError } from '../../src/shared/api/request.ts'

const api = vi.hoisted(() => ({
  connect: vi.fn(), disconnect: vi.fn(), getConnection: vi.fn(), getEpisode: vi.fn(), getEpisodeCursor: vi.fn(), getEpisodes: vi.fn(), getEpisodeCalendar: vi.fn(),
  getHiddenEpisodeCounts: vi.fn(), getLedger: vi.fn(), getSummary: vi.fn(), getSymbolSummary: vi.fn(), getSync: vi.fn(),
  getWalletTransactions: vi.fn(), saveNote: vi.fn(), startSync: vi.fn(), startHistorySync: vi.fn(), updateEpisode: vi.fn(),
}))
vi.mock('../../src/modules/trading-journal/api/client.ts', () => ({ tradingJournalClient: api }))
vi.mock('../../src/modules/trading-journal/components/JournalCandlestickChart.tsx', () => ({
  JournalCandlestickChart: ({ chart }: { chart: { timeframe: string; markers: Array<{ price: number }> } }) => <div>chart-{chart.timeframe}-{chart.markers[0]?.price}</div>,
}))

import { createTranslator } from '../../src/app/i18n.ts'
import type { AuthUser } from '../../src/modules/auth/api/auth.ts'
import { TradingJournalPage } from '../../src/modules/trading-journal/pages/TradingJournalPage.tsx'
import { TradingJournalDetailPage } from '../../src/modules/trading-journal/pages/TradingJournalDetailPage.tsx'
import { JournalSyncProgress } from '../../src/modules/trading-journal/components/JournalSyncProgress.tsx'
import { JournalTradeStatistics } from '../../src/modules/trading-journal/components/JournalTradeStatistics.tsx'
import type { JournalSync } from '../../src/modules/trading-journal/api/tradingJournal.ts'
import { JournalYearCalendar } from '../../src/modules/trading-journal/components/JournalYearCalendar.tsx'
import { useJournalConnectionSync } from '../../src/modules/trading-journal/model/useJournalConnectionSync.ts'
import { createPresetJournalSummaryPeriod, journalSummaryPeriodToEpochRange } from '../../src/modules/trading-journal/model/journalPeriod.ts'
import { historyDateToEpochRange } from '../../src/modules/trading-journal/model/historyDate.ts'
import { journalEpisodeGroupRange } from '../../src/modules/trading-journal/model/journalEpisodeGroups.ts'
import { resolveJournalGroupTimeZone } from '../../src/modules/trading-journal/model/journalTimeZone.ts'

const t = createTranslator('ko')
const user: AuthUser = { accountTier: 'FREE', email: 'journal@example.com', emailVerified: true, id: 'journal-user', name: 'Journal User', provider: 'google' }
const chrome = { locale: 'ko' as const, onGoogleLogin: vi.fn(), onLocaleChange: vi.fn(), onLogout: vi.fn(), onWorkspaceClick: vi.fn(), t, user }

beforeEach(() => {
  vi.resetAllMocks()
  api.getConnection.mockResolvedValue({
    exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
    lastSyncedAt: '2026-09-20T00:00:00Z', connectedAt: '2026-09-19T00:00:00Z', activeSyncId: null,
    journalTier: 'PAID', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
  })
  api.getEpisodes.mockResolvedValue({ items: [episode], page: 1, size: 10, totalItems: 21, totalPages: 3, hasPrevious: false, hasNext: true })
  api.getEpisodeCalendar.mockImplementation(async ({ year, groupTimeZone }: { year: number; groupTimeZone: string }) => ({
    year, groupTimeZone, days: ['2026-09-18'].map((date) => ({ date,
      ...historyDateToEpochRange(date, groupTimeZone), episodeCount: 1, netPnlByAsset: { USDT: 95 } })),
  }))
  api.getEpisodeCursor.mockResolvedValue({ items: [], nextCursor: null, hasMore: false })
  api.getHiddenEpisodeCounts.mockResolvedValue({ groupTimeZone: 'Asia/Seoul', counts: [] })
  api.getLedger.mockResolvedValue({ items: [ledgerEvent], page: 1, size: 10, totalItems: 21, totalPages: 3, hasPrevious: false, hasNext: true })
  api.getWalletTransactions.mockResolvedValue({ items: [walletTransaction], page: 1, size: 10, totalItems: 21, totalPages: 3, hasPrevious: false, hasNext: true })
  api.getSummary.mockResolvedValue(summary)
  api.getSymbolSummary.mockResolvedValue({ items: [
    { symbol: 'BTCUSDT', pnlAsset: 'USDT', closedEpisodeCount: 3, grossProfit: 13, grossLoss: 4, netPnl: 9, incompleteFinancialEpisodeCount: 1 },
    { symbol: 'BTCUSDT', pnlAsset: 'BNB', closedEpisodeCount: 1, grossProfit: 0, grossLoss: 2, netPnl: -2, incompleteFinancialEpisodeCount: 0 },
  ] })
  api.getEpisode.mockResolvedValue({ ...episode, averageEntryPrice: 61_000, averageExitPrice: 61_100, note: '기존 메모', events: detailActions })
  api.saveNote.mockResolvedValue(undefined)
  api.startSync.mockResolvedValue(sync)
  api.startHistorySync.mockResolvedValue({ ...sync, type: 'BACKFILL' })
  api.disconnect.mockResolvedValue(undefined)
  api.updateEpisode.mockImplementation(async (id: string, input: { important?: boolean; hidden?: boolean }) => ({
    episodeId: id,
    important: input.important ?? episode.important,
    hidden: input.hidden ?? episode.hidden,
    importantUsage: { current: input.important ? 1 : 0, limit: 100, unlimited: false },
  }))
})
afterEach(() => { cleanup(); vi.clearAllMocks() })

const tradePerformance = { tradeCount: 10, winningTradeCount: 6, losingTradeCount: 3,
  breakevenTradeCount: 1, winRate: 60, incompleteFinancialTradeCount: 1 }
const tradeStatistics = { total: tradePerformance, longTrades: { ...tradePerformance, tradeCount: 7, winRate: 71.43 },
  shortTrades: { ...tradePerformance, tradeCount: 3, winRate: 33.33 } }

function metricValue(region: HTMLElement, label: string) {
  const value = within(region).getByText(label).parentElement?.querySelector('dd')
  return value?.querySelector('strong')?.textContent ?? value?.textContent
}

test('overview shows retained totals separately from sync imports and preserves values over the policy limit', async () => {
  const connection = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connection, storedFills: 60_001, storedFinancialEvents: 120_002 })
  api.startSync.mockResolvedValue({ ...sync, importedFills: 2, storedFills: 60_101, storedFinancialEvents: 120_102 })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  const storage = await screen.findByRole('region', { name: '매매일지 유료' })
  expect(metricValue(storage, '체결 보관')).toBe('60,001 / 50,000')
  expect(metricValue(storage, '금융 원장 보관')).toBe('120,002 / 100,000')
  fireEvent.click(screen.getByRole('button', { name: '지금 동기화' }))
  await waitFor(() => expect(metricValue(storage, '체결 보관')).toBe('60,101 / 50,000'))
  expect(screen.getByText('가져온 체결').parentElement?.querySelector('dd')?.textContent).toBe('2')
})

test('old responses keep retention limits without inventing current usage and omit trade statistics', async () => {
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  await screen.findByText('BTCUSDT')
  const policy = screen.getByRole('region', { name: '매매일지 유료' })
  expect(metricValue(policy, '체결 보관')).toBe('50,000')
  expect(metricValue(policy, '금융 원장 보관')).toBe('100,000')
  expect(screen.queryByRole('region', { name: '기간별 매매 통계' })).toBeNull()
})

test('empty retained totals are shown as zero without a sync job', async () => {
  const connection = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connection, storedFills: 0, storedFinancialEvents: 0 })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  const storage = await screen.findByRole('region', { name: '매매일지 유료' })
  expect(metricValue(storage, '체결 보관')).toBe('0 / 50,000')
  expect(metricValue(storage, '금융 원장 보관')).toBe('0 / 100,000')
})

test.each(['ko', 'en'] as const)('statistics distinguish an empty direction from a 0%% win rate in %s', (locale) => {
  const translator = createTranslator(locale)
  render(<JournalTradeStatistics locale={locale} refreshing={false} t={translator} statistics={{
    total: { ...tradePerformance, winRate: 0 },
    longTrades: { ...tradePerformance, tradeCount: 0, winRate: null },
    shortTrades: { ...tradePerformance, winRate: 0 },
  }} />)
  const statistics = screen.getByRole('region', { name: translator('journal.statistics.title') })
  expect(metricValue(statistics, translator('journal.statistics.longWinRate'))).toBe('—')
  expect(metricValue(statistics, translator('journal.statistics.shortWinRate'))).toBe('0%')
  const pies = statistics.querySelectorAll('span[aria-hidden="true"]')
  expect(pies).toHaveLength(3)
  expect(pies[1].getAttribute('data-empty')).toBe('true')
  expect(pies[2].getAttribute('style')).toContain('0%')
})

test('period statistics render server counts and percentage rates with incomplete-fee guidance', async () => {
  api.getSummary.mockResolvedValue({ ...summary, tradeStatistics })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  const statistics = await screen.findByRole('region', { name: '기간별 매매 통계' })
  expect(metricValue(statistics, '총 매매 횟수')).toBe('10')
  expect(within(statistics).getAllByText('6승 / 3패')).toHaveLength(3)
  expect(metricValue(statistics, '롱 횟수')).toBe('7')
  expect(metricValue(statistics, '숏 횟수')).toBe('3')
  expect(metricValue(statistics, '전체 승률')).toBe('60%')
  expect(metricValue(statistics, '롱 승률')).toBe('71.43%')
  expect(metricValue(statistics, '숏 승률')).toBe('33.33%')
  const explanation = within(statistics).getByRole('button', { name: t('journal.statistics.info') })
  expect(explanation.hasAttribute('title')).toBe(false)
  expect(statistics.querySelector(`#${explanation.getAttribute('aria-describedby')}`)?.textContent).toContain('미반영된 매매 1회')
  const totalPie = within(statistics).getByText('전체 승률').parentElement?.querySelector('span[aria-hidden="true"]')
  expect(totalPie?.getAttribute('style')).toContain('60%')
})

test('empty statistics show zero counts, undefined win rates and an empty-state message', async () => {
  const empty = { tradeCount: 0, winningTradeCount: 0, losingTradeCount: 0, breakevenTradeCount: 0,
    winRate: null, incompleteFinancialTradeCount: 0 }
  api.getSummary.mockResolvedValue({ ...summary, tradeStatistics: { total: empty, longTrades: empty, shortTrades: empty } })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  const statistics = await screen.findByRole('region', { name: '기간별 매매 통계' })
  expect(metricValue(statistics, '총 매매 횟수')).toBe('0')
  expect(metricValue(statistics, '전체 승률')).toBe('—')
  expect(metricValue(statistics, '롱 승률')).toBe('—')
  expect(metricValue(statistics, '숏 승률')).toBe('—')
  const explanation = within(statistics).getByRole('button', { name: t('journal.statistics.info') })
  expect(statistics.querySelector(`#${explanation.getAttribute('aria-describedby')}`)?.textContent).toContain('이 기간에 최종 청산된 매매가 없습니다.')
})

test('period changes clear prior trade numbers while loading and use the next server statistics', async () => {
  let resolveSummary!: (value: typeof summary & { tradeStatistics: typeof tradeStatistics }) => void
  api.getSummary.mockResolvedValueOnce({ ...summary, tradeStatistics })
    .mockImplementationOnce(() => new Promise((resolve) => { resolveSummary = resolve }))
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  const statistics = await screen.findByRole('region', { name: '기간별 매매 통계' })
  fireEvent.click(screen.getByRole('button', { name: '3개월' }))
  await waitFor(() => expect(metricValue(statistics, '총 매매 횟수')).toBe('—'))
  expect(metricValue(statistics, '전체 승률')).toBe('—')
  await act(async () => resolveSummary({ ...summary,
    tradeStatistics: { ...tradeStatistics, total: { ...tradePerformance, tradeCount: 20, winRate: 0 } } }))
  expect(metricValue(statistics, '총 매매 횟수')).toBe('20')
  expect(metricValue(statistics, '전체 승률')).toBe('0%')
  expect(api.getSummary).toHaveBeenLastCalledWith(expect.objectContaining({
    fromEpochMs: expect.any(Number), toEpochMs: expect.any(Number),
  }), expect.any(AbortSignal))
})

test('summary error offers a retry that restores trade statistics', async () => {
  api.getSummary.mockRejectedValueOnce(new TypeError('network')).mockResolvedValue({ ...summary, tradeStatistics })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  const error = await screen.findByText(t('journal.summary.errorTitle'))
  fireEvent.click(within(error.parentElement!).getByRole('button', { name: t('journal.episodes.retry') }))
  expect(await screen.findByRole('region', { name: '기간별 매매 통계' })).toBeTruthy()
})

test.each(['PARTIALLY_COMPLETED', 'COMPLETED', 'FAILED'])(
  'polling updates retained totals and %s replaces them with refreshed retention counts', async (status) => {
  const connection = await api.getConnection()
  api.getConnection.mockResolvedValueOnce({ ...connection, activeSyncId: sync.syncId, storedFills: 90, storedFinancialEvents: 190 })
    .mockResolvedValue({ ...connection, storedFills: 100, storedFinancialEvents: 200 })
  api.getSync.mockResolvedValueOnce({ ...sync, storedFills: 120, storedFinancialEvents: 220 })
    .mockResolvedValue({ ...sync, status, storedFills: 130, storedFinancialEvents: 230 })
  const settled = vi.fn()
  function Harness() {
    const flow = useJournalConnectionSync(settled)
    return <output>{flow.connection?.storedFills}/{flow.connection?.storedFinancialEvents}</output>
  }
  vi.useFakeTimers()
  try {
    render(<Harness />)
    await act(async () => { await Promise.resolve() })
    expect(screen.getByText('120/220')).toBeTruthy()
    await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
    expect(screen.getByText('100/200')).toBeTruthy()
    expect(settled).toHaveBeenCalledTimes(1)
    expect(api.getSync).toHaveBeenCalledTimes(2)
  } finally { vi.useRealTimers() }
})

test('market tabs keep futures selected and spot unavailable without changing journal requests', async () => {
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  const markets = screen.getByRole('tablist', { name: '거래 유형' })
  expect(within(markets).getByRole('tab', { name: '선물' }).getAttribute('aria-selected')).toBe('true')
  const spot = within(markets).getByRole('tab', { name: '현물 준비 중' }) as HTMLButtonElement
  expect(spot.disabled).toBe(true)
  expect(spot.getAttribute('aria-selected')).toBe('false')
  expect(screen.getByRole('tabpanel', { name: '선물' })).toBeTruthy()
  expect(screen.getByText('현재 선물 거래내역만 이용 가능합니다.')).toBeTruthy()
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({ page: 1, visibility: 'VISIBLE' }), expect.any(AbortSignal))
  expect(createTranslator('en')('journal.market.futuresOnly')).toBe('Only futures trade history is available for now.')
})

test.each(['episodes', 'symbols', 'ledger', 'wallet'])('unregistered %s view locks all history controls and makes no history requests', async (tab) => {
  const visitor = userEvent.setup()
  api.getConnection.mockResolvedValue(null)
  render(<MemoryRouter initialEntries={[`/trading-journal?tab=${tab}`]}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByLabelText('API Key')).toBeTruthy()
  const history = screen.getByRole('group', { name: t('journal.connection.historyRegion') }) as HTMLFieldSetElement
  expect(history.disabled).toBe(true)
  expect(history.hasAttribute('inert')).toBe(true)
  expect(history.getAttribute('aria-describedby')).toBe('journal-history-lock')
  for (const control of history.querySelectorAll('button, input, select')) expect(control.matches(':disabled')).toBe(true)
  await visitor.click(within(history).getByRole('button', { name: '3개월' }))
  expect(within(history).getByRole('button', { name: '1개월' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByText('기간 요약을 불러오지 못했습니다')).toBeNull()
  expect(screen.queryByText('거래 활동을 불러오지 못했습니다.')).toBeNull()
  for (const request of [api.getSummary, api.getEpisodeCalendar, api.getEpisodes, api.getHiddenEpisodeCounts, api.getSymbolSummary, api.getLedger, api.getWalletTransactions]) {
    expect(request).not.toHaveBeenCalled()
  }
})

test('registering unlocks history and disconnecting locks it again without exposing cached positions', async () => {
  api.startSync.mockResolvedValue({ ...sync, status: 'COMPLETED' })
  const visitor = userEvent.setup()
  api.getConnection.mockResolvedValue(null)
  api.connect.mockImplementation(async () => { const connection = {
    exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'NEW••••12', status: 'ACTIVE',
    lastSyncedAt: null, connectedAt: '2026-09-28T00:00:00Z', activeSyncId: null,
    journalTier: 'FREE', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
  }; api.getConnection.mockResolvedValue(connection); return connection })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  await visitor.type(await screen.findByLabelText('API Key'), 'key')
  await visitor.type(screen.getByLabelText('API Secret'), 'secret')
  await visitor.click(screen.getByRole('button', { name: '안전하게 연결' }))
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  const history = screen.getByRole('group', { name: t('journal.connection.historyRegion') }) as HTMLFieldSetElement
  expect(history.disabled).toBe(false)
  expect(history.hasAttribute('inert')).toBe(false)
  expect(api.getSummary).toHaveBeenCalled()
  expect(api.getEpisodeCalendar).toHaveBeenCalled()
  await visitor.click(screen.getByRole('button', { name: t('journal.connection.disconnect') }))
  expect(await screen.findByLabelText('API Key')).toBeTruthy()
  expect(history.disabled).toBe(true)
  expect(history.hasAttribute('inert')).toBe(true)
  expect(screen.queryByText('BTCUSDT')).toBeNull()
})

test.each(['QUEUED', 'RUNNING', 'WAITING_RATE_LIMIT', 'COMPLETED', 'PARTIALLY_COMPLETED', 'FAILED', 'WAITING_QUOTA'] as const)('disconnect follows restored sync state %s', async (status) => {
  const visitor = userEvent.setup()
  const connected = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connected, activeSyncId: 'sync-id' })
  api.getSync.mockResolvedValue({ ...sync, status })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  const button = await screen.findByRole('button', { name: t('journal.connection.disconnect') }) as HTMLButtonElement
  const blocked = ['QUEUED', 'RUNNING', 'WAITING_RATE_LIMIT'].includes(status)
  await waitFor(() => expect(button.disabled).toBe(blocked))
  await visitor.click(button)
  expect(api.disconnect).toHaveBeenCalledTimes(blocked ? 0 : 1)
})

test('disconnect callback blocks requests until active sync restoration has finished', async () => {
  const visitor = userEvent.setup()
  const connected = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connected, activeSyncId: 'sync-id' })
  let resolveStatus!: (value: JournalSync) => void
  api.getSync.mockImplementation(() => new Promise<JournalSync>((resolve) => { resolveStatus = resolve }))
  const onSyncSettled = vi.fn()
  function DisconnectHarness() {
    const flow = useJournalConnectionSync(onSyncSettled)
    return <button onClick={() => void flow.disconnect()} type="button">Invoke disconnect</button>
  }
  render(<DisconnectHarness />)
  await waitFor(() => expect(api.getSync).toHaveBeenCalled())
  await visitor.click(screen.getByRole('button', { name: 'Invoke disconnect' }))
  expect(api.disconnect).not.toHaveBeenCalled()
  await act(async () => { resolveStatus({ ...sync, status: 'COMPLETED' }) })
  await visitor.click(screen.getByRole('button', { name: 'Invoke disconnect' }))
  expect(api.disconnect).toHaveBeenCalledTimes(1)
})

test('connection rejection shows enabled Binance permissions and the disable-and-retry action', async () => {
  const visitor = userEvent.setup()
  api.getConnection.mockResolvedValue(null)
  api.connect.mockRejectedValue(new ApiResponseError('TradingJournalApiError', {
    code: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS', status: 422, message: 'Unsafe permissions',
    details: { enabledPermissions: ['enableFutures', 'enableWithdrawals'] },
  }))
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  await visitor.type(await screen.findByLabelText('API Key'), 'key')
  expect(screen.getByText(t('journal.connection.encrypted'))).toBeTruthy()
  expect(screen.getByRole('link', { name: /API 키 발급·등록 가이드/ }).getAttribute('href')).toBe('/trading-journal/setup-guide')
  await visitor.type(screen.getByLabelText('API Secret'), 'secret')
  await visitor.click(screen.getByRole('button', { name: '안전하게 연결' }))

  expect(await screen.findByText('바이낸스에서 거래·출금·자금 이동 권한을 끈 뒤 다시 시도해 주세요.')).toBeTruthy()
  const notice = screen.getByRole('alert')
  expect(within(notice).getByText('켜진 권한')).toBeTruthy()
  expect(within(notice).getByText('enableFutures')).toBeTruthy()
  expect(within(notice).getByText('enableWithdrawals')).toBeTruthy()
  expect(api.startSync).not.toHaveBeenCalled()
})

test('sync-start rejection shows the same unsafe-permission guidance', async () => {
  const visitor = userEvent.setup()
  api.startSync.mockRejectedValue(new ApiResponseError('TradingJournalApiError', {
    code: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS', status: 422, message: 'Unsafe permissions',
    details: { enabledPermissions: ['enableInternalTransfer'] },
  }))
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText(/ABCD••••12/)).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '지금 동기화' }))
  const notice = await screen.findByRole('alert')
  expect(within(notice).getByText('enableInternalTransfer')).toBeTruthy()
  expect(within(notice).getByText('바이낸스에서 거래·출금·자금 이동 권한을 끈 뒤 다시 시도해 주세요.')).toBeTruthy()
})

test.each(['BINANCE_API_KEY_PERMISSION_CHECK_FAILED', 'BINANCE_API_KEY_PERMISSIONS_INVALID'])(
  '%s never presents an unverified key as safe', async (code) => {
    const visitor = userEvent.setup()
    api.getConnection.mockResolvedValue(null)
    api.connect.mockRejectedValue(new ApiResponseError('TradingJournalApiError', {
      code, status: 422, message: 'Could not verify permissions',
    }))
    render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
    await visitor.type(await screen.findByLabelText('API Key'), 'key')
    await visitor.type(screen.getByLabelText('API Secret'), 'secret')
    await visitor.click(screen.getByRole('button', { name: '안전하게 연결' }))
    const notice = await screen.findByRole('alert')
    expect(within(notice).getByText('API 키 권한을 확인하지 못했습니다.')).toBeTruthy()
    expect(within(notice).getByText('권한이 안전하다고 확인된 상태가 아닙니다. 잠시 후 다시 시도해 주세요.')).toBeTruthy()
    expect(screen.queryByText('켜진 권한')).toBeNull()
  },
)

test('failed sync status shows the top-level enabled permissions even when a window has another issue', async () => {
  api.getConnection.mockResolvedValue({
    exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
    lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id',
    journalTier: 'FREE', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
  })
  api.getSync.mockResolvedValue({ ...sync, status: 'FAILED', errorCode: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS',
    enabledPermissions: ['enableSpotAndMarginTrading'] })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)

  const notice = await screen.findByRole('alert')
  expect(api.getSync).toHaveBeenCalledWith('sync-id', expect.any(AbortSignal))
  expect(within(notice).getByText('enableSpotAndMarginTrading')).toBeTruthy()
  expect(within(notice).getByText('바이낸스에서 거래·출금·자금 이동 권한을 끈 뒤 다시 시도해 주세요.')).toBeTruthy()
  expect(createTranslator('en')('journal.connection.disableWritePermissions'))
    .toBe('Disable trading, withdrawal, and fund-transfer permissions in Binance, then try again.')
})

test('symbol P&L is the second tab and keeps separate asset totals without episode filters', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?historyDate=2026-09-18&symbol=ETHUSDT&summaryFrom=2026-09-01&summaryTo=2026-09-30&summaryRange=custom']}>
    <TradingJournalPage {...chrome} />
  </MemoryRouter>)
  const tab = screen.getByRole('button', { name: '심볼별 손익' })
  expect(Array.from(tab.parentElement!.children, (item) => item.textContent)).toEqual(['포지션', '심볼별 손익', '원장 이벤트', '입출금'])
  await visitor.click(tab)
  await waitFor(() => expect(api.getSymbolSummary).toHaveBeenCalledWith(expect.any(AbortSignal)))
  expect(tab.getAttribute('aria-current')).toBe('page')
  expect(screen.queryByLabelText('심볼')).toBeNull()
  const table = screen.getByRole('table', { name: '심볼별 손익' })
  const rows = within(table).getAllByRole('row')
  expect(rows).toHaveLength(3)
  expect(within(rows[1]).getByText('+13 USDT')).toBeTruthy()
  expect(within(rows[1]).getByText('-4 USDT')).toBeTruthy()
  expect(within(rows[1]).getByText('+9 USDT')).toBeTruthy()
  expect(within(rows[1]).getByText(/다른 자산 수수료 미포함 거래 1/)).toBeTruthy()
  expect(within(rows[2]).getAllByText('-2 BNB')).toHaveLength(2)
  expect(screen.getByText(/날짜·숨김 필터와 무관합니다/)).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
})

test('symbol P&L reports errors with retry and handles an empty result', async () => {
  const visitor = userEvent.setup()
  api.getSymbolSummary.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({ items: [] })
  render(<MemoryRouter initialEntries={['/trading-journal?tab=symbols']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('심볼별 손익을 불러오지 못했습니다.')).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '다시 불러오기' }))
  expect(await screen.findByText('집계할 종료 거래가 없습니다.')).toBeTruthy()
  expect(api.getSymbolSummary).toHaveBeenCalledTimes(2)
})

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
  expect(screen.getByText(/6,100 USDT/)).toBeTruthy()
  const compactCard = screen.getByRole('link', { name: /BTCUSDT/ })
  expect(compactCard.children[1].textContent).toContain('6,100 USDT')
  expect(compactCard.children[2].textContent).toContain('→')
  expect(compactCard.children[3].textContent).toBe('1시간')
  expect(compactCard.children[4].textContent).toContain('61,000')
  expect(screen.getByText('보유')).toBeTruthy()
  expect(Array.from(compactCard.querySelectorAll('button'), (button) => button.textContent?.trim())).toEqual(['', ''])
  expect(compactCard.querySelectorAll('button')[0].getAttribute('aria-label')).toBe('중요 거래로 표시')
  expect(compactCard.children[0].textContent).not.toContain('진입 명목금액')
  const episodeFilters = document.querySelector<HTMLFormElement>('form[data-tab="episodes"]')!
  expect(Array.from(episodeFilters.children, (child) => child.tagName)).toEqual([
    'FIELDSET', 'LABEL', 'LABEL', 'LABEL', 'LABEL', 'DIV',
  ])
  expect(screen.getByRole('button', { name: '간편보기' }).getAttribute('aria-pressed')).toBe('true')
  expect(screen.queryByText('캔들 데이터 연동 후 표시됩니다.')).toBeNull()
  api.getEpisodes.mockClear()
  await visitor.click(screen.getByRole('button', { name: '상세보기' }))
  expect(await screen.findByText('이 거래의 미리보기 캔들이 없습니다.')).toBeTruthy()
  expect(screen.getByText('1시간')).toBeTruthy()
  expect(screen.getByRole('button', { name: '상세보기' }).getAttribute('aria-pressed')).toBe('true')
  expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({ includePreview: true }), expect.any(AbortSignal))
  expect(api.getEpisodes.mock.calls.at(-1)?.[0]).toMatchObject({
    ...expectedHistoryRange, page: 1, symbol: 'BTCUSDT', includePreview: true,
  })
  api.getEpisodes.mockClear()
  expect(screen.getByRole('button', { name: '첫 페이지' })).toBeTruthy()
  expect(screen.getByRole('button', { name: '마지막 페이지' })).toBeTruthy()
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

  await visitor.click(await screen.findByRole('button', { name: '숨긴 거래 1개 보기' }, { timeout: 3_000 }))
  expect(await screen.findByText('ETHUSDT')).toBeTruthy()
  expect(api.getEpisodeCursor).toHaveBeenCalledWith(expect.objectContaining({
    ...journalEpisodeGroupRange('2026-09-18', 'day', resolveJournalGroupTimeZone()),
    limit: 10, visibility: 'HIDDEN',
  }))
  await visitor.click(screen.getByRole('button', { name: '숨김 해제' }))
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
  await visitor.click(screen.getByRole('button', { name: '거래 숨기기' }))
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
  expect(await screen.findByText('ADAUSDT', {}, { timeout: 3_000 })).toBeTruthy()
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

  await visitor.click(await screen.findByRole('button', { name: '거래 숨기기' }))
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

  await waitFor(() => expect(api.getSummary).toHaveBeenCalledWith(expected, expect.any(AbortSignal)))
  expect(api.getEpisodes).not.toHaveBeenCalled()
  expect(api.getLedger).not.toHaveBeenCalled()
  expect(api.getWalletTransactions).not.toHaveBeenCalled()
  expect((screen.getByLabelText('시작일') as HTMLInputElement).value).toBe(period.from)
  expect((screen.getByLabelText('종료일') as HTMLInputElement).value).toBe(period.to)
})

test('all summary uses the unbounded endpoint state without changing history filters and can return to a dated preset', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?historyDate=2026-09-18&page=2&ledgerPage=3']}>
    <TradingJournalPage {...chrome} />
  </MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getSummary.mockClear()

  await visitor.click(screen.getByRole('button', { name: '전체' }))
  await waitFor(() => expect(api.getSummary).toHaveBeenCalledWith(null, expect.any(AbortSignal)))
  expect(screen.getByRole('button', { name: '전체' }).getAttribute('aria-pressed')).toBe('true')
  expect((screen.getByLabelText('시작일') as HTMLInputElement).value).toBe('')
  expect((screen.getByLabelText('종료일') as HTMLInputElement).value).toBe('')
  expect(api.getEpisodes).not.toHaveBeenCalled()
  expect(api.getLedger).not.toHaveBeenCalled()

  await visitor.click(screen.getByRole('button', { name: '3년' }))
  const expected = journalSummaryPeriodToEpochRange(createPresetJournalSummaryPeriod('3y'))
  await waitFor(() => expect(api.getSummary).toHaveBeenCalledWith(expected, expect.any(AbortSignal)))
  expect((screen.getByLabelText('시작일') as HTMLInputElement).value).not.toBe('')
})

test.each(['', '&historyDate=2026-09-18'])('browsing calendar years preserves episode page 11 and its filters%s', async (dateFilter) => {
  const visitor = userEvent.setup()
  function CurrentQuery() { return <output data-testid="current-query">{useLocation().search}</output> }
  api.getEpisodes.mockImplementation(async ({ page }: { page: number }) => ({
    items: [episode], page, size: 10, totalItems: 220, totalPages: 22, hasPrevious: page > 1, hasNext: page < 22,
  }))
  api.getEpisodeCalendar.mockImplementation(async ({ year, groupTimeZone }: { year: number; groupTimeZone: string }) => ({
    year, groupTimeZone, days: year === 2026 ? [{ date: '2026-09-18', fromEpochMs: 111, toEpochMs: 222,
      episodeCount: 1, netPnlByAsset: { USDT: 95 } }] : [],
  }))
  render(<MemoryRouter initialEntries={[`/trading-journal?page=11&ledgerPage=7&walletPage=9&symbol=BTCUSDT${dateFilter}`]}>
    <TradingJournalPage {...chrome} />
    <CurrentQuery />
  </MemoryRouter>)
  await screen.findByRole('link', { name: /BTCUSDT/ })
  const requests = api.getEpisodes.mock.calls.length
  const countRequests = api.getHiddenEpisodeCounts.mock.calls.length
  const summaryRequests = api.getSummary.mock.calls.length
  const initialFilters = api.getEpisodes.mock.calls.find(([filters]) => filters.page === 11)?.[0]
  expect(initialFilters).toMatchObject({ page: 11, symbol: 'BTCUSDT' })
  if (dateFilter) expect(initialFilters).toMatchObject({ fromEpochMs: 111, toEpochMs: 222 })
  else expect(initialFilters).not.toHaveProperty('fromEpochMs')
  for (const year of ['2025', '2024']) {
    await visitor.selectOptions(screen.getByLabelText('연도'), year)
    await waitFor(() => expect(api.getEpisodeCalendar).toHaveBeenLastCalledWith(expect.objectContaining({ year: Number(year) }), expect.any(AbortSignal)))
    expect((screen.getByLabelText('연도') as HTMLSelectElement).value).toBe(year)
    expect(screen.getByRole('button', { name: t('journal.pagination.page').replace('{page}', '11') }).getAttribute('aria-current')).toBe('page')
    expect(api.getEpisodes).toHaveBeenCalledTimes(requests)
    expect(api.getHiddenEpisodeCounts).toHaveBeenCalledTimes(countRequests)
    expect(api.getSummary).toHaveBeenCalledTimes(summaryRequests)
    const query = new URLSearchParams(screen.getByTestId('current-query').textContent ?? '')
    expect(query.get('page')).toBe('11')
    expect(query.get('ledgerPage')).toBe('7')
    expect(query.get('walletPage')).toBe('9')
    expect(query.get('historyDate')).toBe(dateFilter ? '2026-09-18' : null)
  }
  const calendarRequests = api.getEpisodeCalendar.mock.calls.length
  await visitor.click(screen.getByRole('button', { name: t('journal.pagination.page').replace('{page}', '12') }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenCalledWith(expect.objectContaining({ page: 12 }), expect.any(AbortSignal)))
  expect((screen.getByLabelText('연도') as HTMLSelectElement).value).toBe('2024')
  expect(api.getEpisodeCalendar).toHaveBeenCalledTimes(calendarRequests)
})

test('monthly calendar fetches both outcomes only when expanded and preserves all other navigation', async () => {
  const visitor = userEvent.setup()
  api.getEpisodes.mockImplementation(async ({ page }: { page: number }) => ({
    items: [episode], page, size: 10, totalItems: 220, totalPages: 22, hasPrevious: page > 1, hasNext: page < 22,
  }))
  api.getEpisodeCalendar.mockImplementation(async ({ year, groupTimeZone, outcome }: { year: number; groupTimeZone: string; outcome?: string }) => ({
    year, groupTimeZone, days: [{ date: `${year}-09-18`, fromEpochMs: 1, toEpochMs: 2,
      episodeCount: outcome === 'PROFIT' ? 3 : 2, netPnlByAsset: { USDT: outcome === 'PROFIT' ? 125 : -50 } }],
  }))
  render(<MemoryRouter initialEntries={['/trading-journal?page=11&symbol=BTCUSDT&outcome=LOSS']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  await screen.findByRole('link', { name: /BTCUSDT/ })
  const monthly = screen.getByRole('region', { name: '월별 매매 달력' })
  expect(screen.queryByRole('table')).toBeNull()
  expect(api.getEpisodeCalendar).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('region', { name: '날짜별 거래' }).nextElementSibling).toBe(monthly)
  expect(monthly.nextElementSibling).toBe(screen.getByRole('navigation', { name: '매매일지' }))
  const episodeRequests = api.getEpisodes.mock.calls.length
  const summaryRequests = api.getSummary.mock.calls.length
  await visitor.click(within(monthly).getByRole('button', { name: /월별 매매 달력/ }))
  fireEvent.change(screen.getByLabelText('조회 월'), { target: { value: '2026-09' } })
  await waitFor(() => expect(within(monthly).getByText('+75')).toBeTruthy())
  expect(within(monthly).getByText('승 3')).toBeTruthy()
  expect(within(monthly).getByText('패 2')).toBeTruthy()
  for (const outcome of ['PROFIT', 'LOSS']) expect(api.getEpisodeCalendar).toHaveBeenCalledWith(expect.objectContaining({ year: 2026, symbol: 'BTCUSDT', outcome }), expect.any(AbortSignal))
  const calendarRequests = api.getEpisodeCalendar.mock.calls.length
  await visitor.click(screen.getByRole('button', { name: '다음 달' }))
  expect((screen.getByLabelText('조회 월') as HTMLInputElement).value).toBe('2026-10')
  expect(api.getEpisodeCalendar).toHaveBeenCalledTimes(calendarRequests)
  expect(api.getEpisodes).toHaveBeenCalledTimes(episodeRequests)
  expect(api.getSummary).toHaveBeenCalledTimes(summaryRequests)
  await visitor.selectOptions(screen.getByLabelText('연도'), '2025')
  await waitFor(() => expect(api.getEpisodeCalendar).toHaveBeenCalledTimes(calendarRequests + 1))
  expect((screen.getByLabelText('조회 월') as HTMLInputElement).value).toBe('2026-10')
  expect(screen.getByRole('button', { name: t('journal.pagination.page').replace('{page}', '11') }).getAttribute('aria-current')).toBe('page')
  expect(api.getEpisodes).toHaveBeenCalledTimes(episodeRequests)
})

test('year calendar selects a day and other views return to full history', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?page=3&ledgerPage=2']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getWalletTransactions.mockClear()
  await visitor.click(document.querySelector<HTMLButtonElement>('[data-date="2026-09-18"]')!)
  const expected = historyDateToEpochRange('2026-09-18')
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({ ...expected, page: 1 }), expect.any(AbortSignal)))
  expect(api.getLedger).not.toHaveBeenCalled()
  expect(api.getWalletTransactions).not.toHaveBeenCalled()

  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  const calendar = screen.getByRole('region', { name: '날짜별 거래' })
  expect(calendar.compareDocumentPosition(screen.getByRole('navigation', { name: '매매일지' }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  await waitFor(() => expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
  expect(api.getLedger.mock.calls.at(-1)?.[0]).not.toHaveProperty('fromEpochMs')
  await visitor.click(screen.getByRole('button', { name: '입출금' }))
  expect(screen.getByRole('region', { name: '날짜별 거래' })).toBe(calendar)
  await waitFor(() => expect(api.getWalletTransactions).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))

  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getWalletTransactions.mockClear()
  await visitor.click(screen.getByRole('button', { name: '포지션' }))
  await visitor.click(document.querySelector<HTMLButtonElement>('[data-date="2026-09-18"]')!)
  await visitor.click(screen.getByRole('button', { name: '일별 보기 해제' }))
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
  expect(api.getLedger).not.toHaveBeenCalled()
  expect(api.getEpisodes.mock.calls.at(-1)?.[0]).not.toHaveProperty('fromEpochMs')
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenLastCalledWith(expect.objectContaining({ page: 1 }), expect.any(AbortSignal)))
  expect(api.getLedger.mock.calls.at(-1)?.[0]).not.toHaveProperty('toEpochMs')
  expect(api.getWalletTransactions).not.toHaveBeenCalled()
})

test.each(['compact', 'detailed'] as const)('%s episode view survives opening a trade and returning to the list', async (mode) => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal?symbol=BTCUSDT']}><Routes>
    <Route path="/trading-journal" element={<TradingJournalPage {...chrome} />} />
    <Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} />
  </Routes></MemoryRouter>)

  await screen.findByRole('link', { name: /BTCUSDT/ })
  if (mode === 'detailed') {
    await visitor.click(screen.getByRole('button', { name: '상세보기' }))
    await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(
      expect.objectContaining({ includePreview: true, symbol: 'BTCUSDT' }), expect.any(AbortSignal),
    ))
  }
  await visitor.click(await screen.findByRole('link', { name: /BTCUSDT/ }))
  const back = screen.getByRole('link', { name: /매매일지로 돌아가기/ })
  expect(back.getAttribute('href')).toContain('symbol=BTCUSDT')
  expect(back.getAttribute('href')?.includes('episodeView=detailed')).toBe(mode === 'detailed')
  await visitor.click(back)
  expect((await screen.findByRole('button', { name: mode === 'detailed' ? '상세보기' : '간편보기' })).getAttribute('aria-pressed')).toBe('true')
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(
    expect.objectContaining({ includePreview: mode === 'detailed', symbol: 'BTCUSDT' }), expect.any(AbortSignal),
  ))
})

test('year calendar renders every day including leap day without inventing activity', async () => {
  const visitor = userEvent.setup()
  const onSelectDate = vi.fn()
  const onYearChange = vi.fn()
  const props = { calendar: null, historyYears: 3, locale: 'ko' as const, onRetry: vi.fn(), onSelectDate,
    onYearChange, selectedDate: '', status: 'loading' as const, t, year: 2026 }
  const { rerender } = render(<JournalYearCalendar {...props} />)
  await visitor.selectOptions(screen.getByLabelText('연도'), '2024')
  expect(onYearChange).toHaveBeenCalledWith(2024)
  expect(onSelectDate).not.toHaveBeenCalled()
  const date = '2024-02-29'
  rerender(<JournalYearCalendar {...props} calendar={{ year: 2024, groupTimeZone: 'Asia/Seoul',
    days: [{ date, fromEpochMs: 1, toEpochMs: 2, episodeCount: 1, netPnlByAsset: { USDT: 3 } }] }} status="success" year={2024} />)
  expect(document.querySelectorAll('[data-date^="2024-"]')).toHaveLength(366)
  expect(document.querySelector('[class*="calendarWeekdays"]')?.textContent).toBe('일월화수목금토')
  await visitor.click(document.querySelector<HTMLButtonElement>('[data-date="2024-02-29"]')!)
  expect(onSelectDate).toHaveBeenLastCalledWith('2024-02-29')
})

test('calendar cells show trade counts, net profit and loss tones, and immediate hover details', () => {
  const days = [
    { date: '2026-09-18', fromEpochMs: 1, toEpochMs: 2, episodeCount: 2, netPnlByAsset: { USDT: 95 } },
    { date: '2026-09-19', fromEpochMs: 2, toEpochMs: 3, episodeCount: 3, netPnlByAsset: { USDT: -12 } },
    { date: '2026-09-20', fromEpochMs: 3, toEpochMs: 4, episodeCount: 4, netPnlByAsset: { USDT: 10, BTC: -1 } },
  ]
  render(<JournalYearCalendar calendar={{ year: 2026, groupTimeZone: 'Asia/Seoul', days }} historyYears={3}
    locale="ko" onRetry={vi.fn()} onSelectDate={vi.fn()} onYearChange={vi.fn()}
    selectedDate="" status="success" t={t} year={2026} />)
  const profit = document.querySelector<HTMLButtonElement>('[data-date="2026-09-18"]')!
  const loss = document.querySelector<HTMLButtonElement>('[data-date="2026-09-19"]')!
  const mixed = document.querySelector<HTMLButtonElement>('[data-date="2026-09-20"]')!
  expect([profit.textContent, loss.textContent, mixed.textContent]).toEqual(['2', '3', '4'])
  expect([profit.dataset.tone, loss.dataset.tone, mixed.dataset.tone]).toEqual(['profit', 'loss', 'neutral'])
  expect(profit.hasAttribute('title')).toBe(false)
  fireEvent.mouseEnter(profit)
  expect(screen.getByRole('tooltip').textContent).toContain('+95 USDT')
  fireEvent.mouseLeave(profit)
  expect(screen.queryByRole('tooltip')).toBeNull()
  fireEvent.mouseEnter(mixed)
  expect(screen.getByRole('tooltip').textContent).toContain('자산 간 합계 없음')
})

test('calendar selection uses returned epoch boundaries, not a recomputed local day', async () => {
  const visitor = userEvent.setup()
  api.getEpisodeCalendar.mockImplementation(async ({ year, groupTimeZone }: { year: number; groupTimeZone: string }) => ({
    year, groupTimeZone, days: [{ date: '2026-09-18', fromEpochMs: 111, toEpochMs: 222,
      episodeCount: 1, netPnlByAsset: { USDT: 95 } }],
  }))
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  await waitFor(() => expect(document.querySelector<HTMLButtonElement>('[data-date="2026-09-18"]')?.disabled).toBe(false))
  await visitor.click(document.querySelector<HTMLButtonElement>('[data-date="2026-09-18"]')!)
  await waitFor(() => expect(api.getEpisodes).toHaveBeenLastCalledWith(expect.objectContaining({
    fromEpochMs: 111, toEpochMs: 222, page: 1, includePreview: false,
  }), expect.any(AbortSignal)))
})

test('open episodes keep entry notional but omit unconfirmed final values in both views', async () => {
  const visitor = userEvent.setup()
  api.getEpisodes.mockResolvedValue({ items: [{ ...episode, closedAt: null, averageExitPrice: null,
    result: null, netPnl: 7, entryNotional: 12345.67, preview: null }], page: 1, size: 10,
    totalItems: 1, totalPages: 1, hasPrevious: false, hasNext: false })
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  const card = await screen.findByRole('link', { name: /BTCUSDT/ })
  expect(card.textContent).toContain('12,345.67 USDT')
  expect(card.textContent).not.toContain('+7 USDT')
  await visitor.click(screen.getByRole('button', { name: '상세보기' }))
  const detailCard = await screen.findByRole('link', { name: /BTCUSDT/ })
  expect(detailCard.textContent).toContain('12,345.67 USDT')
  expect(detailCard.textContent).not.toContain('+7 USDT')
})

test('invalid directly entered history dates show an actionable error without requesting data', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('BTCUSDT')).toBeTruthy()
  api.getEpisodes.mockClear()
  api.getLedger.mockClear()
  api.getWalletTransactions.mockClear()
  await visitor.click(screen.getByRole('button', { name: '원장 이벤트' }))
  await waitFor(() => expect(api.getLedger).toHaveBeenCalled())
  api.getLedger.mockClear()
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

test('active sync is restored with compact progress and a visible window issue', async () => {
  api.getConnection.mockResolvedValue({ exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE', lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id', journalTier: 'FREE', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 } })
  api.getSync.mockResolvedValue(sync)
  render(<MemoryRouter initialEntries={['/trading-journal?summaryFrom=2026-09-01&summaryTo=2026-09-30&summaryRange=custom']}><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('3 / 8')).toBeTruthy()
  expect(api.getSync).toHaveBeenCalledWith('sync-id', expect.any(AbortSignal))
  expect(screen.getByRole('progressbar', { name: '동기화 진행률' }).getAttribute('aria-valuenow')).toBe('3')
  expect(screen.getByText(/현재 단계: 체결 내역 · 준비 상태 확인 중/)).toBeTruthy()
  expect(screen.getByText('이 페이지를 떠나도 현재 동기화는 서버에서 계속 진행됩니다.')).toBeTruthy()
  expect(screen.getByRole('alert').textContent).toContain('확인 필요한 작업 1건 · 원장 이벤트 · 요청 결과 확인 필요')
  expect(screen.getByText('REQUEST_UNCERTAIN')).toBeTruthy()
  expect(screen.getByText('매매일지 무료')).toBeTruthy()
  expect(screen.getByText('최근 3년')).toBeTruthy()
  expect(screen.getByText('무료 플랜도 최근 3년 데이터를 보존합니다. 동기화 시 보존 범위와 한도가 적용됩니다.')).toBeTruthy()
  expect(screen.getByText('가져온 실제 입금')).toBeTruthy()
  expect(screen.getByText('가져온 실제 출금')).toBeTruthy()
  expect(screen.queryByText(/아카이브는 각각 월 5회/)).toBeNull()
})

test('partial result restores from lastSyncId while quota-waiting history leaves recent sync available', async () => {
  const visitor = userEvent.setup()
  const connected = await api.getConnection()
  const retryAt = '2026-10-01T00:00:00Z'
  api.getConnection.mockResolvedValue({ ...connected, activeSyncId: null, lastSyncId: 'partial-sync', resumableSyncId: 'old-legacy-id',
    historyBackfill: { syncId: 'history-sync', status: 'WAITING_QUOTA', remainingWindows: 10, retryAt },
    limits: { historyYears: 6, maxFills: 150_000, maxLedgerEvents: 300_000 } })
  api.getSync.mockResolvedValue({ ...sync, syncId: 'partial-sync', status: 'PARTIALLY_COMPLETED', retryAt })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('부분완료')).toBeTruthy()
  expect(api.getSync).toHaveBeenCalledTimes(1)
  expect(api.getSync).toHaveBeenCalledWith('partial-sync', expect.any(AbortSignal))
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByText('남은 과거 수집 구간 10개')).toBeTruthy()
  const time = screen.getByText((_, element) => element?.tagName === 'TIME' && element.getAttribute('datetime') === retryAt)
  const timeZone = resolveJournalGroupTimeZone()
  expect(time.textContent).toContain(new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(retryAt)))
  expect(time.textContent).toContain(timeZone)
  expect(screen.getByText(/재개 시도 예정이며 완료 시각이 아닙니다/)).toBeTruthy()
  expect(screen.queryByRole('button', { name: '동기화 이어서 진행' })).toBeNull()
  expect(screen.queryByRole('button', { name: '과거 내역 수집 다시 시도' })).toBeNull()
  await visitor.click(screen.getByRole('button', { name: '지금 동기화' }))
  expect(api.startSync).toHaveBeenCalledTimes(1)
  expect(api.startHistorySync).not.toHaveBeenCalled()
  expect(await screen.findByText('거래 내역을 가져오는 중')).toBeTruthy()
  expect(createTranslator('en')('journal.connection.paidArchiveGuide')).toContain('five requests per month')
})

test('failed older history retries through its own endpoint without restarting recent sync', async () => {
  const visitor = userEvent.setup()
  const connected = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connected, lastSyncId: 'partial-sync',
    historyBackfill: { syncId: 'history-sync', status: 'FAILED', remainingWindows: 10, retryAt: null } })
  api.getSync.mockResolvedValue({ ...sync, syncId: 'partial-sync', status: 'PARTIALLY_COMPLETED' })
  api.startHistorySync.mockImplementation(async () => {
    api.getConnection.mockResolvedValue({ ...connected, activeSyncId: 'history-sync', lastSyncId: 'partial-sync',
      historyBackfill: { syncId: 'history-sync', status: 'RUNNING', remainingWindows: 10, retryAt: null } })
    api.getSync.mockResolvedValue({ ...sync, syncId: 'history-sync', type: 'BACKFILL', status: 'RUNNING' })
    return { ...sync, syncId: 'history-sync', type: 'BACKFILL', status: 'RUNNING' }
  })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('부분완료')).toBeTruthy()
  expect(screen.getByText('과거 내역 수집 실패')).toBeTruthy()
  await visitor.click(screen.getByRole('button', { name: '과거 내역 수집 다시 시도' }))
  await waitFor(() => expect(api.startHistorySync).toHaveBeenCalledTimes(1))
  expect(api.startSync).not.toHaveBeenCalled()
  expect(await screen.findByText('거래 내역을 가져오는 중')).toBeTruthy()
  expect((screen.getByRole('button', { name: '연결 해제' }) as HTMLButtonElement).disabled).toBe(true)
  expect(screen.queryByRole('button', { name: '지금 동기화' })).toBeNull()
})

test('many sync windows stay in one progress strip and completed jobs leave no progress UI', () => {
  const windows = Array.from({ length: 50 }, (_, index) => ({
    kind: 'TRADE' as const, from: '2023-09-20T00:00:00Z', to: '2024-09-20T00:00:00Z',
    status: index < 12 ? 'IMPORTED' as const : index === 12 ? 'POLLING' as const : 'REQUESTED' as const,
    attemptCount: index < 13 ? 1 : 0, errorCode: null,
  }))
  const running = { ...sync, completedWindows: 12, totalWindows: 50, windows } as JournalSync
  const view = render(<JournalSyncProgress sync={running} t={t} />)
  expect(screen.getByText('12 / 50')).toBeTruthy()
  expect(screen.getByRole('progressbar').getAttribute('aria-valuemax')).toBe('50')
  expect(screen.getByText(/현재 단계: 체결 내역 · 준비 상태 확인 중/)).toBeTruthy()
  expect(screen.queryByRole('listitem')).toBeNull()

  view.rerender(<JournalSyncProgress sync={{ ...running, status: 'COMPLETED' }} t={t} />)
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.queryByText('12 / 50')).toBeNull()

  view.rerender(<JournalSyncProgress sync={{ ...sync, status: 'FAILED' } as JournalSync} t={t} />)
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByRole('alert').textContent).toContain('REQUEST_UNCERTAIN')
})

test('a running sync changing to unsafe or unverified permissions replaces generic window guidance', () => {
  const view = render(<JournalSyncProgress sync={sync} t={t} />)
  expect(screen.getByRole('progressbar')).toBeTruthy()

  view.rerender(<JournalSyncProgress sync={{ ...sync, status: 'FAILED',
    errorCode: 'BINANCE_API_KEY_UNSAFE_PERMISSIONS', enabledPermissions: ['enableWithdrawals'] }} t={t} />)
  expect(screen.queryByRole('progressbar')).toBeNull()
  expect(screen.getByRole('alert').textContent).toContain('enableWithdrawals')
  expect(screen.getByRole('alert').textContent).toContain('바이낸스에서 거래·출금·자금 이동 권한을 끈 뒤 다시 시도해 주세요.')
  expect(screen.getByRole('alert').textContent).not.toContain('REQUEST_UNCERTAIN')

  view.rerender(<JournalSyncProgress sync={{ ...sync, status: 'FAILED',
    errorCode: 'BINANCE_API_KEY_PERMISSION_CHECK_FAILED' }} t={t} />)
  expect(screen.getByRole('alert').textContent).toContain('권한이 안전하다고 확인된 상태가 아닙니다. 잠시 후 다시 시도해 주세요.')
  expect(screen.queryByText('켜진 권한')).toBeNull()
})

test.each(['ko', 'en'] as const)('rate-limit waiting shows the next attempt without treating it as completion in %s', (locale) => {
  const translate = createTranslator(locale)
  const waiting: JournalSync = { ...sync, status: 'WAITING_RATE_LIMIT', errorCode: 'BINANCE_RATE_LIMIT_WAIT', retryAt: '2026-09-28T00:01:00Z' }
  const view = render(<JournalSyncProgress locale={locale} sync={waiting} t={translate} />)
  expect(screen.getByRole('progressbar')).toBeTruthy()
  expect(screen.getByRole('status').textContent).toContain(translate('journal.connection.rateLimitResumeHint'))
  expect(screen.getByText(translate('journal.connection.nextAttemptHint'))).toBeTruthy()
  expect(view.container.querySelector('time')?.dateTime).toBe(waiting.retryAt)
  expect(screen.queryByRole('alert')).toBeNull()
  for (const retryAt of [null, undefined, 'invalid']) {
    view.rerender(<JournalSyncProgress locale={locale} sync={{ ...waiting, retryAt }} t={translate} />)
    expect(view.container.querySelector('time')).toBeNull()
    expect(screen.getByRole('progressbar')).toBeTruthy()
  }
})

test('restored rate-limit waiting keeps polling the same job through running and completion', async () => {
  vi.useFakeTimers()
  try {
    const onSyncSettled = vi.fn()
    const connected = { exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
      lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id', journalTier: 'FREE',
      limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 } }
    const waiting = { ...sync, status: 'WAITING_RATE_LIMIT', errorCode: 'BINANCE_RATE_LIMIT_WAIT', retryAt: '2026-09-28T00:01:00Z' }
    api.getConnection.mockResolvedValueOnce(connected).mockResolvedValue({ ...connected, activeSyncId: null })
    api.getSync.mockResolvedValueOnce(waiting).mockResolvedValueOnce(waiting)
      .mockResolvedValueOnce({ ...sync, status: 'RUNNING', retryAt: null })
      .mockResolvedValueOnce(waiting).mockResolvedValue({ ...sync, status: 'COMPLETED', retryAt: null })
    function SyncStatus() {
      const flow = useJournalConnectionSync(onSyncSettled)
      return <span>{flow.sync?.status}</span>
    }
    render(<SyncStatus />)
    await act(async () => { await Promise.resolve(); await Promise.resolve() })
    for (const status of ['WAITING_RATE_LIMIT', 'RUNNING', 'WAITING_RATE_LIMIT', 'COMPLETED']) {
      await act(async () => { await vi.advanceTimersByTimeAsync(3_000) })
      expect(screen.getByText(status)).toBeTruthy()
      expect(onSyncSettled).toHaveBeenCalledTimes(status === 'COMPLETED' ? 1 : 0)
    }
    expect(api.getSync).toHaveBeenCalledTimes(5)
    for (const [id] of api.getSync.mock.calls) expect(id).toBe('sync-id')
    expect(api.startSync).not.toHaveBeenCalled()
    await act(async () => { await vi.advanceTimersByTimeAsync(9_000) })
    expect(api.getSync).toHaveBeenCalledTimes(5)
  } finally { vi.useRealTimers() }
})

test('a waiting rate-limit job hides new-sync actions and restores the waiting title', async () => {
  api.getConnection.mockResolvedValue({ exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
    lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id', journalTier: 'FREE', limits: {} })
  api.getSync.mockResolvedValue({ ...sync, status: 'WAITING_RATE_LIMIT', errorCode: 'BINANCE_RATE_LIMIT_WAIT', retryAt: '2026-09-28T00:01:00Z' })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('요청 한도 대기 중·자동 재개 예정')).toBeTruthy()
  expect(screen.queryByRole('button', { name: '지금 동기화' })).toBeNull()
  expect(screen.queryByRole('button', { name: '동기화 이어서 진행' })).toBeNull()
  expect(screen.queryByRole('alert')).toBeNull()
  expect(api.startSync).not.toHaveBeenCalled()
})

test('a transient sync status failure retries and reaches the completed state', async () => {
  vi.useFakeTimers()
  try {
    const onSyncSettled = vi.fn()
    const connected = {
      exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'ABCD••••12', status: 'ACTIVE',
      lastSyncedAt: null, connectedAt: '2026-09-19T00:00:00Z', activeSyncId: 'sync-id',
      journalTier: 'FREE', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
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
    journalTier: 'FREE', limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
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

test('detail places its memo after the chart and uses an action rail to review each fill', async () => {
  const visitor = userEvent.setup()
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)
  expect(await screen.findByText('매매 액션')).toBeTruthy()
  const navigator = screen.getByRole('navigation', { name: '매매 액션 선택' })
  expect(within(navigator).getAllByRole('button')).toHaveLength(5)
  expect(screen.getByText('chart-5m-61000').nextElementSibling).toBe(navigator)
  expect(screen.getByRole('button', { name: /^1\. 진입$/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /추가 진입 1/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /부분 종료 1/ })).toBeTruthy()
  expect(screen.getByRole('button', { name: /부분 종료 2/ })).toBeTruthy()
  expect(screen.getAllByRole('button', { name: /전체 종료/ })).toHaveLength(1)
  expect(screen.getAllByText(/chart-/)).toHaveLength(1)
  expect(screen.getAllByRole('button').filter((button) => ['5m', '1h', '4h', '1d', '1w'].includes(button.textContent ?? '')).map((button) => button.textContent)).toEqual(['5m', '1h', '4h', '1d', '1w'])

  await visitor.click(within(navigator).getByRole('button', { name: /^1\. 진입$/ }))
  await visitor.keyboard('{ArrowRight}')
  expect(within(navigator).getByRole('button', { name: /추가 진입 1/ }).getAttribute('aria-pressed')).toBe('true')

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
  expect(note.closest('form')?.previousElementSibling).toBe(navigator.closest('section'))
  expect(note.getAttribute('maxlength')).toBe('4000')
  await visitor.clear(note); await visitor.type(note, '수정 메모'); await visitor.click(screen.getByRole('button', { name: '메모 저장' }))
  await waitFor(() => expect(api.saveNote).toHaveBeenCalledWith('4102', '수정 메모'))
  expect(await screen.findByText('저장되었습니다.')).toBeTruthy()
})

test.each([
  ['PROFIT', '수익'],
  ['LOSS', '손실'],
] as const)('detail places the %s result beside the Binance market label', async (result, label) => {
  api.getEpisode.mockResolvedValue({ ...episode, result, netPnl: result === 'PROFIT' ? 95 : -95, note: '', events: detailActions })
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)
  const resultBadge = await screen.findByText(label)
  expect(resultBadge.parentElement?.textContent).toContain(t('journal.badge'))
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

test('detail exposes accessible important and hide actions with independent persisted states', async () => {
  const visitor = userEvent.setup()
  api.updateEpisode
    .mockResolvedValueOnce({ episodeId: '4102', important: true, hidden: false, importantUsage: { current: 1, limit: 100, unlimited: false } })
    .mockResolvedValueOnce({ episodeId: '4102', important: true, hidden: true, importantUsage: { current: 1, limit: 100, unlimited: false } })
  render(<MemoryRouter initialEntries={['/trading-journal/4102']}><Routes><Route path="/trading-journal/:episodeId" element={<TradingJournalDetailPage {...chrome} />} /></Routes></MemoryRouter>)

  await visitor.click(await screen.findByRole('button', { name: '중요 거래로 표시' }))
  await waitFor(() => expect(screen.getByRole('button', { name: '중요 거래 해제' }).getAttribute('aria-pressed')).toBe('true'))
  expect(screen.queryByText('거래 표시 상태를 저장했습니다.')).toBeNull()
  await visitor.click(screen.getByRole('button', { name: '거래 숨기기' }))
  await waitFor(() => expect(screen.getByText('숨김')).toBeTruthy())
  expect(screen.getByRole('button', { name: '숨김 해제' }).getAttribute('aria-pressed')).toBe('true')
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
  openedAt: '2026-09-18T02:15:41.382Z', closedAt: '2026-09-18T03:15:41.382Z', entryQuantity: 0.1, entryNotional: 6100, exitQuantity: 0.1,
  averageEntryPrice: 61_000, averageExitPrice: 61_100, realizedPnl: 100, fee: 4, funding: -1, netPnl: 95, pnlAsset: 'USDT',
  commissionByAsset: { USDT: '4' }, financialsComplete: true, fundingAllocationStatus: 'ALLOCATED', result: 'PROFIT', fillCount: 4, notePreview: null,
  important: false, hidden: false, preview: null,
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


test.each(['poll', 'post'] as const)('partial completion from %s stops polling and refreshes history, summary and connection', async (source) => {
  vi.useFakeTimers()
  try {
    const connected = await api.getConnection()
    const partial = { ...sync, syncId: 'partial-sync', status: 'PARTIALLY_COMPLETED' as const, retryAt: '2026-10-01T00:00:00Z' }
    const finishedConnection = { ...connected, activeSyncId: null, lastSyncId: 'partial-sync',
      historyBackfill: { syncId: 'history-sync', status: 'WAITING_QUOTA', remainingWindows: 10, retryAt: partial.retryAt } }
    api.getConnection.mockResolvedValueOnce({ ...connected, activeSyncId: source === 'poll' ? 'partial-sync' : null })
      .mockResolvedValue(finishedConnection)
    if (source === 'poll') api.getSync.mockResolvedValueOnce({ ...sync, syncId: 'partial-sync' }).mockResolvedValue(partial)
    else { api.startSync.mockResolvedValue(partial); api.getSync.mockResolvedValue(partial) }
    render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    const listRequests = api.getEpisodes.mock.calls.length
    const summaryRequests = api.getSummary.mock.calls.length
    expect(listRequests).toBeGreaterThan(0)
    if (source === 'post') {
      await act(async () => { fireEvent.click(screen.getByRole('button', { name: '지금 동기화' })) })
    } else { await act(async () => { await vi.advanceTimersByTimeAsync(3_000) }) }
    await act(async () => { await vi.advanceTimersByTimeAsync(0) })
    expect(screen.getByText('부분완료')).toBeTruthy()
    expect(screen.queryByRole('progressbar')).toBeNull()
    expect(api.getConnection).toHaveBeenCalledTimes(3) // Includes the setup read.
    expect(api.getEpisodes.mock.calls.length).toBeGreaterThan(listRequests)
    expect(api.getSummary.mock.calls.length).toBeGreaterThan(summaryRequests)
    const statusRequests = api.getSync.mock.calls.length
    await act(async () => { await vi.advanceTimersByTimeAsync(12_000) })
    expect(api.getSync).toHaveBeenCalledTimes(statusRequests)
    expect(screen.getByRole('button', { name: '지금 동기화' })).toBeTruthy()
  } finally { vi.useRealTimers() }
})

test('active history takes priority over the latest partial user result and blocks disconnect', async () => {
  const connected = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connected, activeSyncId: 'history-sync', lastSyncId: 'partial-sync',
    historyBackfill: { syncId: 'history-sync', status: 'WAITING_RATE_LIMIT', remainingWindows: 10, retryAt: '2026-10-01T00:01:00Z' } })
  api.getSync.mockResolvedValue({ ...sync, syncId: 'history-sync', type: 'BACKFILL', status: 'WAITING_RATE_LIMIT' })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('요청 한도 대기 중·자동 재개 예정')).toBeTruthy()
  expect(api.getSync).toHaveBeenCalledWith('history-sync', expect.any(AbortSignal))
  expect(screen.queryByText('부분완료')).toBeNull()
  expect(screen.queryByRole('button', { name: '지금 동기화' })).toBeNull()
  expect((screen.getByRole('button', { name: '연결 해제' }) as HTMLButtonElement).disabled).toBe(true)
})

test.each([null, 'invalid-time'])('quota-waiting history omits invalid resume timestamp %s', async (retryAt) => {
  const connected = await api.getConnection()
  api.getConnection.mockResolvedValue({ ...connected, lastSyncId: 'partial-sync',
    historyBackfill: { syncId: 'history-sync', status: 'WAITING_QUOTA', remainingWindows: 10, retryAt } })
  api.getSync.mockResolvedValue({ ...sync, syncId: 'partial-sync', status: 'PARTIALLY_COMPLETED' })
  render(<MemoryRouter><TradingJournalPage {...chrome} /></MemoryRouter>)
  expect(await screen.findByText('부분완료')).toBeTruthy()
  expect(screen.getByText('남은 과거 수집 구간 10개')).toBeTruthy()
  expect(screen.queryByText('자동 재개 예정 시각:')).toBeNull()
  expect(document.querySelector('time[datetime="invalid-time"]')).toBeNull()
})
