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

export const adminBatchExecutionStatuses = [
  'UNKNOWN',
  'STARTING',
  'STARTED',
  'STOPPING',
  'STOPPED',
  'FAILED',
  'COMPLETED',
  'ABANDONED',
] as const

export type AdminBatchExecutionStatus = typeof adminBatchExecutionStatuses[number]

export const adminBatchExecutionStages = [
  'PREPARING',
  'PROCESSING_TARGET',
  'COORDINATING',
  'FINALIZING',
] as const

export type AdminBatchExecutionStage = typeof adminBatchExecutionStages[number]

export const adminBatchExecutionTargetStatuses = [
  'PLANNED',
  'PROCESSING_TARGET',
  ...adminBatchRunStatuses,
] as const

export type AdminBatchExecutionTargetStatus = typeof adminBatchExecutionTargetStatuses[number]

export const adminBatchSymbolRunStatusGroups = ['UNFINISHED'] as const
export type AdminBatchSymbolRunStatusGroup = typeof adminBatchSymbolRunStatusGroups[number]
export type AdminBatchSymbolRunStatusFilter = AdminBatchRunStatus | AdminBatchSymbolRunStatusGroup | ''

export const adminSymbolLifecycleCategories = [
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
  pipelineFailureLimit: number
  expectedFileCount: number
  readyFileCount: number
  missingFileCount: number
  checkErrorFileCount: number
  importedFileCount: number
  failedFileCount: number
  sourceCandleRowCount: number
  pipelineAttemptCount: number
  aggregatedRowCount: number
  generatedFeatureCount: number
  affectedFeatureCount: number
  skippedFeatureCount: number
  featureRowCount: number
  totalProcessedRowCount: number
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
  targetDurationMs: number | null
  createdAt: string
  updatedAt: string
}

export type AdminBatchRunPage = {
  items: AdminBatchRunSummary[]
  pagination: AdminBatchPagination
}

export type AdminBatchExecutionSummary = {
  batchExecutionId: number
  scopeKey: string
  status: AdminBatchExecutionStatus
  currentStage: AdminBatchExecutionStage | null
  currentTargetDay: string | null
  plannedTargetCount: number
  completedTargetCount: number
  targets: AdminBatchExecutionTarget[]
  startedAt: string
  completedAt: string | null
  durationMs: number | null
}

export type AdminBatchExecutionTarget = {
  targetDay: string
  runId: number | null
  status: AdminBatchExecutionTargetStatus
  selectionReason: 'REQUESTED' | 'BACKLOG'
  startedAt: string | null
  completedAt: string | null
  durationMs: number | null
}

export type AdminBatchCurrentExecutionResponse = {
  execution: AdminBatchExecutionSummary | null
}

export type AdminBatchExecutionPage = {
  items: AdminBatchExecutionSummary[]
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
  checkErrorFileCount: number
  pipelineAttemptCount: number
  consecutivePipelineFailureCount: number
  pipelineFailureLimit: number
  importedFileCount: number
  failedFileCount: number
  sourceCandleRowCount: number
  aggregatedRowCount: number
  generatedFeatureCount: number
  affectedFeatureCount: number
  skippedFeatureCount: number
  featureRowCount: number
  totalProcessedRowCount: number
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
  deduplicatedRowCount: number
  ingestionWarningMessage: string | null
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
  checkErrorMessage: string | null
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
  asOf: string
  observationZone: string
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
  asOf: string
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

export const adminSymbolLifecycleEventTypes = ['NEW', 'UNSUPPORTED_COMPLETED'] as const
export type AdminSymbolLifecycleEventType = typeof adminSymbolLifecycleEventTypes[number]
export type AdminSymbolLifecycleEventQueryType = 'ALL' | AdminSymbolLifecycleEventType

export type AdminSymbolLifecycleEventSummary = {
  targetDay: string | null
  newSymbolCount: number
  unsupportedCompletedCount: number
}

export type AdminSymbolLifecycleEvent = {
  eventId: number
  eventType: AdminSymbolLifecycleEventType
  targetDay: string
  runId: number
  symbolId: number
  exchange: string
  marketType: string
  symbol: string
  displayName: string
  occurredAt: string
  reasonCode: string | null
}

export type AdminSymbolLifecycleEventPage = {
  eventType: AdminSymbolLifecycleEventQueryType
  targetDay: string | null
  items: AdminSymbolLifecycleEvent[]
  pagination: AdminBatchPagination
}

type ExecutionListParams = {
  executedOn?: string
  page: number
  size?: number
}

type SymbolRunListParams = {
  marketType?: string
  page: number
  query?: string
  size?: number
  status?: AdminBatchRunStatus | ''
  statusGroup?: AdminBatchSymbolRunStatusGroup
}

type LifecycleParams = {
  assetClass: AdminSymbolAssetClass
  category: AdminSymbolLifecycleQueryCategory
  exchange: AdminSymbolExchange
  page: number
  size?: number
}

type LifecycleSummaryParams = Pick<LifecycleParams, 'assetClass' | 'exchange'>

type LifecycleEventParams = {
  eventType: AdminSymbolLifecycleEventQueryType
  page: number
  size?: number
  targetDay?: string
}

type LifecycleEventSummaryParams = Pick<LifecycleEventParams, 'targetDay'>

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

export function getAdminBatchExecutions(params: ExecutionListParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/executions${toQueryString(params)}`,
    parseAdminBatchExecutionPage,
    signal,
  )
}

export function getAdminBatchCurrentExecution(signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/executions/current`,
    parseAdminBatchCurrentExecution,
    signal,
  )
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
    `${adminBatchBasePath}/symbol-lifecycle/current/summary${toQueryString(params)}`,
    parseAdminSymbolLifecycleSummary,
    signal,
  )
}

