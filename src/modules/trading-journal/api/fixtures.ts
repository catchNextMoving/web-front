import type {
  ConnectBinanceInput, JournalConnection, JournalEpisode, JournalEpisodeCursorFilters, JournalEpisodeFilters,
  JournalHiddenEpisodeCountFilters, JournalEpisodeCalendarFilters, JournalEpisodePreview,
  JournalEventChart, JournalLedgerEvent, JournalLedgerFilters, JournalSummary, JournalSymbolSummary, JournalSync, JournalTimeframe, JournalTradeEvent,
  JournalTradeEventType, JournalWalletFilters, JournalWalletTransaction, TradingJournalClient,
} from './tradingJournal.ts'
import { ApiResponseError } from '../../../shared/api/request.ts'
import { calendarDateToEpochMs, shiftCalendarDate } from '../model/journalTimeZone.ts'

const baseEpisodes: JournalEpisode[] = [
  episode('4102', 'BTCUSDT', 'LONG', '2026-09-18T02:15:41.382Z', '2026-09-18T11:45:09.104Z', 753.2, 14.84, -2.1, 736.26, 'Breakout retest held above the session VWAP.'),
  episode('4101', 'ETHUSDT', 'SHORT', '2026-09-17T07:20:12.004Z', '2026-09-17T09:05:37.990Z', -246.1, 8.22, 1.14, -253.18, ''),
  episode('4099', 'SOLUSDT', 'LONG', '2026-09-15T23:52:08.771Z', '2026-09-16T03:10:43.120Z', 124, 5.76, -0.62, 117.62, 'Waited for the second reclaim before adding.'),
  episode('4094', 'XRPUSDT', 'SHORT', '2026-09-12T13:10:51.600Z', '2026-09-12T15:42:00.313Z', 0.8, 3.18, 0, -2.38, ''),
  episode('4080', 'BTCUSDT', 'SHORT', '2026-09-08T01:02:17.028Z', '2026-09-08T06:25:49.515Z', 411.2, 12.54, 2.41, 401.07, 'Scaled out too quickly.'),
]

let fixtureConnection: JournalConnection | null = {
  exchange: 'BINANCE', marketType: 'USD_M_FUTURES', apiKeyFingerprint: 'A9K2••••Q7',
  status: 'ACTIVE', lastSyncedAt: '2026-09-20T04:18:22Z', connectedAt: '2026-09-19T08:00:00Z',
  activeSyncId: 'a5ae3d91-8bba-421c-a524-dce37a6c152b',
  journalTier: 'PAID',
  storedFills: 1824, storedFinancialEvents: 55,
  limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
}
let fixtureSync: JournalSync = {
  syncId: 'a5ae3d91-8bba-421c-a524-dce37a6c152b', type: 'INITIAL', status: 'RUNNING',
  from: '2023-09-20T04:18:22Z', to: '2026-09-20T04:18:22Z', importedFills: 1824,
  importedLedgerEvents: 36, importedDeposits: 12, importedWithdrawals: 7,
  storedFills: 1824, storedFinancialEvents: 55,
  errorCode: null, createdAt: '2026-09-20T04:18:22Z',
  completedWindows: 7, totalWindows: 12,
  windows: archiveWindows(),
  startedAt: '2026-09-20T04:18:24Z', completedAt: null,
}
const fixtureLedger: JournalLedgerEvent[] = [
  { id: '81', transactionId: '99123', eventType: 'FUTURES_WALLET_TRANSFER', incomeType: 'TRANSFER', asset: 'USDT', symbol: null, amount: 500, occurredAtEpochMs: 1_789_691_402_123, occurredAt: '2026-09-18T03:10:02.123Z' },
  { id: '80', transactionId: '99122', eventType: 'FUNDING_FEE', incomeType: 'FUNDING_FEE', asset: 'USDT', symbol: 'BTCUSDT', amount: -2.1, occurredAtEpochMs: 1_789_518_400_000, occurredAt: '2026-09-16T03:20:00Z' },
  { id: '79', transactionId: '99121', eventType: 'OTHER', incomeType: 'COMMISSION_REBATE', asset: 'USDT', symbol: 'ETHUSDT', amount: 0.42, occurredAtEpochMs: 1_789_345_200_000, occurredAt: '2026-09-14T03:00:00Z' },
]
const fixtureWalletTransactions: JournalWalletTransaction[] = [
  { id: 'wallet-3', direction: 'WITHDRAWAL', asset: 'USDT', amount: 250, withdrawalFee: 1,
    network: 'TRON', status: 'COMPLETED', occurredAtEpochMs: 1_789_695_002_123,
    occurredAt: '2026-09-18T04:10:02.123Z', completedAt: '2026-09-18T04:13:10.000Z', txId: '0x1234567890abcdef' },
  { id: 'wallet-2', direction: 'DEPOSIT', asset: 'BTC', amount: 0.035, withdrawalFee: null,
    network: 'BTC', status: 'COMPLETED', occurredAtEpochMs: 1_789_518_400_000,
    occurredAt: '2026-09-16T03:20:00Z', completedAt: '2026-09-16T03:38:20Z', txId: 'btc-fixture-transaction' },
  { id: 'wallet-1', direction: 'DEPOSIT', asset: 'USDT', amount: 500, withdrawalFee: null,
    network: 'ETH', status: 'AWAITING_CONFIRMATION', occurredAtEpochMs: 1_789_345_200_000,
    occurredAt: '2026-09-14T03:00:00Z', completedAt: null, txId: null },
]
const fixtureNotes = new Map(baseEpisodes.map((item) => [item.id, item.notePreview ?? '']))

