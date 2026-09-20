import { ApiResponseError, fetchSessionWithTimeout, readApiError } from '../../../shared/api/request.ts'

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''
const journalBasePath = '/api/v1/trading-journal'

export type JournalPositionSide = 'LONG' | 'SHORT'
export type JournalEpisodePositionSide = 'BOTH' | 'LONG' | 'SHORT'
export type JournalResult = 'PROFIT' | 'LOSS' | 'BREAKEVEN'
export type JournalTradeEventType = 'INITIAL_ENTRY' | 'SCALE_IN' | 'PARTIAL_EXIT' | 'FINAL_EXIT'
export type JournalOrderSide = 'BUY' | 'SELL'
export type JournalTimeframe = '5m' | '1h' | '4h' | '1d' | '1w'
export type JournalSyncStatus = 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED'
export type JournalSyncWindowKind = 'TRADE' | 'INCOME'
export type JournalSyncWindowStatus = 'REQUESTED' | 'REQUESTING' | 'REQUEST_UNCERTAIN' | 'POLLING' | 'READY' | 'IMPORTED' | 'FAILED'
export type JournalLedgerEventType = 'FUNDING_FEE' | 'FUTURES_WALLET_TRANSFER' | 'OTHER'

export type JournalConnection = {
  exchange: string
  marketType: string
  apiKeyFingerprint: string
  status: string
  lastSyncedAt: string | null
  connectedAt: string
  activeSyncId: string | null
}

export type JournalSyncWindow = {
  kind: JournalSyncWindowKind
  from: string
  to: string
  status: JournalSyncWindowStatus
  attemptCount: number
  errorCode: string | null
}

export type JournalSync = {
  syncId: string
  type: 'INITIAL' | 'INCREMENTAL'
  status: JournalSyncStatus
  from: string
  to: string
  importedFills: number
  importedLedgerEvents: number
  errorCode: string | null
  completedWindows: number
  totalWindows: number
  windows: JournalSyncWindow[]
  createdAt: string
  startedAt: string | null
  completedAt: string | null
}

export type JournalEpisode = {
  id: string
  symbol: string
  positionSide: string
  direction: JournalPositionSide
  status: string
  openedAt: string
  closedAt: string | null
  entryQuantity: number
  exitQuantity: number
  averageEntryPrice: number | null
  averageExitPrice: number | null
  realizedPnl: number
  fee: number
  funding: number
  netPnl: number
  pnlAsset: string
  commissionByAsset: Record<string, string>
  financialsComplete: boolean
  fundingAllocationStatus: string
  result: JournalResult
  fillCount: number
  notePreview: string | null
}

export type JournalCandle = {
  time: number
  closeTime: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}

export type JournalFillMarker = {
  id: string
  executedAtEpochMs: number
  price: number
  quantity: number
  orderSide: JournalOrderSide
  eventType: JournalTradeEventType
}

export type JournalEventChart = {
  timeframe: JournalTimeframe
  candles: JournalCandle[]
  markers: JournalFillMarker[]
}

export type JournalTradeEvent = {
  id: string
  sequence: number
  type: JournalTradeEventType
  orderSide: JournalOrderSide
  executedAtEpochMs: number
  averagePrice: number
  quantity: number
  positionQuantityAfter: number
  allocatedRealizedPnl: number
  allocatedCommission: number
  charts: JournalEventChart[]
}

export type JournalEpisodeDetail = JournalEpisode & {
  note: string
  events: JournalTradeEvent[]
}

export type JournalEpisodeFilters = {
  fromEpochMs: number
  toEpochMs: number
  cursor?: string
  limit: number
  symbol?: string
  positionSide?: JournalEpisodePositionSide
  outcome?: JournalResult
}

export type JournalLedgerFilters = {
  fromEpochMs: number
  toEpochMs: number
  cursor?: string
  limit: number
  eventType?: JournalLedgerEventType
}

export type JournalLedgerEvent = {
  id: string
  transactionId: string
  eventType: JournalLedgerEventType
  incomeType: string
  asset: string
  symbol: string | null
  amount: number
  occurredAtEpochMs: number
  occurredAt: string
}

export type JournalCursorPage<T> = {
  items: T[]
  nextCursor: string | null
  hasMore: boolean
}

export type JournalSummaryPoint = {
  at: string
  realizedPnl: number
  fee: number
  funding: number
  deposits: number
  withdrawals: number
  netChange: number
  value: number
}

export type JournalSummary = {
  from: string
  to: string
  realizedPnl: number
  fee: number
  funding: number
  deposits: number
  withdrawals: number
  netChange: number
  cumulativeChanges: JournalSummaryPoint[]
}

export type ConnectBinanceInput = { apiKey: string; apiSecret: string }

