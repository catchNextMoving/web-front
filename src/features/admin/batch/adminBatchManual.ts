import type {
  AdminBatchManualGeneratedInterval,
  AdminBatchManualMarketType,
  AdminBatchManualSourceInterval,
  AdminBatchManualSymbolSelectionMode,
} from '../../../lib/api/adminBatch.ts'

export const MANUAL_REASON_MAX_LENGTH = 500

export type AdminBatchManualDraft = {
  targetDay: string
  marketTypes: AdminBatchManualMarketType[]
  sourceIntervals: AdminBatchManualSourceInterval[]
  symbolSelectionMode: AdminBatchManualSymbolSelectionMode
  symbolsInput: string
  reason: string
}

export type AdminBatchManualValidationError =
  | 'TARGET_MONTH_REQUIRED'
  | 'TARGET_MONTH_INVALID'
  | 'TARGET_DAY_REQUIRED'
  | 'TARGET_DAY_INVALID'
  | 'MARKET_REQUIRED'
  | 'SOURCE_INTERVAL_REQUIRED'
  | 'SYMBOL_REQUIRED'
  | 'SYMBOL_INVALID'
  | 'REASON_TOO_LONG'

const generatedIntervalsBySource = {
  '5m': ['5m', '15m', '30m'],
  '1h': ['1h', '2h', '4h', '6h', '8h', '12h'],
  '1d': ['1d', '3d', '1w'],
} as const satisfies Record<AdminBatchManualSourceInterval, readonly AdminBatchManualGeneratedInterval[]>

export function getCurrentUtcDay(now = new Date()) {
  return now.toISOString().slice(0, 10)
}

export function getYesterdayInUtc(now = new Date()) {
  const current = new Date(now)
  current.setUTCDate(current.getUTCDate() - 1)
  return current.toISOString().slice(0, 10)
}

export function normalizeManualSymbols(value: string) {
  return [...new Set(value
    .split(/[\s,]+/)
    .map((symbol) => symbol.trim().toUpperCase())
    .filter(Boolean))]
    .sort()
}

export function getGeneratedIntervals(sourceIntervals: AdminBatchManualSourceInterval[]) {
  return sourceIntervals.flatMap((source) => generatedIntervalsBySource[source])
}

export function validateManualDraft(
  draft: AdminBatchManualDraft,
  currentUtcDay = getCurrentUtcDay(),
): AdminBatchManualValidationError | null {
  if (!draft.targetDay) {
    return 'TARGET_DAY_REQUIRED'
  }
  if (draft.targetDay >= currentUtcDay) {
    return 'TARGET_DAY_INVALID'
  }
  if (draft.marketTypes.length === 0) {
    return 'MARKET_REQUIRED'
  }
  if (draft.sourceIntervals.length === 0) {
    return 'SOURCE_INTERVAL_REQUIRED'
  }
  if (draft.symbolSelectionMode === 'EXPLICIT') {
    const symbols = normalizeManualSymbols(draft.symbolsInput)
    if (symbols.length === 0) {
      return 'SYMBOL_REQUIRED'
    }
    if (symbols.some((symbol) => symbol === 'ALL' || !/^[A-Z0-9]{2,40}$/.test(symbol))) {
      return 'SYMBOL_INVALID'
    }
  }
  if (draft.reason.trim().length > MANUAL_REASON_MAX_LENGTH) {
    return 'REASON_TOO_LONG'
  }
  return null
}

export function getPreviousUtcMonth(now = new Date()) {
  const month = new Date(now)
  month.setUTCDate(1)
  month.setUTCMonth(month.getUTCMonth() - 1)
  return month.toISOString().slice(0, 7)
}

export function validateMonthlyDraft(draft: AdminBatchManualDraft, targetMonth: string, now = new Date()): AdminBatchManualValidationError | null {
  if (!targetMonth) return 'TARGET_MONTH_REQUIRED'
  if (!/^[0-9]{4}-(0[1-9]|1[0-2])$/.test(targetMonth) || targetMonth < '0001-01' || targetMonth >= now.toISOString().slice(0, 7)) {
    return 'TARGET_MONTH_INVALID'
  }
  return validateManualDraft({ ...draft, targetDay: getYesterdayInUtc(now) }, getCurrentUtcDay(now))
}