export function createFixtureTradingJournalClient(): TradingJournalClient {
  return {
    async getConnection() { return copy(fixtureConnection) },
    async connect(input: ConnectBinanceInput) {
      fixtureConnection = {
        exchange: 'BINANCE', marketType: 'USD_M_FUTURES',
        apiKeyFingerprint: `${input.apiKey.slice(0, 4)}••••${input.apiKey.slice(-2)}`,
        status: 'ACTIVE', lastSyncedAt: null, connectedAt: new Date().toISOString(),
        activeSyncId: null,
        journalTier: 'FREE',
        storedFills: 1824, storedFinancialEvents: 55,
        limits: { historyYears: 3, maxFills: 50_000, maxLedgerEvents: 100_000 },
      }
      return copy(fixtureConnection)
    },
    async disconnect() { fixtureConnection = null },
    async startSync() {
      fixtureSync = { ...fixtureSync, syncId: crypto.randomUUID(), status: 'RUNNING', errorCode: null }
      if (fixtureConnection) fixtureConnection.activeSyncId = fixtureSync.syncId
      return copy(fixtureSync)
    },
    async startHistorySync() {
      fixtureSync = { ...fixtureSync, syncId: crypto.randomUUID(), type: 'BACKFILL', status: 'RUNNING', errorCode: null }
      if (fixtureConnection) fixtureConnection.activeSyncId = fixtureSync.syncId
      return copy(fixtureSync)
    },
    async getSync() { return copy(fixtureSync) },
    async getEpisodes(filters: JournalEpisodeFilters) {
      const visibility = filters.visibility ?? 'VISIBLE'
      const filtered = baseEpisodes.filter((item) => matchesEpisodeFilters(item, filters)
        && (visibility === 'ALL' || (visibility === 'HIDDEN' ? item.hidden : !item.hidden)))
      return fixturePage(filtered.map((item) => ({ ...item, preview: filters.includePreview ? fixturePreview(item) : null })), filters.page, filters.size)
    },
    async getEpisodeCalendar(filters: JournalEpisodeCalendarFilters) {
      const visibility = filters.visibility ?? 'VISIBLE'
      const days = []
      for (let date = `${filters.year}-01-01`; date < `${filters.year + 1}-01-01`; date = shiftCalendarDate(date, 1)) {
        const fromEpochMs = calendarDateToEpochMs(date, filters.groupTimeZone)
        const toEpochMs = calendarDateToEpochMs(shiftCalendarDate(date, 1), filters.groupTimeZone)
        const matches = baseEpisodes.filter((item) => matchesEpisodeFilters(item, { ...filters, fromEpochMs, toEpochMs })
          && (visibility === 'ALL' || (visibility === 'HIDDEN' ? item.hidden : !item.hidden)))
        const netPnlByAsset: Record<string, number> = {}
        matches.forEach((item) => { netPnlByAsset[item.pnlAsset] = (netPnlByAsset[item.pnlAsset] ?? 0) + item.netPnl })
        days.push({ date, fromEpochMs, toEpochMs, episodeCount: matches.length, netPnlByAsset })
      }
      return { year: filters.year, groupTimeZone: filters.groupTimeZone, days }
    },
    async getEpisodeCursor(filters: JournalEpisodeCursorFilters) {
      const visibility = filters.visibility ?? 'VISIBLE'
      const filtered = baseEpisodes.filter((item) => matchesEpisodeFilters(item, filters)
        && (visibility === 'ALL' || (visibility === 'HIDDEN' ? item.hidden : !item.hidden)))
      const start = Number(filters.cursor ?? 0)
      const items = filtered.slice(start, start + filters.limit)
      const nextOffset = start + items.length
      const hasMore = nextOffset < filtered.length
      return copy({ items: items.map((item) => ({ ...item, preview: filters.includePreview ? fixturePreview(item) : null })),
        nextCursor: hasMore ? String(nextOffset) : null, hasMore })
    },
    async getHiddenEpisodeCounts(filters: JournalHiddenEpisodeCountFilters) {
      const counts = new Map<string, number>()
      baseEpisodes.filter((item) => item.hidden && matchesEpisodeFilters(item, filters)).forEach((item) => {
        const date = dateKey(item.openedAt, filters.groupTimeZone ?? 'Asia/Seoul')
        counts.set(date, (counts.get(date) ?? 0) + 1)
      })
      return {
        groupTimeZone: filters.groupTimeZone ?? 'Asia/Seoul',
        counts: Array.from(counts, ([date, count]) => ({ date, count })),
      }
    },
    async getLedger(filters: JournalLedgerFilters) {
      const filtered = fixtureLedger.filter((item) => (filters.fromEpochMs === undefined || item.occurredAtEpochMs >= filters.fromEpochMs)
        && (filters.toEpochMs === undefined || item.occurredAtEpochMs < filters.toEpochMs)
        && (!filters.eventType || item.eventType === filters.eventType))
      return fixturePage(filtered, filters.page, filters.size)
    },
    async getWalletTransactions(filters: JournalWalletFilters) {
      const filtered = fixtureWalletTransactions.filter((item) => (
        (filters.fromEpochMs === undefined || item.occurredAtEpochMs >= filters.fromEpochMs)
        && (filters.toEpochMs === undefined || item.occurredAtEpochMs < filters.toEpochMs)
        && (!filters.direction || item.direction === filters.direction)
      ))
      return fixturePage(filtered, filters.page, filters.size)
    },
    async getEpisode(id: string) {
      const value = baseEpisodes.find((item) => item.id === id) ?? baseEpisodes[0]
      const events = eventFixtures(value)
      return copy({
        ...value,
        averageEntryPrice: weightedAverage(events.filter((event) => event.type === 'INITIAL_ENTRY' || event.type === 'SCALE_IN')),
        averageExitPrice: weightedAverage(events.filter((event) => event.type === 'PARTIAL_EXIT' || event.type === 'FINAL_EXIT')),
        fillCount: events.reduce((sum, event) => sum + event.fillCount, 0),
        note: fixtureNotes.get(value.id) ?? '',
        events,
      })
    },
    async saveNote(id: string, note: string) { fixtureNotes.set(id, note) },
    async updateEpisode(id, input) {
      const value = baseEpisodes.find((item) => item.id === id)
      if (!value) throw fixtureError(404, 'TRADING_EPISODE_NOT_FOUND')
      if (input.important === true && !value.important && fixtureConnection?.journalTier === 'FREE') {
        const current = baseEpisodes.filter((item) => item.important).length
        if (current >= 100) throw fixtureError(409, 'TRADING_IMPORTANT_EPISODE_LIMIT_EXCEEDED', { current, limit: 100 })
      }
      if (input.important !== undefined) value.important = input.important
      if (input.hidden !== undefined) value.hidden = input.hidden
      const current = baseEpisodes.filter((item) => item.important).length
      const unlimited = fixtureConnection?.journalTier !== 'FREE'
      return copy({
        episodeId: id,
        important: value.important,
        hidden: value.hidden,
        importantUsage: { current, limit: unlimited ? null : 100, unlimited },
      })
    },
    async getSummary(range) { return copy(summaryFixture(range?.fromEpochMs ?? Date.parse('2023-09-20T00:00:00Z'), range?.toEpochMs ?? Date.now())) },
    async getSymbolSummary() { return copy(symbolSummaryFixture()) },
  }
}