export type TradingJournalClient = {
  getConnection(signal?: AbortSignal): Promise<JournalConnection | null>
  connect(input: ConnectBinanceInput): Promise<JournalConnection>
  disconnect(): Promise<void>
  startSync(): Promise<JournalSync>
  getSync(syncId: string, signal?: AbortSignal): Promise<JournalSync>
  getEpisodes(filters: JournalEpisodeFilters, signal?: AbortSignal): Promise<JournalCursorPage<JournalEpisode>>
  getLedger(filters: JournalLedgerFilters, signal?: AbortSignal): Promise<JournalCursorPage<JournalLedgerEvent>>
  getEpisode(id: string, signal?: AbortSignal): Promise<JournalEpisodeDetail>
  saveNote(id: string, note: string): Promise<void>
  getSummary(fromEpochMs: number, toEpochMs: number, signal?: AbortSignal): Promise<JournalSummary>
}

type WireEpisode = {
  id: number; symbol: string; positionSide: string; direction: JournalPositionSide; status: string
  openedAt: string; closedAt: string | null; entryQuantity: number; exitQuantity: number
  averageEntryPrice: number | null; averageExitPrice: number | null; fillCount: number
  realizedPnl: number; commission: number; fundingFee: number; netPnl: number; pnlAsset: string
  commissionByAsset: Record<string, string>; financialsComplete: boolean
  fundingAllocationStatus: string; outcome: JournalResult; memo: string | null
}
type WireCandle = {
  openTimeEpochSeconds: number; closeTimeEpochSeconds: number; open: number; high: number
  low: number; close: number; volume: number
}
type WireChart = {
  timeframe: JournalTimeframe
  marker: { executedAtEpochMs: number; price: number }
  candles: WireCandle[]
}
type WireEvent = {
  sequence: number; type: JournalTradeEventType; allocatedQuantity: number
  positionQuantityAfter: number; allocatedRealizedPnl: number; allocatedCommission: number
  fill: {
    id: number; tradeId: number; orderId: number; executedAtEpochMs: number; executedAt: string
    side: JournalOrderSide; positionSide: string; price: number; quantity: number
    quoteQuantity: number; commission: number; commissionAsset: string; realizedPnl: number; maker: boolean
  }
  charts: Partial<Record<JournalTimeframe, WireChart>>
}
type WireEpisodeDetail = { episode: WireEpisode; events: WireEvent[] }
type WireEpisodeList = { items: WireEpisode[]; nextCursor: string | null; hasMore: boolean }
type WireLedgerEvent = {
  id: number; transactionId: number; eventType: JournalLedgerEventType; incomeType: string
  asset: string; symbol: string | null; amount: number; occurredAtEpochMs: number; occurredAt: string
}
type WireLedgerList = { items: WireLedgerEvent[]; nextCursor: string | null; hasMore: boolean }
type WireSummary = {
  from: string; to: string; realizedPnl: number; commission: number; fundingFee: number
  deposits: number; withdrawals: number; netChange: number
  cumulative: Array<{
    time: string; realizedPnl: number; commission: number; fundingFee: number
    deposits: number; withdrawals: number; netChange: number; cumulativeNetChange: number
  }>
}

export const tradingJournalHttpClient: TradingJournalClient = {
  async getConnection(signal) {
    try {
      return await requestJson<JournalConnection>('/connection', { signal })
    } catch (error) {
      if (error instanceof ApiResponseError && error.code === 'TRADING_CONNECTION_NOT_FOUND') return null
      throw error
    }
  },
  connect: (input) => requestJson('/connection', {
    body: JSON.stringify(input), headers: { 'content-type': 'application/json' }, method: 'POST',
  }),
  disconnect: () => requestVoid('/connection', { method: 'DELETE' }),
  startSync: () => requestJson('/sync', { method: 'POST' }),
  getSync: (syncId, signal) => requestJson(`/sync/${encodeURIComponent(syncId)}`, { signal }),
  async getEpisodes(filters, signal) {
    const query = new URLSearchParams({
      from: String(filters.fromEpochMs), limit: String(filters.limit), to: String(filters.toEpochMs),
    })
    if (filters.cursor) query.set('cursor', filters.cursor)
    if (filters.symbol) query.set('symbol', filters.symbol)
    if (filters.positionSide) query.set('positionSide', filters.positionSide)
    if (filters.outcome) query.set('outcome', filters.outcome)
    const response = await requestJson<WireEpisodeList>(`/episodes?${query}`, { signal })
    return { ...response, items: response.items.map(adaptEpisode) }
  },
  async getLedger(filters, signal) {
    const query = new URLSearchParams({
      from: String(filters.fromEpochMs), limit: String(filters.limit), to: String(filters.toEpochMs),
    })
    if (filters.cursor) query.set('cursor', filters.cursor)
    if (filters.eventType) query.set('eventType', filters.eventType)
    const response = await requestJson<WireLedgerList>(`/ledger?${query}`, { signal })
    return { ...response, items: response.items.map((item) => ({
      ...item, id: String(item.id), transactionId: String(item.transactionId),
    })) }
  },
  async getEpisode(id, signal) {
    return adaptEpisodeDetail(await requestJson<WireEpisodeDetail>(`/episodes/${encodeURIComponent(id)}`, { signal }))
  },
  saveNote: (id, note) => requestVoid(`/episodes/${encodeURIComponent(id)}/memo`, {
    body: JSON.stringify({ memo: note }), headers: { 'content-type': 'application/json' }, method: 'PATCH',
  }),
  async getSummary(fromEpochMs, toEpochMs, signal) {
    const query = new URLSearchParams({ from: String(fromEpochMs), to: String(toEpochMs) })
    return adaptSummary(await requestJson<WireSummary>(`/summary?${query}`, { signal }))
  },
}

