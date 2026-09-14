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

export const adminBatchExecutionTriggerTypes = ['AUTOMATIC', 'MANUAL'] as const
export type AdminBatchExecutionTriggerType = typeof adminBatchExecutionTriggerTypes[number]

export const adminBatchManualRequestStatuses = [
  'QUEUED',
  'LAUNCH_REQUESTED',
  'LAUNCH_FAILED',
  'WAITING_FOR_LOCK',
  'RUNNING',
  'COMPLETED',
  'COMPLETED_WITH_WARNINGS',
  'FAILED',
] as const
export type AdminBatchManualRequestStatus = typeof adminBatchManualRequestStatuses[number]

export const adminBatchManualMarketTypes = ['SPOT', 'USD_M_FUTURES'] as const
export type AdminBatchManualMarketType = typeof adminBatchManualMarketTypes[number]

export const adminBatchManualSourceIntervals = ['5m', '1h', '1d'] as const
export type AdminBatchManualSourceInterval = typeof adminBatchManualSourceIntervals[number]

export const adminBatchManualSymbolSelectionModes = ['EXPLICIT', 'ALL'] as const
export type AdminBatchManualSymbolSelectionMode = typeof adminBatchManualSymbolSelectionModes[number]

export const adminBatchManualGeneratedIntervals = [
  '5m', '15m', '30m',
  '1h', '2h', '4h', '6h', '8h', '12h',
  '1d', '3d', '1w',
] as const
export type AdminBatchManualGeneratedInterval = typeof adminBatchManualGeneratedIntervals[number]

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
  'NOT_TRADING',
  'UNSUPPORTED_CANDIDATE',
  'UNSUPPORTED_COMPLETED',
] as const

export type AdminSymbolLifecycleCategory = typeof adminSymbolLifecycleCategories[number]
export type AdminSymbolLifecycleQueryCategory = 'ALL' | AdminSymbolLifecycleCategory
export const adminSymbolLifecycleReasonCodes = [
  'ACTIVE',
  'PROVIDER_NOT_TRADING',
  'MISSING_FROM_EXCHANGE_INFO_CANDIDATE',
  'PROVIDER_STATUS_DELISTED',
  'MISSING_FROM_EXCHANGE_INFO_CONFIRMED',
] as const
export type AdminSymbolLifecycleReasonCode = typeof adminSymbolLifecycleReasonCodes[number]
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
  completedAt: string | null
  failedAt: string | null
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
  triggerType: AdminBatchExecutionTriggerType
  manualRequestId: number | null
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

export type AdminBatchManualRequestInput = {
  targetDay: string
  marketTypes: AdminBatchManualMarketType[]
  sourceIntervals: AdminBatchManualSourceInterval[]
  symbolSelectionMode: AdminBatchManualSymbolSelectionMode
  symbols: string[]
  reason: string | null
}

export type AdminBatchMonthlyRequestInput = Omit<AdminBatchManualRequestInput, 'targetDay' | 'sourceIntervals'> & {
  targetMonth: string
}

export type AdminBatchManualSubmission = AdminBatchManualRequestInput | AdminBatchMonthlyRequestInput

export type AdminBatchManualRequestSummary = ({
  periodType: 'DAILY'
  targetDay: string
  targetMonth?: null
} | {
  periodType: 'MONTHLY'
  targetDay: null
  targetMonth: string
}) & {
  requestId: number
  marketTypes: AdminBatchManualMarketType[]
  symbolSelectionMode: AdminBatchManualSymbolSelectionMode
  symbols: string[]
  sourceIntervals: AdminBatchManualSourceInterval[]
  generatedIntervals: AdminBatchManualGeneratedInterval[]
  quoteAssets: string[]
  status: AdminBatchManualRequestStatus
  requestedByEmail: string
  reason: string | null
  errorMessage: string | null
  launchMode: string | null
  launchMessage: string | null
  createdAt: string
  launchRequestedAt: string | null
  startedAt: string | null
  completedAt: string | null
}

export type AdminBatchManualRequestPage = {
  items: AdminBatchManualRequestSummary[]
  pagination: AdminBatchPagination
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
  featurePreparationDurationMs: number | null
  featureQueueDurationMs: number | null
  featureWriteDurationMs: number | null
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
  notTradingSymbolCount: number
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
  reasonCode: AdminSymbolLifecycleReasonCode | null
}

export type AdminSymbolLifecyclePage = {
  category: AdminSymbolLifecycleQueryCategory
  asOf: string
  observationZone: string
  items: AdminSymbolLifecycleItem[]
  pagination: AdminBatchPagination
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