function symbolSummaryFixture(): JournalSymbolSummary {
  const rows = new Map<string, JournalSymbolSummary['items'][number]>()
  baseEpisodes.filter((item) => item.closedAt !== null).forEach((item) => {
    const key = `${item.symbol}:${item.pnlAsset}`
    const row = rows.get(key) ?? {
      symbol: item.symbol, pnlAsset: item.pnlAsset, closedEpisodeCount: 0,
      grossProfit: 0, grossLoss: 0, netPnl: 0, incompleteFinancialEpisodeCount: 0,
    }
    row.closedEpisodeCount += 1
    row.grossProfit += Math.max(0, item.netPnl)
    row.grossLoss += Math.max(0, -item.netPnl)
    row.netPnl += item.netPnl
    if (!item.financialsComplete) row.incompleteFinancialEpisodeCount += 1
    rows.set(key, row)
  })
  return { items: [...rows.values()].sort((a, b) => a.symbol.localeCompare(b.symbol) || a.pnlAsset.localeCompare(b.pnlAsset)) }
}

function fixturePage<T>(items: T[], page: number, size: number) {
  const start = (page - 1) * size
  const totalPages = Math.ceil(items.length / size)
  return {
    items: copy(items.slice(start, start + size)),
    page,
    size,
    totalItems: items.length,
    totalPages,
    hasPrevious: page > 1 && totalPages > 0,
    hasNext: page < totalPages,
  }
}

