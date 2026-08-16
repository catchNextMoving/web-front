import { notifySessionExpired } from './session.ts'

export const adminBatchRunStatuses = [
  'PREPARING',
  'WAITING_SOURCE',
  'READY',
  'SOURCE_NOT_READY',
  'STALE',
  'INGESTING',
  'AGGREGATING',
  'GENERATING_FEATURES',
  'COMPLETED',
  'FAILED',
  'RETRY_EXHAUSTED',
] as const

export type AdminBatchRunStatus = typeof adminBatchRunStatuses[number]

export const adminSymbolLifecycleCategories = [
  'NEW',
  'ACTIVE',
  'UNSUPPORTED_CANDIDATE',
  'UNSUPPORTED_COMPLETED',
] as const

export type AdminSymbolLifecycleCategory = typeof adminSymbolLifecycleCategories[number]

export type AdminSymbolLifecycleQueryCategory = 'ALL' | AdminSymbolLifecycleCategory

export type AdminSymbolAssetClass = 'crypto'
export type AdminSymbolExchange = 'BINANCE'

export type AdminBatchPagination = {
  page: number
  size: number
  totalElements: number
  totalPages: number
}

export type AdminBatchRunSummary = {
  id: number
  targetDay: string
  scopeKey: string
  status: AdminBatchRunStatus
  sourceCheckAttemptCount: number
  sourceDelayWarningAttempts: number
  sourceStaleAttempts: number
  expectedFileCount: number
  readyFileCount: number
  missingFileCount: number
  importedFileCount: number
  failedFileCount: number
  pipelineAttemptCount: number
  aggregatedRowCount: number
  generatedFeatureCount: number
  affectedFeatureCount: number
  skippedFeatureCount: number
  failureStage: string | null
  errorMessage: string | null
  firstSourceCheckedAt: string | null
  lastSourceCheckedAt: string | null
  nextSourceCheckAt: string | null
  sourceReadyAt: string | null
  ingestionStartedAt: string | null
  ingestionCompletedAt: string | null
  aggregationStartedAt: string | null
  aggregationCompletedAt: string | null
  featureStartedAt: string | null
  featureCompletedAt: string | null
  completedAt: string | null
  failedAt: string | null
  pipelineLeaseUntil: string | null
  createdAt: string
  updatedAt: string
}

export type AdminBatchRunPage = {
  items: AdminBatchRunSummary[]
  pagination: AdminBatchPagination
}

export type AdminBatchRunDetail = {
  run: AdminBatchRunSummary
  symbolStatusCounts: Record<string, number>
}

export type AdminBatchSymbolRunSummary = {
  id: number
  runId: number
  exchange: string
  marketType: string
  symbol: string
  displayName: string
  status: AdminBatchRunStatus
  sourceCheckAttemptCount: number
  expectedFileCount: number
  readyFileCount: number
  missingFileCount: number
  pipelineAttemptCount: number
  consecutivePipelineFailureCount: number
  pipelineFailureLimit: number
  importedFileCount: number
  failedFileCount: number
  aggregatedRowCount: number
  generatedFeatureCount: number
  affectedFeatureCount: number
  skippedFeatureCount: number
  failureStage: string | null
  errorMessage: string | null
  lastSourceCheckedAt: string | null
  nextSourceCheckAt: string | null
  sourceReadyAt: string | null
  pipelineLeaseUntil: string | null
  completedAt: string | null
  failedAt: string | null
  retryExhaustedAt: string | null
  updatedAt: string
}

export type AdminBatchSymbolRunPage = {
  runId: number
  items: AdminBatchSymbolRunSummary[]
  pagination: AdminBatchPagination
}

export type AdminBatchStageTimeline = {
  ingestionStartedAt: string | null
  ingestionCompletedAt: string | null
  aggregationStartedAt: string | null
  aggregationCompletedAt: string | null
  featureStartedAt: string | null
  featureCompletedAt: string | null
}

export type AdminBatchDataFile = {
  id: number
  status: string
  attemptCount: number
  rowCount: number | null
  importedRowCount: number | null
  errorMessage: string | null
  storagePath: string | null
  fileSizeBytes: number | null
  discoveredAt: string | null
  downloadedAt: string | null
  claimedAt: string | null
  leaseUntil: string | null
  nextAttemptAt: string | null
  importedAt: string | null
  updatedAt: string
}

export type AdminBatchExpectedFile = {
  id: number
  interval: string
  status: string
  checkedAt: string | null
  sourceUrl: string
  checksumUrl: string
  dataFile: AdminBatchDataFile | null
}

export type AdminBatchSymbolRunDetail = {
  symbolRun: AdminBatchSymbolRunSummary
  timeline: AdminBatchStageTimeline
  expectedFiles: AdminBatchExpectedFile[]
}

