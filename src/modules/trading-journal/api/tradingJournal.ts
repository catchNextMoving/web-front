import { ApiResponseError, fetchSessionWithTimeout, readApiError } from '../../../shared/api/request.ts'

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''
const journalBasePath = '/api/v1/trading-journal'

export type JournalPositionSide = 'LONG' | 'SHORT'
export type JournalEpisodePositionSide = 'BOTH' | 'LONG' | 'SHORT'
export type JournalResult = 'PROFIT' | 'LOSS' | 'BREAKEVEN'
export type JournalEpisodeVisibility = 'VISIBLE' | 'HIDDEN' | 'ALL'
export type JournalTradeEventType = 'INITIAL_ENTRY' | 'SCALE_IN' | 'PARTIAL_EXIT' | 'FINAL_EXIT'
export type JournalOrderSide = 'BUY' | 'SELL'
export type JournalTimeframe = '5m' | '1h' | '4h' | '1d' | '1w'
export type JournalContinuationStatus = 'NONE' | 'FINAL_EXIT_INCLUDED' | 'CAPPED_120' | 'OPEN_POSITION_120'
export type JournalSyncStatus = 'QUEUED' | 'RUNNING' | 'WAITING_RATE_LIMIT' | 'WAITING_QUOTA' | 'PARTIALLY_COMPLETED' | 'COMPLETED' | 'FAILED'
export type JournalSyncWindowKind = 'TRADE' | 'INCOME' | 'DEPOSIT' | 'WITHDRAWAL'
export type JournalSyncWindowStatus = 'REQUESTED' | 'REQUESTING' | 'REQUEST_UNCERTAIN' | 'POLLING' | 'READY' | 'IMPORTED' | 'FAILED'
export type JournalLedgerEventType = 'FUNDING_FEE' | 'FUTURES_WALLET_TRANSFER' | 'OTHER'
export type JournalWalletDirection = 'DEPOSIT' | 'WITHDRAWAL'
export type JournalWalletStatus = 'PENDING' | 'COMPLETED' | 'REJECTED' | 'CREDITED_LOCKED' | 'WRONG_DEPOSIT' | 'AWAITING_CONFIRMATION' | 'EMAIL_SENT' | 'AWAITING_APPROVAL' | 'PROCESSING' | 'UNKNOWN'
export type JournalTier = 'FREE' | 'PAID'

export type JournalLimits = {
  historyYears: number
  maxFills: number
  maxLedgerEvents: number
}

export type JournalHistoryBackfill = {
  syncId: string
  status: JournalSyncStatus
  remainingWindows: number
  /** Scheduled resume attempt in UTC, not a completion estimate. */
  retryAt: string | null
}