function episode(id: string, symbol: string, direction: 'LONG' | 'SHORT', openedAt: string, closedAt: string,
  realizedPnl: number, fee: number, funding: number, netPnl: number, notePreview: string): JournalEpisode {
  const entryPrice = symbol.startsWith('BTC') ? 61_240.5 : symbol.startsWith('ETH') ? 3_180.25
    : symbol.startsWith('SOL') ? 182.4 : 0.58
  return {
    id, symbol, positionSide: 'BOTH', direction, status: 'CLOSED', openedAt, closedAt,
    entryQuantity: 0.6, entryNotional: 0.6 * entryPrice, exitQuantity: 0.6,
    averageEntryPrice: entryPrice, averageExitPrice: entryPrice * (direction === 'LONG' ? 1.01 : .99),
    realizedPnl, fee, funding, netPnl, pnlAsset: 'USDT', commissionByAsset: { USDT: String(fee) },
    financialsComplete: true, fundingAllocationStatus: 'ALLOCATED',
    result: netPnl > 0.01 ? 'PROFIT' : netPnl < -0.01 ? 'LOSS' : 'BREAKEVEN',
    fillCount: 4, notePreview: notePreview || null,
    important: id === '4102', hidden: id === '4094', preview: null,
  }
}

function fixturePreview(item: JournalEpisode): JournalEpisodePreview {
  const from = Date.parse(item.openedAt)
  const to = Date.parse(item.closedAt ?? item.openedAt)
  const candidates: Array<[JournalTimeframe, number]> = [['5m', 300_000], ['1h', 3_600_000], ['4h', 14_400_000], ['1d', 86_400_000], ['1w', 604_800_000]]
  const [timeframe, interval] = candidates.find(([, duration]) => Math.ceil((to - from) / duration) + 16 <= 120) ?? candidates.at(-1)!
  const count = Math.min(120, Math.max(32, Math.ceil((to - from) / interval) + 16))
  const first = Math.floor(from / interval) * interval - interval * 8
  const center = item.symbol.startsWith('BTC') ? 60_100 : item.symbol.startsWith('ETH') ? 3_200 : 120
  const candles = Array.from({ length: count }, (_, index) => {
    const time = first + index * interval
    const baseline = center * (1 + index * .0004 + Math.sin(index / 5) * .002)
    const open = baseline * (1 + Math.sin(index) * .001)
    const close = baseline * (1 + Math.cos(index * 1.2) * .001)
    return { time: Math.floor(time / 1000), closeTime: Math.floor((time + interval - 1) / 1000), open, close,
      high: Math.max(open, close) * 1.001, low: Math.min(open, close) * .999, volume: 100 + index }
  })
  return { timeframe, candles, entryMarker: { executedAtEpochMs: from, price: candles[8].close },
    exitMarker: item.closedAt ? { executedAtEpochMs: to, price: candles[Math.min(count - 1, Math.floor((to - first) / interval))].close } : null }
}