export function adaptEpisode(episode: WireEpisode): JournalEpisode {
  return {
    id: String(episode.id), symbol: episode.symbol, positionSide: episode.positionSide,
    direction: episode.direction, status: episode.status, openedAt: episode.openedAt,
    closedAt: episode.closedAt, entryQuantity: episode.entryQuantity, exitQuantity: episode.exitQuantity,
    averageEntryPrice: episode.averageEntryPrice, averageExitPrice: episode.averageExitPrice,
    realizedPnl: episode.realizedPnl,
    fee: episode.commission, funding: episode.fundingFee, netPnl: episode.netPnl,
    pnlAsset: episode.pnlAsset, commissionByAsset: episode.commissionByAsset,
    financialsComplete: episode.financialsComplete, fundingAllocationStatus: episode.fundingAllocationStatus,
    result: episode.outcome, fillCount: episode.fillCount, notePreview: episode.memo || null,
  }
}

export function adaptEpisodeDetail(response: WireEpisodeDetail): JournalEpisodeDetail {
  const base = adaptEpisode(response.episode)
  const events = response.events.map((event): JournalTradeEvent => ({
    id: `${response.episode.id}-${event.sequence}`, sequence: event.sequence, type: event.type,
    orderSide: event.fill.side, executedAtEpochMs: event.fill.executedAtEpochMs,
    averagePrice: event.fill.price, quantity: event.allocatedQuantity,
    positionQuantityAfter: event.positionQuantityAfter,
    allocatedRealizedPnl: event.allocatedRealizedPnl,
    allocatedCommission: event.allocatedCommission,
    charts: Object.values(event.charts).filter((chart): chart is WireChart => Boolean(chart)).map((chart) => ({
      timeframe: chart.timeframe,
      candles: chart.candles.map((candle) => ({
        time: candle.openTimeEpochSeconds, closeTime: candle.closeTimeEpochSeconds,
        open: candle.open, high: candle.high, low: candle.low, close: candle.close, volume: candle.volume,
      })),
      markers: [{
        id: `${event.fill.id}-${chart.timeframe}`, executedAtEpochMs: chart.marker.executedAtEpochMs,
        price: chart.marker.price, quantity: event.fill.quantity,
        orderSide: event.fill.side, eventType: event.type,
      }],
    })),
  }))
  const entries = events.filter((event) => event.type === 'INITIAL_ENTRY' || event.type === 'SCALE_IN')
  const exits = events.filter((event) => event.type === 'PARTIAL_EXIT' || event.type === 'FINAL_EXIT')
  return {
    ...base, averageEntryPrice: weightedAverage(entries), averageExitPrice: weightedAverage(exits),
    fillCount: events.length, note: response.episode.memo ?? '', events,
  }
}

function adaptSummary(summary: WireSummary): JournalSummary {
  return {
    from: summary.from, to: summary.to, realizedPnl: summary.realizedPnl,
    fee: summary.commission, funding: summary.fundingFee, deposits: summary.deposits,
    withdrawals: summary.withdrawals, netChange: summary.netChange,
    cumulativeChanges: summary.cumulative.map((point) => ({
      at: point.time, realizedPnl: point.realizedPnl, fee: point.commission,
      funding: point.fundingFee, deposits: point.deposits, withdrawals: point.withdrawals,
      netChange: point.netChange, value: point.cumulativeNetChange,
    })),
  }
}

function weightedAverage(events: JournalTradeEvent[]) {
  const quantity = events.reduce((sum, event) => sum + event.quantity, 0)
  return quantity ? events.reduce((sum, event) => sum + event.averagePrice * event.quantity, 0) / quantity : null
}

async function requestJson<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetchSessionWithTimeout(`${apiBaseUrl}${journalBasePath}${path}`, init)
  if (!response.ok) throw new ApiResponseError('TradingJournalApiError', await readApiError(response, 'Trading journal request failed.'))
  return response.json() as Promise<T>
}

async function requestVoid(path: string, init: RequestInit): Promise<void> {
  const response = await fetchSessionWithTimeout(`${apiBaseUrl}${journalBasePath}${path}`, init)
  if (!response.ok) throw new ApiResponseError('TradingJournalApiError', await readApiError(response, 'Trading journal request failed.'))
}