export type AdminSymbolLifecycleSummary = {
  observedOn: string
  observationZone: string
  newSymbolCount: number
  activeSymbolCount: number
  unsupportedCandidateCount: number
  unsupportedCompletedCount: number
}

export type AdminSymbolLifecycleItem = {
  symbolId: number
  lifecycleCategory: AdminSymbolLifecycleCategory
  exchange: string
  marketType: string
  symbol: string
  displayName: string
  status: string
  providerStatus: string | null
  missingObservationCount: number
  lastMissingObservationDate: string | null
  firstSeenAt: string | null
  lastSeenAt: string | null
  statusObservedAt: string | null
  reasonCode: string | null
}

export type AdminSymbolLifecyclePage = {
  category: AdminSymbolLifecycleQueryCategory
  observedOn: string
  observationZone: string
  items: AdminSymbolLifecycleItem[]
  pagination: AdminBatchPagination
}

export type AdminBatchErrorBody = {
  code?: string
  message?: string
  details?: Record<string, unknown>
}

export class AdminBatchApiError extends Error {
  code?: string
  details?: Record<string, unknown>
  status: number
  userMessage: boolean

  constructor(
    message: string,
    status: number,
    code?: string,
    details?: Record<string, unknown>,
    userMessage = false,
  ) {
    super(message)
    this.name = 'AdminBatchApiError'
    this.status = status
    this.code = code
    this.details = details
    this.userMessage = userMessage
  }
}

type RunListParams = {
  page: number
  size?: number
  status?: AdminBatchRunStatus | ''
  targetDay?: string
}

type SymbolRunListParams = {
  marketType?: string
  page: number
  query?: string
  size?: number
  status?: AdminBatchRunStatus | ''
}

type LifecycleParams = {
  assetClass: AdminSymbolAssetClass
  category: AdminSymbolLifecycleQueryCategory
  exchange: AdminSymbolExchange
  observedOn: string
  page: number
  size?: number
}

type LifecycleSummaryParams = Pick<LifecycleParams, 'assetClass' | 'exchange' | 'observedOn'>

const apiBaseUrl = import.meta.env?.VITE_API_BASE_URL ?? ''
const adminBatchBasePath = '/api/v1/admin/batch/binance'
export const ADMIN_BATCH_REQUEST_TIMEOUT_MS = 15_000

export function getAdminBatchRuns(params: RunListParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/runs${toQueryString(params)}`,
    parseAdminBatchRunPage,
    signal,
  )
}

export function getAdminBatchRun(runId: number, signal?: AbortSignal) {
  return getJson(`${adminBatchBasePath}/runs/${runId}`, parseAdminBatchRunDetail, signal)
}

export function getAdminBatchSymbolRuns(
  runId: number,
  params: SymbolRunListParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/runs/${runId}/symbols${toQueryString(params)}`,
    parseAdminBatchSymbolRunPage,
    signal,
  )
}

export function getAdminBatchSymbolRun(symbolRunId: number, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/symbol-runs/${symbolRunId}`,
    parseAdminBatchSymbolRunDetail,
    signal,
  )
}

export function getAdminSymbolLifecycleSummary(
  params: LifecycleSummaryParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/summary${toQueryString(params)}`,
    parseAdminSymbolLifecycleSummary,
    signal,
  )
}

export function getAdminSymbolLifecycle(params: LifecycleParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle${toQueryString(params)}`,
    parseAdminSymbolLifecyclePage,
    signal,
  )
}

function toQueryString(params: Record<string, number | string | undefined>) {
  const searchParams = new URLSearchParams()

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value))
    }
  })

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}

async function getJson<T>(
  path: string,
  parse: (value: unknown) => T,
  signal?: AbortSignal,
): Promise<T> {
  const requestController = new AbortController()
  let timedOut = false
  const abortFromCaller = () => requestController.abort(signal?.reason)

  if (signal?.aborted) {
    abortFromCaller()
  } else {
    signal?.addEventListener('abort', abortFromCaller, { once: true })
  }

  const timeoutId = globalThis.setTimeout(() => {
    timedOut = true
    requestController.abort()
  }, ADMIN_BATCH_REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${apiBaseUrl}${path}`, {
      cache: 'no-store',
      credentials: 'include',
      signal: requestController.signal,
    })

    if (response.status === 401) {
      notifySessionExpired()
    }

    if (response.ok) {
      try {
        return parse(await response.json())
      } catch (error) {
        throw new AdminBatchApiError(
          error instanceof Error ? error.message : 'Invalid admin batch response',
          0,
          'INVALID_RESPONSE',
        )
      }
    }

    let body: AdminBatchErrorBody | null = null

    try {
      body = (await response.json()) as AdminBatchErrorBody
    } catch {
      // Preserve the HTTP status when the server has no JSON error body.
    }

    throw new AdminBatchApiError(
      body?.message || 'Admin batch request failed',
      response.status,
      body?.code,
      body?.details,
      Boolean(body?.message),
    )
  } catch (error) {
    if (timedOut) {
      throw new AdminBatchApiError('Admin batch request timed out', 0, 'REQUEST_TIMEOUT')
    }
    throw error
  } finally {
    globalThis.clearTimeout(timeoutId)
    signal?.removeEventListener('abort', abortFromCaller)
  }
}