function matchesEpisodeFilters(item: JournalEpisode, filters: JournalHiddenEpisodeCountFilters) {
  const opened = Date.parse(item.openedAt)
  return (filters.fromEpochMs === undefined || opened >= filters.fromEpochMs)
    && (filters.toEpochMs === undefined || opened < filters.toEpochMs)
    && (!filters.symbol || item.symbol === filters.symbol)
    && (!filters.positionSide || item.positionSide === filters.positionSide)
    && (!filters.outcome || item.result === filters.outcome)
    && (filters.important === undefined || item.important === filters.important)
}

function dateKey(value: string, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    day: '2-digit', month: '2-digit', timeZone, year: 'numeric',
  }).formatToParts(new Date(value))
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]))
  return `${values.year}-${values.month}-${values.day}`
}

function fixtureError(status: number, code: string, details: Record<string, unknown> | null = null) {
  return new ApiResponseError('TradingJournalFixtureError', { code, details, message: code, status })
}

function eventFixtures(value: JournalEpisode): JournalTradeEvent[] {
  const opened = Date.parse(value.openedAt)
  const closed = Date.parse(value.closedAt ?? value.openedAt)
  const middle = opened + Math.floor((closed - opened) * 0.42)
  const firstReduce = opened + Math.floor((closed - opened) * 0.68)
  const secondReduce = opened + Math.floor((closed - opened) * 0.76)
  const long = value.direction === 'LONG'
  const initialEntry = event(1, 91_001, 'INITIAL_ENTRY', long ? 'BUY' : 'SELL', opened, 61240.5, 0.42, 0.42, allTimeframes())
  initialEntry.charts = initialEntry.charts.map((chart) => {
    const candles = continuationCandleFixtures(opened, closed, 61240.5, chart.timeframe)
    const entryEpochSeconds = opened / 1000
    const continuationStartIndex = candles.findIndex((candle) => candle.time <= entryEpochSeconds && candle.closeTime >= entryEpochSeconds) + 1
    return {
      ...chart,
      candles,
      continuationStartIndex,
      continuationStatus: 'FINAL_EXIT_INCLUDED',
      markers: [...chart.markers, {
        id: `fixture-final-${chart.timeframe}`,
        eventType: 'FINAL_EXIT',
        executedAtEpochMs: closed,
        orderSide: long ? 'SELL' : 'BUY',
        price: 62810.1,
        quantity: 0.4,
      }],
    }
  })
  return [
    initialEntry,
    event(2, 91_002, 'SCALE_IN', long ? 'BUY' : 'SELL', middle, 61362.9, 0.18, 0.6, ['5m']),
    event(3, 91_003, 'PARTIAL_EXIT', long ? 'SELL' : 'BUY', firstReduce, 62491.2, 0.12, 0.48, ['5m']),
    event(4, 91_004, 'PARTIAL_EXIT', long ? 'SELL' : 'BUY', secondReduce, 62621.7, 0.08, 0.4, ['5m']),
    event(5, 91_005, 'FINAL_EXIT', long ? 'SELL' : 'BUY', closed, 62810.1, 0.4, 0, allTimeframes(), 3),
  ]
}

