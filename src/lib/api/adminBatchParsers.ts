import {
  adminBatchExecutionStages,
  adminBatchExecutionStatuses,
  adminBatchExecutionTargetStatuses,
  adminBatchExecutionTriggerTypes,
  adminBatchManualGeneratedIntervals,
  adminBatchManualMarketTypes,
  adminBatchManualRequestStatuses,
  adminBatchManualSourceIntervals,
  adminBatchManualSymbolSelectionModes,
  adminBatchRunStatuses,
  adminSymbolLifecycleCategories,
  adminSymbolLifecycleEventTypes,
  adminSymbolLifecycleReasonCodes,
  type AdminBatchCurrentExecutionResponse,
  type AdminBatchDataFile,
  type AdminBatchExecutionPage,
  type AdminBatchExecutionStage,
  type AdminBatchExecutionStatus,
  type AdminBatchExecutionSummary,
  type AdminBatchExecutionTarget,
  type AdminBatchExecutionTargetStatus,
  type AdminBatchExpectedFile,
  type AdminBatchManualGeneratedInterval,
  type AdminBatchManualMarketType,
  type AdminBatchManualRequestPage,
  type AdminBatchManualRequestStatus,
  type AdminBatchManualRequestSummary,
  type AdminBatchManualSourceInterval,
  type AdminBatchManualSymbolSelectionMode,
  type AdminBatchPagination,
  type AdminBatchRunDetail,
  type AdminBatchRunPage,
  type AdminBatchRunStatus,
  type AdminBatchRunSummary,
  type AdminBatchStageTimeline,
  type AdminBatchSymbolRunDetail,
  type AdminBatchSymbolRunPage,
  type AdminBatchSymbolRunSummary,
  type AdminSymbolLifecycleCategory,
  type AdminSymbolLifecycleEvent,
  type AdminSymbolLifecycleEventPage,
  type AdminSymbolLifecycleEventQueryType,
  type AdminSymbolLifecycleEventSummary,
  type AdminSymbolLifecycleEventType,
  type AdminSymbolLifecycleItem,
  type AdminSymbolLifecyclePage,
  type AdminSymbolLifecycleQueryCategory,
  type AdminSymbolLifecycleReasonCode,
  type AdminSymbolLifecycleSummary,
} from './adminBatchTypes.ts'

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

export function parseAdminBatchManualRequestPage(value: unknown): AdminBatchManualRequestPage {
  const record = readRecord(value, 'manual batch request page')
  return {
    items: readArray(record.items, 'manual batch request page items')
      .map(parseManualBatchRequestSummary),
    pagination: parsePagination(record.pagination),
  }
}

export function parseAdminBatchManualRequest(value: unknown): AdminBatchManualRequestSummary {
  return parseManualBatchRequestSummary(value)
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
    'notTradingSymbolCount',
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
    'completedAt',
    'failedAt',
  ])
  assertNullableNumbers(record, ['targetDurationMs'])
  return record as AdminBatchRunSummary
}

function parseBatchExecutionSummary(value: unknown): AdminBatchExecutionSummary {
  const record = readRecord(value, 'batch execution summary')
  assertNumbers(record, ['batchExecutionId', 'plannedTargetCount', 'completedTargetCount'])
  assertStrings(record, ['triggerType', 'scopeKey', 'status', 'startedAt'])
  readExecutionTriggerType(record.triggerType)
  readExecutionStatus(record.status)
  assertNullableNumbers(record, ['manualRequestId'])
  assertNullableStrings(record, ['completedAt', 'currentStage', 'currentTargetDay'])
  if (record.currentStage !== null) {
    readExecutionStage(record.currentStage)
  }
  assertNullableNumbers(record, ['durationMs'])
  const targets = readArray(record.targets, 'batch execution targets').map(parseBatchExecutionTarget)

  return { ...record, targets } as AdminBatchExecutionSummary
}

function parseManualBatchRequestSummary(value: unknown): AdminBatchManualRequestSummary {
  const record = readRecord(value, 'manual batch request summary')
  readNumber(record.requestId, 'requestId')
  assertStrings(record, [
    'periodType',
    'targetDay',
    'status',
    'symbolSelectionMode',
    'requestedByEmail',
    'createdAt',
  ])
  if (record.periodType !== 'DAILY') {
    throw new Error('Invalid manual batch period type')
  }
  readManualRequestStatus(record.status)
  readManualSymbolSelectionMode(record.symbolSelectionMode)
  const marketTypes = readArray(record.marketTypes, 'manual batch market types')
    .map(readManualMarketType)
  const symbols = readStringArray(record.symbols, 'manual batch symbols')
  const sourceIntervals = readArray(record.sourceIntervals, 'manual batch source intervals')
    .map(readManualSourceInterval)
  const generatedIntervals = readArray(
    record.generatedIntervals,
    'manual batch generated intervals',
  ).map(readManualGeneratedInterval)
  const quoteAssets = readStringArray(record.quoteAssets, 'manual batch quote assets')
  assertNullableStrings(record, [
    'reason',
    'errorMessage',
    'launchMode',
    'launchMessage',
    'launchRequestedAt',
    'startedAt',
    'completedAt',
  ])

  return {
    ...record,
    generatedIntervals,
    marketTypes,
    quoteAssets,
    sourceIntervals,
    symbols,
  } as AdminBatchManualRequestSummary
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
  if (record.reasonCode !== null) {
    readLifecycleReasonCode(record.reasonCode)
  }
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

function readLifecycleReasonCode(value: unknown): AdminSymbolLifecycleReasonCode {
  if (
    typeof value !== 'string'
    || !(adminSymbolLifecycleReasonCodes as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid symbol lifecycle reason code')
  }
  return value as AdminSymbolLifecycleReasonCode
}

function readLifecycleQueryCategory(value: unknown): AdminSymbolLifecycleQueryCategory {
  return value === 'ALL' ? value : readLifecycleCategory(value)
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

function readExecutionTriggerType(value: unknown) {
  if (
    typeof value !== 'string'
    || !(adminBatchExecutionTriggerTypes as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid admin batch execution trigger type')
  }
  return value
}

function readManualRequestStatus(value: unknown): AdminBatchManualRequestStatus {
  if (
    typeof value !== 'string'
    || !(adminBatchManualRequestStatuses as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid manual batch request status')
  }
  return value as AdminBatchManualRequestStatus
}

function readManualMarketType(value: unknown): AdminBatchManualMarketType {
  if (
    typeof value !== 'string'
    || !(adminBatchManualMarketTypes as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid manual batch market type')
  }
  return value as AdminBatchManualMarketType
}

function readManualSourceInterval(value: unknown): AdminBatchManualSourceInterval {
  if (
    typeof value !== 'string'
    || !(adminBatchManualSourceIntervals as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid manual batch source interval')
  }
  return value as AdminBatchManualSourceInterval
}

function readManualSymbolSelectionMode(value: unknown): AdminBatchManualSymbolSelectionMode {
  if (
    typeof value !== 'string'
    || !(adminBatchManualSymbolSelectionModes as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid manual batch symbol selection mode')
  }
  return value as AdminBatchManualSymbolSelectionMode
}

function readManualGeneratedInterval(value: unknown): AdminBatchManualGeneratedInterval {
  if (
    typeof value !== 'string'
    || !(adminBatchManualGeneratedIntervals as readonly string[]).includes(value)
  ) {
    throw new Error('Invalid manual batch generated interval')
  }
  return value as AdminBatchManualGeneratedInterval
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

function readStringArray(value: unknown, label: string): string[] {
  return readArray(value, label).map((item, index) => readString(item, `${label}[${index}]`))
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