export function parseAdminBatchRunPage(value: unknown): AdminBatchRunPage {
  const record = readRecord(value, 'run page')
  return {
    items: readArray(record.items, 'run page items').map(parseRunSummary),
    pagination: parsePagination(record.pagination),
  }
}

export function parseAdminBatchRunDetail(value: unknown): AdminBatchRunDetail {
  const record = readRecord(value, 'run detail')
  const counts = readRecord(record.symbolStatusCounts, 'symbol status counts')
  Object.values(counts).forEach((count) => readNumber(count, 'symbol status count'))
  return {
    run: parseRunSummary(record.run),
    symbolStatusCounts: counts as Record<string, number>,
  }
}

export function parseAdminBatchSymbolRunPage(value: unknown): AdminBatchSymbolRunPage {
  const record = readRecord(value, 'symbol run page')
  return {
    runId: readNumber(record.runId, 'runId'),
    items: readArray(record.items, 'symbol run page items').map(parseSymbolRunSummary),
    pagination: parsePagination(record.pagination),
  }
}

export function parseAdminBatchSymbolRunDetail(value: unknown): AdminBatchSymbolRunDetail {
  const record = readRecord(value, 'symbol run detail')
  const timeline = readRecord(record.timeline, 'stage timeline')
  assertNullableStrings(timeline, [
    'ingestionStartedAt',
    'ingestionCompletedAt',
    'aggregationStartedAt',
    'aggregationCompletedAt',
    'featureStartedAt',
    'featureCompletedAt',
  ])

  return {
    symbolRun: parseSymbolRunSummary(record.symbolRun),
    timeline: timeline as AdminBatchStageTimeline,
    expectedFiles: readArray(record.expectedFiles, 'expected files').map(parseExpectedFile),
  }
}

export function parseAdminSymbolLifecycleSummary(value: unknown): AdminSymbolLifecycleSummary {
  const record = readRecord(value, 'lifecycle summary')
  assertStrings(record, ['observedOn', 'observationZone'])
  assertNumbers(record, [
    'newSymbolCount',
    'activeSymbolCount',
    'unsupportedCandidateCount',
    'unsupportedCompletedCount',
  ])
  return record as AdminSymbolLifecycleSummary
}

export function parseAdminSymbolLifecyclePage(value: unknown): AdminSymbolLifecyclePage {
  const record = readRecord(value, 'lifecycle page')
  readLifecycleQueryCategory(record.category)
  assertStrings(record, ['observedOn', 'observationZone'])
  return {
    category: record.category as AdminSymbolLifecycleQueryCategory,
    observedOn: record.observedOn as string,
    observationZone: record.observationZone as string,
    items: readArray(record.items, 'lifecycle items').map(parseLifecycleItem),
    pagination: parsePagination(record.pagination),
  }
}

function parsePagination(value: unknown): AdminBatchPagination {
  const record = readRecord(value, 'pagination')
  assertNumbers(record, ['page', 'size', 'totalElements', 'totalPages'])
  return record as AdminBatchPagination
}

function parseRunSummary(value: unknown): AdminBatchRunSummary {
  const record = readRecord(value, 'run summary')
  assertNumbers(record, [
    'id',
    'sourceCheckAttemptCount',
    'sourceDelayWarningAttempts',
    'sourceStaleAttempts',
    'expectedFileCount',
    'readyFileCount',
    'missingFileCount',
    'importedFileCount',
    'failedFileCount',
    'pipelineAttemptCount',
    'aggregatedRowCount',
    'generatedFeatureCount',
    'affectedFeatureCount',
    'skippedFeatureCount',
  ])
  assertStrings(record, ['targetDay', 'scopeKey', 'status', 'createdAt', 'updatedAt'])
  readRunStatus(record.status)
  assertNullableStrings(record, [
    'failureStage',
    'errorMessage',
    'firstSourceCheckedAt',
    'lastSourceCheckedAt',
    'nextSourceCheckAt',
    'sourceReadyAt',
    'ingestionStartedAt',
    'ingestionCompletedAt',
    'aggregationStartedAt',
    'aggregationCompletedAt',
    'featureStartedAt',
    'featureCompletedAt',
    'completedAt',
    'failedAt',
    'pipelineLeaseUntil',
  ])
  return record as AdminBatchRunSummary
}