export type JournalConnection = {
  exchange: string
  marketType: string
  apiKeyFingerprint: string
  status: string
  lastSyncedAt: string | null
  connectedAt: string
  activeSyncId: string | null
  /** Latest user-requested result; separate from scheduled history collection. */
  lastSyncId?: string | null
  historyBackfill?: JournalHistoryBackfill | null
  /** Current retained totals; absent until the backend contract is deployed. */
  storedFills?: number
  storedFinancialEvents?: number
  /** Legacy field; do not use to restore the foreground run. */
  resumableSyncId?: string | null
  journalTier: JournalTier
  limits: JournalLimits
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
  type: 'INITIAL' | 'INCREMENTAL' | 'BACKFILL'
  status: JournalSyncStatus
  from: string
  to: string
  importedFills: number
  importedLedgerEvents: number
  importedDeposits: number
  importedWithdrawals: number
  storedFills?: number
  storedFinancialEvents?: number
  errorCode: string | null
  enabledPermissions?: string[] | null
  /** Next server resume attempt, not an estimated completion time. Optional for older responses. */
  retryAt?: string | null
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
  entryNotional: number | null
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
  result: JournalResult | null
  fillCount: number
  notePreview: string | null
  important: boolean
  hidden: boolean
  preview: JournalEpisodePreview | null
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

export type JournalEpisodePreview = {
  timeframe: JournalTimeframe
  candles: JournalCandle[]
  entryMarker: { executedAtEpochMs: number; price: number } | null
  exitMarker: { executedAtEpochMs: number; price: number } | null
}

export type JournalFillMarker = {
  id: string
  actionId?: string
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
  continuationStartIndex?: number | null
  continuationStatus?: JournalContinuationStatus | null
}

export type JournalActionFill = {
  id: string
  tradeId: string
  orderId: string
  executedAtEpochMs: number
  price: number
  quantity: number
  commission: number
  realizedPnl: number
  maker: boolean
}

export type JournalTradeEvent = {
  id: string
  sequence: number
  type: JournalTradeEventType
  orderId: string
  orderSide: JournalOrderSide
  executedAtEpochMs: number
  averagePrice: number
  quantity: number
  positionQuantityAfter: number
  allocatedRealizedPnl: number
  allocatedCommission: number
  fillCount: number
  aggregated: boolean
  fills: JournalActionFill[]
  charts: JournalEventChart[]
}

export type JournalEpisodeDetail = JournalEpisode & {
  note: string
  events: JournalTradeEvent[]
}

export type JournalEpisodeFilters = {
  page: number
  size: number
  fromEpochMs?: number
  toEpochMs?: number
  symbol?: string
  positionSide?: JournalEpisodePositionSide
  outcome?: JournalResult
  important?: boolean
  visibility?: JournalEpisodeVisibility
  includePreview?: boolean
}

export type JournalEpisodeCursorFilters = Omit<JournalEpisodeFilters, 'page' | 'size'> & {
  fromEpochMs: number
  toEpochMs: number
  limit: number
  cursor?: string
}

export type JournalHiddenEpisodeCountFilters = Omit<JournalEpisodeFilters, 'page' | 'size' | 'visibility' | 'includePreview'> & {
  groupTimeZone?: string
}

export type JournalHiddenEpisodeCount = { date: string; count: number }

export type JournalHiddenEpisodeCounts = {
  groupTimeZone: string
  counts: JournalHiddenEpisodeCount[]
}

export type JournalEpisodeCalendarFilters = Pick<JournalEpisodeFilters, 'symbol' | 'positionSide' | 'outcome' | 'important' | 'visibility'> & {
  year: number
  groupTimeZone: string
}

export type JournalEpisodeCalendarDay = {
  date: string
  fromEpochMs: number | null
  toEpochMs: number | null
  episodeCount: number
  netPnlByAsset: Record<string, number>
}

export type JournalEpisodeCalendar = {
  year: number
  groupTimeZone: string
  days: JournalEpisodeCalendarDay[]
}

export type JournalEpisodeUpdate = {
  important?: boolean
  hidden?: boolean
}

export type JournalImportantUsage = {
  current: number
  limit: number | null
  unlimited: boolean
}

export type JournalEpisodeUpdateResult = {
  episodeId: string
  important: boolean
  hidden: boolean
  importantUsage: JournalImportantUsage
}

export type JournalLedgerFilters = {
  page: number
  size: number
  fromEpochMs?: number
  toEpochMs?: number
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

export type JournalWalletFilters = {
  page: number
  size: number
  fromEpochMs?: number
  toEpochMs?: number
  direction?: JournalWalletDirection
}

export type JournalWalletTransaction = {
  id: string
  direction: JournalWalletDirection
  asset: string
  amount: number
  withdrawalFee: number | null
  network: string | null
  status: JournalWalletStatus
  occurredAtEpochMs: number
  occurredAt: string
  completedAt: string | null
  txId: string | null
}

export type JournalPage<T> = {
  items: T[]
  page: number
  size: number
  totalItems: number
  totalPages: number
  hasPrevious: boolean
  hasNext: boolean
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

export type JournalTradePerformance = {
  tradeCount: number
  winningTradeCount: number
  losingTradeCount: number
  breakevenTradeCount: number
  /** Percentage from 0 to 100; null when there are no closed trades. */
  winRate: number | null
  incompleteFinancialTradeCount: number
}

export type JournalTradeStatistics = {
  total: JournalTradePerformance
  longTrades: JournalTradePerformance
  shortTrades: JournalTradePerformance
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
  tradeStatistics?: JournalTradeStatistics
}

export type JournalSummaryRange = { fromEpochMs: number; toEpochMs: number } | null

export type JournalSymbolProfitLoss = {
  symbol: string
  pnlAsset: string
  closedEpisodeCount: number
  grossProfit: number
  grossLoss: number
  netPnl: number
  incompleteFinancialEpisodeCount: number
}

export type JournalSymbolSummary = { items: JournalSymbolProfitLoss[] }

export type ConnectBinanceInput = { apiKey: string; apiSecret: string }

export type TradingJournalClient = {
  getConnection(signal?: AbortSignal): Promise<JournalConnection | null>
  connect(input: ConnectBinanceInput): Promise<JournalConnection>
  disconnect(): Promise<void>
  startSync(): Promise<JournalSync>
  startHistorySync(): Promise<JournalSync>
  getSync(syncId: string, signal?: AbortSignal): Promise<JournalSync>
  getEpisodes(filters: JournalEpisodeFilters, signal?: AbortSignal): Promise<JournalPage<JournalEpisode>>
  getEpisodeCalendar(filters: JournalEpisodeCalendarFilters, signal?: AbortSignal): Promise<JournalEpisodeCalendar>
  getEpisodeCursor(filters: JournalEpisodeCursorFilters, signal?: AbortSignal): Promise<JournalCursorPage<JournalEpisode>>
  getHiddenEpisodeCounts(filters: JournalHiddenEpisodeCountFilters, signal?: AbortSignal): Promise<JournalHiddenEpisodeCounts>
  getLedger(filters: JournalLedgerFilters, signal?: AbortSignal): Promise<JournalPage<JournalLedgerEvent>>
  getWalletTransactions(filters: JournalWalletFilters, signal?: AbortSignal): Promise<JournalPage<JournalWalletTransaction>>
  getEpisode(id: string, signal?: AbortSignal): Promise<JournalEpisodeDetail>
  saveNote(id: string, note: string): Promise<void>
  updateEpisode(id: string, input: JournalEpisodeUpdate): Promise<JournalEpisodeUpdateResult>
  getSummary(range: JournalSummaryRange, signal?: AbortSignal): Promise<JournalSummary>
  getSymbolSummary(signal?: AbortSignal): Promise<JournalSymbolSummary>
}

type WireEpisode = {
  id: number; symbol: string; positionSide: string; direction: JournalPositionSide; status: string
  openedAt: string; closedAt: string | null; entryQuantity: number; exitQuantity: number
  averageEntryPrice: number | null; averageExitPrice: number | null; fillCount: number
  realizedPnl: number; commission: number; fundingFee: number; netPnl: number; pnlAsset: string
  commissionByAsset: Record<string, string>; financialsComplete: boolean
  fundingAllocationStatus: string; outcome: JournalResult; memo: string | null
  important?: boolean; hidden?: boolean; entryNotional?: number | null
  preview?: { timeframe: JournalTimeframe; candles: WireCandle[]
    entryMarker: { executedAtEpochMs: number; price: number } | null
    exitMarker: { executedAtEpochMs: number; price: number } | null } | null
}
type WireHiddenEpisodeCounts = {
  groupTimeZone: string
  counts: Array<{ date: string; count: number }>
}
type WireEpisodeUpdateResult = {
  episodeId: number
  important: boolean
  hidden: boolean
  importantUsage: JournalImportantUsage
}
type WireCandle = {
  openTimeEpochSeconds: number; closeTimeEpochSeconds: number; open: number; high: number
  low: number; close: number; volume: number
}
type WireChart = {
  timeframe: JournalTimeframe
  marker: { executedAtEpochMs: number; price: number }
  candles: WireCandle[]
  continuationStartIndex?: number | null
  continuationStatus?: JournalContinuationStatus
  finalExitMarker?: {
    executedAtEpochMs: number
    price: number | string
    orderSide?: JournalOrderSide
    quantity?: number
  } | null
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
type WirePresentationAction = {
  id: string; sequence: number; type: JournalTradeEventType; orderId: number; fillCount: number
  totalAllocatedQuantity: number; weightedAveragePrice: number
  summedAllocatedRealizedPnl: number; summedAllocatedCommission: number
  firstExecutedAtEpochMs: number; lastExecutedAtEpochMs: number; positionQuantityAfter: number
  aggregated: boolean; representativeEventSequence: number
  charts: Partial<Record<JournalTimeframe, WireChart>>
}
type WireEpisodeDetail = {
  episode: WireEpisode
  presentationActions?: WirePresentationAction[]
  actions?: WirePresentationAction[]
  events?: WireEvent[]
}
type WireNumericPage<T> = {
  items: T[]; page: number; size: number; totalItems: number; totalPages: number
  hasPrevious: boolean; hasNext: boolean
}
type WireEpisodeList = WireNumericPage<WireEpisode>
type WireEpisodeCursorList = { items: WireEpisode[]; nextCursor: string | null; hasMore: boolean }
type WireLedgerEvent = {
  id: number; transactionId: number; eventType: JournalLedgerEventType; incomeType: string
  asset: string; symbol: string | null; amount: number; occurredAtEpochMs: number; occurredAt: string
}
type WireLedgerList = WireNumericPage<WireLedgerEvent>
type WireWalletTransaction = {
  id: number | string
  direction: JournalWalletDirection
  recordId: string
  asset: string
  amount: number | string
  withdrawalFee: number | string | null
  network: string | null
  statusOriginal: string
  statusNormalized: string
  occurredAt: string
  completedAt: string | null
  txId: string | null
}
type WireWalletList = WireNumericPage<WireWalletTransaction>
type WireSummary = {
  from: string; to: string; realizedPnl: number; commission: number; fundingFee: number
  deposits: number; withdrawals: number; netChange: number
  tradeStatistics?: JournalTradeStatistics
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
  startHistorySync: () => requestJson('/sync/history', { method: 'POST' }),
  getSync: (syncId, signal) => requestJson(`/sync/${encodeURIComponent(syncId)}`, { signal }),
  async getEpisodes(filters, signal) {
    const query = new URLSearchParams({
      page: String(filters.page), size: String(filters.size),
    })
    if (filters.fromEpochMs !== undefined) query.set('from', String(filters.fromEpochMs))
    if (filters.toEpochMs !== undefined) query.set('to', String(filters.toEpochMs))
    if (filters.symbol) query.set('symbol', filters.symbol)
    if (filters.positionSide) query.set('positionSide', filters.positionSide)
    if (filters.outcome) query.set('outcome', filters.outcome)
    if (filters.important !== undefined) query.set('important', String(filters.important))
    if (filters.visibility) query.set('visibility', filters.visibility)
    if (filters.includePreview) query.set('includePreview', 'true')
    const response = await requestJson<WireEpisodeList>(`/episodes?${query}`, { signal })
    return adaptPage(response, adaptEpisode)
  },
  getEpisodeCalendar(filters, signal) {
    const query = new URLSearchParams({ year: String(filters.year), groupTimeZone: filters.groupTimeZone })
    if (filters.symbol) query.set('symbol', filters.symbol)
    if (filters.positionSide) query.set('positionSide', filters.positionSide)
    if (filters.outcome) query.set('outcome', filters.outcome)
    if (filters.important !== undefined) query.set('important', String(filters.important))
    if (filters.visibility) query.set('visibility', filters.visibility)
    return requestJson<JournalEpisodeCalendar>(`/episodes/calendar?${query}`, { signal })
  },
  async getEpisodeCursor(filters, signal) {
    const query = new URLSearchParams({
      from: String(filters.fromEpochMs), limit: String(filters.limit), to: String(filters.toEpochMs),
    })
    if (filters.cursor) query.set('cursor', filters.cursor)
    if (filters.symbol) query.set('symbol', filters.symbol)
    if (filters.positionSide) query.set('positionSide', filters.positionSide)
    if (filters.outcome) query.set('outcome', filters.outcome)
    if (filters.important !== undefined) query.set('important', String(filters.important))
    if (filters.visibility) query.set('visibility', filters.visibility)
    if (filters.includePreview) query.set('includePreview', 'true')
    const response = await requestJson<WireEpisodeCursorList>(`/episodes?${query}`, { signal })
    return {
      hasMore: response.hasMore,
      items: response.items.map(adaptEpisode),
      nextCursor: response.nextCursor,
    }
  },
  async getHiddenEpisodeCounts(filters, signal) {
    const query = new URLSearchParams()
    if (filters.fromEpochMs !== undefined) query.set('from', String(filters.fromEpochMs))
    if (filters.toEpochMs !== undefined) query.set('to', String(filters.toEpochMs))
    if (filters.symbol) query.set('symbol', filters.symbol)
    if (filters.positionSide) query.set('positionSide', filters.positionSide)
    if (filters.outcome) query.set('outcome', filters.outcome)
    if (filters.important !== undefined) query.set('important', String(filters.important))
    query.set('groupTimeZone', filters.groupTimeZone ?? 'Asia/Seoul')
    return requestJson<WireHiddenEpisodeCounts>(`/episodes/hidden-counts?${query}`, { signal })
  },
  async getLedger(filters, signal) {
    const query = new URLSearchParams({
      page: String(filters.page), size: String(filters.size),
    })
    if (filters.fromEpochMs !== undefined) query.set('from', String(filters.fromEpochMs))
    if (filters.toEpochMs !== undefined) query.set('to', String(filters.toEpochMs))
    if (filters.eventType) query.set('eventType', filters.eventType)
    const response = await requestJson<WireLedgerList>(`/ledger?${query}`, { signal })
    return adaptPage(response, (item) => ({
      ...item, id: String(item.id), transactionId: String(item.transactionId),
    }))
  },
  async getWalletTransactions(filters, signal) {
    const query = new URLSearchParams({
      page: String(filters.page), size: String(filters.size),
    })
    if (filters.fromEpochMs !== undefined) query.set('from', String(filters.fromEpochMs))
    if (filters.toEpochMs !== undefined) query.set('to', String(filters.toEpochMs))
    if (filters.direction) query.set('direction', filters.direction)
    const response = await requestJson<WireWalletList>(`/wallet-transactions?${query}`, { signal })
    return adaptPage(response, (item) => ({
      id: String(item.id),
      direction: item.direction,
      asset: item.asset,
      amount: Number(item.amount),
      withdrawalFee: item.withdrawalFee === null ? null : Number(item.withdrawalFee),
      network: item.network,
      status: adaptWalletStatus(item.statusNormalized),
      occurredAtEpochMs: Date.parse(item.occurredAt),
      occurredAt: item.occurredAt,
      completedAt: item.completedAt,
      txId: item.txId ?? null,
    }))
  },
  async getEpisode(id, signal) {
    return adaptEpisodeDetail(await requestJson<WireEpisodeDetail>(
      `/episodes/${encodeURIComponent(id)}?includeEventCharts=false`, { signal },
    ))
  },
  saveNote: (id, note) => requestVoid(`/episodes/${encodeURIComponent(id)}/memo`, {
    body: JSON.stringify({ memo: note }), headers: { 'content-type': 'application/json' }, method: 'PATCH',
  }),
  async updateEpisode(id, input) {
    const response = await requestJson<WireEpisodeUpdateResult>(`/episodes/${encodeURIComponent(id)}`, {
      body: JSON.stringify(input), headers: { 'content-type': 'application/json' }, method: 'PATCH',
    })
    return { ...response, episodeId: String(response.episodeId) }
  },
  async getSummary(range, signal) {
    const query = range ? `?${new URLSearchParams({ from: String(range.fromEpochMs), to: String(range.toEpochMs) })}` : ''
    return adaptSummary(await requestJson<WireSummary>(`/summary${query}`, { signal }))
  },
  getSymbolSummary: (signal) => requestJson<JournalSymbolSummary>('/summary/symbols', { signal }),
}

function adaptPage<TWire, T>(response: WireNumericPage<TWire>, adapt: (item: TWire) => T): JournalPage<T> {
  return {
    ...response,
    items: response.items.map(adapt),
  }
}

function adaptWalletStatus(status: string): JournalWalletStatus {
  switch (status) {
    case 'PENDING':
    case 'COMPLETED':
    case 'REJECTED':
    case 'CREDITED_LOCKED':
    case 'WRONG_DEPOSIT':
    case 'AWAITING_CONFIRMATION':
    case 'EMAIL_SENT':
    case 'AWAITING_APPROVAL':
    case 'PROCESSING':
    case 'UNKNOWN':
      return status
    default:
      return 'UNKNOWN'
  }
}

export function adaptEpisode(episode: WireEpisode): JournalEpisode {
  return {
    id: String(episode.id), symbol: episode.symbol, positionSide: episode.positionSide,
    direction: episode.direction, status: episode.status, openedAt: episode.openedAt,
    closedAt: episode.closedAt, entryQuantity: episode.entryQuantity, entryNotional: episode.entryNotional ?? null,
    exitQuantity: episode.exitQuantity,
    averageEntryPrice: episode.averageEntryPrice, averageExitPrice: episode.averageExitPrice,
    realizedPnl: episode.realizedPnl,
    fee: episode.commission, funding: episode.fundingFee, netPnl: episode.netPnl,
    pnlAsset: episode.pnlAsset, commissionByAsset: episode.commissionByAsset,
    financialsComplete: episode.financialsComplete, fundingAllocationStatus: episode.fundingAllocationStatus,
    result: episode.outcome, fillCount: episode.fillCount, notePreview: episode.memo || null,
    important: episode.important ?? false, hidden: episode.hidden ?? false,
    preview: episode.preview ? {
      timeframe: episode.preview.timeframe,
      candles: episode.preview.candles.map((candle) => ({
        time: candle.openTimeEpochSeconds, closeTime: candle.closeTimeEpochSeconds,
        open: Number(candle.open), high: Number(candle.high), low: Number(candle.low),
        close: Number(candle.close), volume: Number(candle.volume),
      })),
      entryMarker: episode.preview.entryMarker,
      exitMarker: episode.preview.exitMarker,
    } : null,
  }
}

export function adaptEpisodeDetail(response: WireEpisodeDetail): JournalEpisodeDetail {
  const base = adaptEpisode(response.episode)
  const presentationActions = response.actions ?? response.presentationActions
  const adaptedEvents = presentationActions
    ? presentationActions.map((action) => adaptPresentationAction(action, response.events ?? [], base.direction))
    : aggregateLegacyEvents(response.episode.id, response.events ?? [])
  const events = attachFinalExitMarkers(adaptedEvents)
  const entries = events.filter((event) => event.type === 'INITIAL_ENTRY' || event.type === 'SCALE_IN')
  const exits = events.filter((event) => event.type === 'PARTIAL_EXIT' || event.type === 'FINAL_EXIT')
  return {
    ...base, averageEntryPrice: weightedAverage(entries), averageExitPrice: weightedAverage(exits),
    fillCount: events.reduce((sum, event) => sum + event.fillCount, 0), note: response.episode.memo ?? '', events,
  }
}

function adaptPresentationAction(action: WirePresentationAction, rawEvents: WireEvent[], direction: JournalPositionSide): JournalTradeEvent {
  const matchingEvents = rawEvents
    .filter((event) => event.fill.orderId === action.orderId && event.sequence <= action.representativeEventSequence)
    .sort((left, right) => left.sequence - right.sequence)
    .slice(-action.fillCount)
  const representative = rawEvents.find((event) => event.sequence === action.representativeEventSequence)
    ?? matchingEvents.at(-1)
  const orderSide = representative?.fill.side ?? inferOrderSide(action.type, direction)
  return {
    id: action.id,
    sequence: action.sequence,
    type: action.type,
    orderId: String(action.orderId),
    orderSide,
    executedAtEpochMs: action.lastExecutedAtEpochMs,
    averagePrice: action.weightedAveragePrice,
    quantity: action.totalAllocatedQuantity,
    positionQuantityAfter: action.positionQuantityAfter,
    allocatedRealizedPnl: action.summedAllocatedRealizedPnl,
    allocatedCommission: action.summedAllocatedCommission,
    fillCount: action.fillCount,
    aggregated: action.aggregated,
    fills: matchingEvents.map((event) => adaptActionFill(event.fill)),
    charts: adaptActionCharts(action.charts, {
      id: action.id,
      eventType: action.type,
      executedAtEpochMs: action.lastExecutedAtEpochMs,
      orderSide,
      price: action.weightedAveragePrice,
      quantity: action.totalAllocatedQuantity,
    }),
  }
}

function aggregateLegacyEvents(episodeId: number, events: WireEvent[]): JournalTradeEvent[] {
  const orderedEvents = [...events].sort((left, right) => left.sequence - right.sequence)
  const runs: WireEvent[][] = []
  orderedEvents.forEach((event) => {
    const run = runs.at(-1)
    const previous = run?.at(-1)
    if (run && previous && isCompatibleLegacyRun(previous, event)) run.push(event)
    else runs.push([event])
  })
  return runs.map((ordered) => {
    const first = ordered[0]
    const last = ordered.at(-1) ?? first
    const orderId = first.fill.orderId
    const type = resolveLegacyRunType(ordered)
    const quantity = ordered.reduce((sum, event) => sum + event.allocatedQuantity, 0)
    const averagePrice = quantity
      ? ordered.reduce((sum, event) => sum + event.fill.price * event.allocatedQuantity, 0) / quantity
      : last.fill.price
    return {
      id: `${episodeId}-${orderId}-${first.sequence}`,
      sequence: first.sequence,
      type,
      orderId: String(orderId),
      orderSide: last.fill.side,
      executedAtEpochMs: last.fill.executedAtEpochMs,
      averagePrice,
      quantity,
      positionQuantityAfter: last.positionQuantityAfter,
      allocatedRealizedPnl: ordered.reduce((sum, event) => sum + event.allocatedRealizedPnl, 0),
      allocatedCommission: ordered.reduce((sum, event) => sum + event.allocatedCommission, 0),
      fillCount: ordered.length,
      aggregated: ordered.length > 1,
      fills: ordered.map((event) => adaptActionFill(event.fill)),
      charts: adaptActionCharts(last.charts, {
        id: `${episodeId}-${orderId}`,
        eventType: type,
        executedAtEpochMs: last.fill.executedAtEpochMs,
        orderSide: last.fill.side,
        price: averagePrice,
        quantity,
      }),
    }
  })
}

function isCompatibleLegacyRun(left: WireEvent, right: WireEvent) {
  if (left.fill.orderId !== right.fill.orderId) return false
  const leftEntry = left.type === 'INITIAL_ENTRY' || left.type === 'SCALE_IN'
  const rightEntry = right.type === 'INITIAL_ENTRY' || right.type === 'SCALE_IN'
  return leftEntry === rightEntry
}

function resolveLegacyRunType(events: WireEvent[]): JournalTradeEventType {
  const entryRun = events[0]?.type === 'INITIAL_ENTRY' || events[0]?.type === 'SCALE_IN'
  if (entryRun) return events.some((event) => event.type === 'INITIAL_ENTRY') ? 'INITIAL_ENTRY' : 'SCALE_IN'
  return events.some((event) => event.type === 'FINAL_EXIT') ? 'FINAL_EXIT' : 'PARTIAL_EXIT'
}

function inferOrderSide(type: JournalTradeEventType, direction: JournalPositionSide): JournalOrderSide {
  const isEntry = type === 'INITIAL_ENTRY' || type === 'SCALE_IN'
  return direction === 'LONG' ? (isEntry ? 'BUY' : 'SELL') : (isEntry ? 'SELL' : 'BUY')
}

function adaptActionFill(fill: WireEvent['fill']): JournalActionFill {
  return {
    id: String(fill.id), tradeId: String(fill.tradeId), orderId: String(fill.orderId),
    executedAtEpochMs: fill.executedAtEpochMs, price: fill.price, quantity: fill.quantity,
    commission: fill.commission, realizedPnl: fill.realizedPnl, maker: fill.maker,
  }
}

function adaptActionCharts(charts: Partial<Record<JournalTimeframe, WireChart>>, marker: JournalFillMarker) {
  return Object.values(charts).filter((chart): chart is WireChart => Boolean(chart)).map((chart) => {
    const candles = chart.candles.map((candle) => ({
      time: candle.openTimeEpochSeconds, closeTime: candle.closeTimeEpochSeconds,
      open: candle.open, high: candle.high, low: candle.low, close: candle.close, volume: candle.volume,
    }))
    const primaryMarker = { ...marker, actionId: marker.id, id: `${marker.id}-${chart.timeframe}` }
    const finalExitPrice = chart.finalExitMarker ? Number(chart.finalExitMarker.price) : null
    const finalExitMarker = chart.finalExitMarker && finalExitPrice !== null && Number.isFinite(finalExitPrice)
      ? {
          id: `${marker.id}-${chart.timeframe}-final-exit`,
          eventType: 'FINAL_EXIT' as const,
          executedAtEpochMs: chart.finalExitMarker.executedAtEpochMs,
          orderSide: chart.finalExitMarker.orderSide ?? oppositeSide(marker.orderSide),
          price: finalExitPrice,
          quantity: chart.finalExitMarker.quantity ?? 0,
        }
      : null
    return {
      timeframe: chart.timeframe,
      candles,
      markers: finalExitMarker ? [primaryMarker, finalExitMarker] : [primaryMarker],
      continuationStartIndex: readContinuationStartIndex(chart.continuationStartIndex, candles, marker),
      continuationStatus: chart.continuationStatus ?? 'NONE',
    }
  })
}

function readContinuationStartIndex(value: number | null | undefined, candles: JournalCandle[], marker: JournalFillMarker) {
  if (Number.isInteger(value) && value !== null && value !== undefined && value >= 0 && value <= candles.length) return value
  if (marker.eventType !== 'INITIAL_ENTRY') return candles.length
  const eventEpochSeconds = marker.executedAtEpochMs / 1000
  const entryIndex = candles.findIndex((candle) => candle.time <= eventEpochSeconds && candle.closeTime >= eventEpochSeconds)
  return entryIndex >= 0 ? entryIndex + 1 : null
}

function attachFinalExitMarkers(events: JournalTradeEvent[]) {
  const finalExit = events.filter((event) => event.type === 'FINAL_EXIT')
    .sort((left, right) => left.sequence - right.sequence).at(-1)
  if (!finalExit) return events
  return events.map((event) => event.type !== 'INITIAL_ENTRY' ? event : {
    ...event,
    charts: event.charts.map((chart) => {
      if (chart.markers.some((marker) => marker.eventType === 'FINAL_EXIT')) return chart
      const eventEpochSeconds = finalExit.executedAtEpochMs / 1000
      const includesFinalExit = chart.candles.some((candle) => (
        candle.time <= eventEpochSeconds && candle.closeTime >= eventEpochSeconds
      ))
      if (!includesFinalExit) return chart
      return {
        ...chart,
        markers: [...chart.markers, {
          id: `${finalExit.id}-${chart.timeframe}-final-exit`,
          actionId: finalExit.id,
          eventType: 'FINAL_EXIT' as const,
          executedAtEpochMs: finalExit.executedAtEpochMs,
          orderSide: finalExit.orderSide,
          price: finalExit.averagePrice,
          quantity: finalExit.quantity,
        }],
      }
    }),
  })
}

function oppositeSide(side: JournalOrderSide): JournalOrderSide {
  return side === 'BUY' ? 'SELL' : 'BUY'
}

function adaptSummary(summary: WireSummary): JournalSummary {
  return {
    from: summary.from, to: summary.to, realizedPnl: summary.realizedPnl,
    fee: summary.commission, funding: summary.fundingFee, deposits: summary.deposits,
    withdrawals: summary.withdrawals, netChange: summary.netChange,
    tradeStatistics: summary.tradeStatistics,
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