function continuationCandleFixtures(entryTime: number, finalExitTime: number, center: number, timeframe: JournalTimeframe) {
  const interval = { '5m': 300_000, '1h': 3_600_000, '4h': 14_400_000, '1d': 86_400_000, '1w': 604_800_000 }[timeframe]
  const entryOpen = Math.floor(entryTime / interval) * interval
  const finalExitOpen = Math.floor(finalExitTime / interval) * interval
  const continuationCount = Math.min(120, Math.max(0, Math.floor((finalExitOpen - entryOpen) / interval)))
  const start = entryOpen - 119 * interval
  return Array.from({ length: 120 + continuationCount }, (_, index) => {
    const time = start + index * interval
    const baseline = center * (0.985 + index * 0.0002 + Math.sin(index / 6) * 0.003)
    const open = baseline * (1 + Math.sin(index * 1.7) * 0.0012)
    const close = baseline * (1 + Math.cos(index * 1.31) * 0.0014)
    return { time: Math.floor(time / 1000), closeTime: Math.floor((time + interval - 1) / 1000), open, close,
      high: Math.max(open, close) * 1.0018, low: Math.min(open, close) * 0.9982, volume: 180 + index * 3 }
  })
}

function event(sequence: number, orderId: number, type: JournalTradeEventType, orderSide: 'BUY' | 'SELL', executedAtEpochMs: number,
  averagePrice: number, quantity: number, positionQuantityAfter: number, timeframes: JournalTimeframe[], fillCount = 1): JournalTradeEvent {
  const fills = Array.from({ length: fillCount }, (_, index) => ({
    id: `${sequence}-${index + 1}`, tradeId: `${orderId}-${index + 1}`, orderId: String(orderId),
    executedAtEpochMs: executedAtEpochMs - (fillCount - index - 1) * 850,
    price: averagePrice + (index - (fillCount - 1) / 2) * 2.4,
    quantity: quantity / fillCount, commission: 0.12 / fillCount,
    realizedPnl: type === 'FINAL_EXIT' || type === 'PARTIAL_EXIT' ? 10 / fillCount : 0,
    maker: index % 2 === 0,
  }))
  return {
    id: String(sequence), sequence, type, orderId: String(orderId), orderSide, executedAtEpochMs, averagePrice, quantity,
    positionQuantityAfter,
    allocatedRealizedPnl: type === 'FINAL_EXIT' || type === 'PARTIAL_EXIT' ? 10 : 0,
    allocatedCommission: 0.12, fillCount, aggregated: fillCount > 1, fills,
    charts: timeframes.map((timeframe): JournalEventChart => ({
      timeframe, candles: candleFixtures(executedAtEpochMs, averagePrice, timeframe),
      markers: [{ id: String(sequence), eventType: type, executedAtEpochMs, orderSide, price: averagePrice, quantity }],
    })),
  }
}