function parseSymbolRunSummary(value: unknown): AdminBatchSymbolRunSummary {
  const record = readRecord(value, 'symbol run summary')
  assertNumbers(record, [
    'id',
    'runId',
    'sourceCheckAttemptCount',
    'expectedFileCount',
    'readyFileCount',
    'missingFileCount',
    'pipelineAttemptCount',
    'consecutivePipelineFailureCount',
    'pipelineFailureLimit',
    'importedFileCount',
    'failedFileCount',
    'aggregatedRowCount',
    'generatedFeatureCount',
    'affectedFeatureCount',
    'skippedFeatureCount',
  ])
  assertStrings(record, ['exchange', 'marketType', 'symbol', 'displayName', 'status', 'updatedAt'])
  readRunStatus(record.status)
  assertNullableStrings(record, [
    'failureStage',
    'errorMessage',
    'lastSourceCheckedAt',
    'nextSourceCheckAt',
    'sourceReadyAt',
    'pipelineLeaseUntil',
    'completedAt',
    'failedAt',
    'retryExhaustedAt',
  ])
  return record as AdminBatchSymbolRunSummary
}

function parseExpectedFile(value: unknown): AdminBatchExpectedFile {
  const record = readRecord(value, 'expected file')
  readNumber(record.id, 'expected file id')
  assertStrings(record, ['interval', 'status', 'sourceUrl', 'checksumUrl'])
  readNullableString(record.checkedAt, 'checkedAt')
  return {
    ...record,
    dataFile: record.dataFile === null ? null : parseDataFile(record.dataFile),
  } as AdminBatchExpectedFile
}

function parseDataFile(value: unknown): AdminBatchDataFile {
  const record = readRecord(value, 'data file')
  assertNumbers(record, ['id', 'attemptCount'])
  assertNullableNumbers(record, ['rowCount', 'importedRowCount', 'fileSizeBytes'])
  assertStrings(record, ['status', 'updatedAt'])
  assertNullableStrings(record, [
    'errorMessage',
    'storagePath',
    'discoveredAt',
    'downloadedAt',
    'claimedAt',
    'leaseUntil',
    'nextAttemptAt',
    'importedAt',
  ])
  return record as AdminBatchDataFile
}

function parseLifecycleItem(value: unknown): AdminSymbolLifecycleItem {
  const record = readRecord(value, 'lifecycle item')
  assertNumbers(record, ['symbolId', 'missingObservationCount'])
  assertStrings(record, ['lifecycleCategory', 'exchange', 'marketType', 'symbol', 'displayName', 'status'])
  readLifecycleCategory(record.lifecycleCategory)
  assertNullableStrings(record, [
    'providerStatus',
    'lastMissingObservationDate',
    'firstSeenAt',
    'lastSeenAt',
    'statusObservedAt',
    'reasonCode',
  ])
  return record as AdminSymbolLifecycleItem
}

function readRunStatus(value: unknown): AdminBatchRunStatus {
  if (typeof value !== 'string' || !(adminBatchRunStatuses as readonly string[]).includes(value)) {
    throw new Error('Invalid admin batch run status')
  }
  return value as AdminBatchRunStatus
}

function readLifecycleCategory(value: unknown): AdminSymbolLifecycleCategory {
  if (
    typeof value !== 'string'
    || !(adminSymbolLifecycleCategories as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid symbol lifecycle category')
  }
  return value as AdminSymbolLifecycleCategory
}

function readLifecycleQueryCategory(value: unknown): AdminSymbolLifecycleQueryCategory {
  if (value === 'ALL') {
    return value
  }
  return readLifecycleCategory(value)
}

function readRecord(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`Invalid ${label}`)
  }
  return value as Record<string, unknown>
}

function readArray(value: unknown, label: string): unknown[] {
  if (!Array.isArray(value)) {
    throw new Error(`Invalid ${label}`)
  }
  return value
}

function readNumber(value: unknown, label: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid ${label}`)
  }
  return value
}

function readNullableNumber(value: unknown, label: string): number | null {
  return value === null ? null : readNumber(value, label)
}

function readString(value: unknown, label: string): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid ${label}`)
  }
  return value
}

function readNullableString(value: unknown, label: string): string | null {
  return value === null ? null : readString(value, label)
}

function assertNumbers(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readNumber(record[key], key))
}

function assertNullableNumbers(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readNullableNumber(record[key], key))
}

function assertStrings(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readString(record[key], key))
}

function assertNullableStrings(record: Record<string, unknown>, keys: string[]) {
  keys.forEach((key) => readNullableString(record[key], key))
}