export function getAdminSymbolLifecycle(params: LifecycleParams, signal?: AbortSignal) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/current${toQueryString(params)}`,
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

export function getAdminSymbolLifecycleEventSummary(
  params: LifecycleEventSummaryParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/events/summary${toQueryString(params)}`,
    parseAdminSymbolLifecycleEventSummary,
    signal,
  )
}

export function getAdminSymbolLifecycleEvents(
  params: LifecycleEventParams,
  signal?: AbortSignal,
) {
  return getJson(
    `${adminBatchBasePath}/symbol-lifecycle/events${toQueryString(params)}`,
    parseAdminSymbolLifecycleEventPage,
    signal,
  )
}

export function parseAdminBatchExecutionPage(value: unknown): AdminBatchExecutionPage {
  const record = readRecord(value, 'batch execution page')
  return {
    items: readArray(record.items, 'batch execution page items').map(parseBatchExecutionSummary),
    pagination: parsePagination(record.pagination),
  }
}

export function parseAdminBatchCurrentExecution(value: unknown): AdminBatchCurrentExecutionResponse {
  const record = readRecord(value, 'current batch execution')
  return {
    execution: record.execution === null ? null : parseBatchExecutionSummary(record.execution),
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
  assertStrings(record, ['asOf', 'observationZone'])
  assertNumbers(record, [
    'activeSymbolCount',
    'unsupportedCandidateCount',
    'unsupportedCompletedCount',
  ])
  return record as AdminSymbolLifecycleSummary
}

export function parseAdminSymbolLifecyclePage(value: unknown): AdminSymbolLifecyclePage {
  const record = readRecord(value, 'lifecycle page')
  readLifecycleQueryCategory(record.category)
  assertStrings(record, ['asOf', 'observationZone'])
  return {
    category: record.category as AdminSymbolLifecycleQueryCategory,
    asOf: record.asOf as string,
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
    'pipelineFailureLimit',
    'expectedFileCount',
    'readyFileCount',
    'missingFileCount',
    'checkErrorFileCount',
    'importedFileCount',
    'failedFileCount',
    'sourceCandleRowCount',
    'pipelineAttemptCount',
    'aggregatedRowCount',
    'generatedFeatureCount',
    'affectedFeatureCount',
    'skippedFeatureCount',
    'featureRowCount',
    'totalProcessedRowCount',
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
  assertNullableNumbers(record, ['targetDurationMs'])
  return record as AdminBatchRunSummary
}

export function parseAdminSymbolLifecycleEventSummary(
  value: unknown,
): AdminSymbolLifecycleEventSummary {
  const record = readRecord(value, 'lifecycle event summary')
  assertNullableStrings(record, ['targetDay'])
  assertNumbers(record, ['newSymbolCount', 'unsupportedCompletedCount'])
  return record as AdminSymbolLifecycleEventSummary
}

export function parseAdminSymbolLifecycleEventPage(value: unknown): AdminSymbolLifecycleEventPage {
  const record = readRecord(value, 'lifecycle event page')
  readLifecycleEventQueryType(record.eventType)
  assertNullableStrings(record, ['targetDay'])
  return {
    eventType: record.eventType as AdminSymbolLifecycleEventQueryType,
    targetDay: record.targetDay as string | null,
    items: readArray(record.items, 'lifecycle event items').map(parseLifecycleEvent),
    pagination: parsePagination(record.pagination),
  }
}

function parseBatchExecutionSummary(value: unknown): AdminBatchExecutionSummary {
  const record = readRecord(value, 'batch execution summary')
  assertNumbers(record, ['batchExecutionId', 'plannedTargetCount', 'completedTargetCount'])
  assertStrings(record, ['scopeKey', 'status', 'startedAt'])
  readExecutionStatus(record.status)
  assertNullableStrings(record, ['completedAt', 'currentStage', 'currentTargetDay'])
  if (record.currentStage !== null) {
    readExecutionStage(record.currentStage)
  }
  assertNullableNumbers(record, ['durationMs'])
  const targets = readArray(record.targets, 'batch execution targets').map(parseBatchExecutionTarget)

  return { ...record, targets } as AdminBatchExecutionSummary
}

function parseBatchExecutionTarget(value: unknown): AdminBatchExecutionTarget {
  const record = readRecord(value, 'batch execution target')
  assertStrings(record, ['targetDay', 'selectionReason'])
  if (record.selectionReason !== 'REQUESTED' && record.selectionReason !== 'BACKLOG') {
    throw new Error('Invalid batch execution target selection reason')
  }
  assertNullableNumbers(record, ['runId', 'durationMs'])
  assertStrings(record, ['status'])
  assertNullableStrings(record, ['startedAt', 'completedAt'])
  readExecutionTargetStatus(record.status)
  return record as AdminBatchExecutionTarget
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
    'checkErrorFileCount',
    'pipelineAttemptCount',
    'consecutivePipelineFailureCount',
    'pipelineFailureLimit',
    'importedFileCount',
    'failedFileCount',
    'sourceCandleRowCount',
    'aggregatedRowCount',
    'generatedFeatureCount',
    'affectedFeatureCount',
    'skippedFeatureCount',
    'featureRowCount',
    'totalProcessedRowCount',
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
  assertNullableStrings(record, ['checkedAt', 'checkErrorMessage'])
  return {
    ...record,
    dataFile: record.dataFile === null ? null : parseDataFile(record.dataFile),
  } as AdminBatchExpectedFile
}

function parseDataFile(value: unknown): AdminBatchDataFile {
  const record = readRecord(value, 'data file')
  assertNumbers(record, ['id', 'attemptCount', 'deduplicatedRowCount'])
  assertNullableNumbers(record, ['rowCount', 'importedRowCount', 'fileSizeBytes'])
  assertStrings(record, ['status', 'updatedAt'])
  assertNullableStrings(record, [
    'ingestionWarningMessage',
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

function parseLifecycleEvent(value: unknown): AdminSymbolLifecycleEvent {
  const record = readRecord(value, 'lifecycle event')
  assertNumbers(record, ['eventId', 'runId', 'symbolId'])
  assertStrings(record, [
    'eventType',
    'targetDay',
    'exchange',
    'marketType',
    'symbol',
    'displayName',
    'occurredAt',
  ])
  readLifecycleEventType(record.eventType)
  assertNullableStrings(record, ['reasonCode'])
  return record as AdminSymbolLifecycleEvent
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

function readExecutionStatus(value: unknown): AdminBatchExecutionStatus {
  if (
    typeof value !== 'string'
    || !(adminBatchExecutionStatuses as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid admin batch execution status')
  }
  return value as AdminBatchExecutionStatus
}

function readExecutionStage(value: unknown): AdminBatchExecutionStage {
  if (
    typeof value !== 'string'
    || !(adminBatchExecutionStages as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid admin batch execution stage')
  }
  return value as AdminBatchExecutionStage
}

function readExecutionTargetStatus(value: unknown): AdminBatchExecutionTargetStatus {
  if (
    typeof value !== 'string'
    || !(adminBatchExecutionTargetStatuses as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid admin batch execution target status')
  }
  return value as AdminBatchExecutionTargetStatus
}

function readLifecycleEventType(value: unknown): AdminSymbolLifecycleEventType {
  if (
    typeof value !== 'string'
    || !(adminSymbolLifecycleEventTypes as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid symbol lifecycle event type')
  }
  return value as AdminSymbolLifecycleEventType
}

function readLifecycleEventQueryType(value: unknown): AdminSymbolLifecycleEventQueryType {
  return value === 'ALL' ? value : readLifecycleEventType(value)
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