function candleFixtures(eventTime: number, center: number, timeframe: JournalTimeframe) {
  const interval = { '5m': 300_000, '1h': 3_600_000, '4h': 14_400_000, '1d': 86_400_000, '1w': 604_800_000 }[timeframe]
  const end = Math.floor(eventTime / interval) * interval
  return Array.from({ length: 240 }, (_, index) => {
    const time = end - (239 - index) * interval
    const baseline = center * (0.985 + index * 0.0002 + Math.sin(index / 6) * 0.003)
    const open = baseline * (1 + Math.sin(index * 1.7) * 0.0012)
    const close = baseline * (1 + Math.cos(index * 1.31) * 0.0014)
    return { time: Math.floor(time / 1000), closeTime: Math.floor((time + interval - 1) / 1000), open, close,
      high: Math.max(open, close) * 1.0018, low: Math.min(open, close) * 0.9982, volume: 180 + index * 3 }
  })
}

function summaryFixture(fromEpochMs: number, toEpochMs: number): JournalSummary {
  const closedTrades = baseEpisodes.filter((item) => item.closedAt !== null
    && Date.parse(item.closedAt) >= fromEpochMs && Date.parse(item.closedAt) < toEpochMs)
  const performance = (items: JournalEpisode[]) => {
    const winningTradeCount = items.filter((item) => item.netPnl > 0).length
    return {
      tradeCount: items.length, winningTradeCount,
      losingTradeCount: items.filter((item) => item.netPnl < 0).length,
      breakevenTradeCount: items.filter((item) => item.netPnl === 0).length,
      winRate: items.length ? Math.round(winningTradeCount / items.length * 10_000) / 100 : null,
      incompleteFinancialTradeCount: items.filter((item) => !item.financialsComplete).length,
    }
  }
  const points = [
    ['2026-09-04T00:00:00Z', -332.95, 0, 0], ['2026-09-08T00:00:00Z', 68.12, 500, 0],
    ['2026-09-16T00:00:00Z', 183.36, 0, 0], ['2026-09-18T00:00:00Z', 919.62, 0, 250],
  ] as const
  return {
    from: new Date(fromEpochMs).toISOString(), to: new Date(toEpochMs).toISOString(),
    realizedPnl: 720.7, fee: 53.72, funding: -0.54, deposits: 500, withdrawals: 250, netChange: 916.44,
    tradeStatistics: {
      total: performance(closedTrades),
      longTrades: performance(closedTrades.filter((item) => item.direction === 'LONG')),
      shortTrades: performance(closedTrades.filter((item) => item.direction === 'SHORT')),
    },
    cumulativeChanges: points.map(([at, value, deposits, withdrawals]) => ({
      at, value, deposits, withdrawals, realizedPnl: value, fee: 0, funding: 0,
      netChange: value,
    })),
  }
}

function allTimeframes(): JournalTimeframe[] { return ['5m', '1h', '4h', '1d', '1w'] }
function archiveWindows(): JournalSync['windows'] {
  const ranges = [
    ['2023-09-20T04:18:22Z', '2024-09-20T04:18:22Z'],
    ['2024-09-20T04:18:22Z', '2025-09-20T04:18:22Z'],
    ['2025-09-20T04:18:22Z', '2026-09-20T04:18:22Z'],
  ] as const
  return ranges.flatMap(([from, to], index) => (['TRADE', 'INCOME', 'DEPOSIT', 'WITHDRAWAL'] as const).map((kind) => ({
    kind, from, to, status: index === 0 ? 'IMPORTED' as const : index === 1 && kind === 'TRADE' ? 'IMPORTED' as const : 'POLLING' as const,
    attemptCount: 1, errorCode: null,
  })))
}
function weightedAverage(events: JournalTradeEvent[]) {
  const quantity = events.reduce((sum, event) => sum + event.quantity, 0)
  return quantity ? events.reduce((sum, event) => sum + event.averagePrice * event.quantity, 0) / quantity : null
}
function copy<T>(value: T): T { return structuredClone(value) }
