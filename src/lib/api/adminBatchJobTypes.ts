import type {
  AdminBatchExecutionSummary,
  AdminBatchExecutionTriggerType,
  AdminBatchManualMarketType,
  AdminBatchPagination,
} from './adminBatchTypes.ts'

export const adminJobExecutionStatuses = [
  'COMPLETED',
  'STARTING',
  'STARTED',
  'STOPPING',
  'STOPPED',
  'FAILED',
  'ABANDONED',
  'UNKNOWN',
] as const

export type AdminJobExecutionStatus = typeof adminJobExecutionStatuses[number]
export type AdminJobEffectiveStatus = AdminJobExecutionStatus | 'COMPLETED_WITH_WARNINGS'

export const adminMetricsErrorCodes = ['EXECUTION_CONTEXT_UNREADABLE'] as const
export type AdminMetricsErrorCode = typeof adminMetricsErrorCodes[number]

export const adminHistoricalRecoveryTaskStatuses = [
  'PENDING',
  'SOURCE_INCOMPLETE',
  'INGESTING',
  'AGGREGATING',
  'GENERATING_FEATURES',
  'COMPLETED',
  'FAILED',
] as const

export type AdminHistoricalRecoveryTaskStatus =
  typeof adminHistoricalRecoveryTaskStatuses[number]

export type AdminJobExecutionSummary = {
  executionId: number
  jobName: string
  jobType: string
  category: string
  triggerType: AdminBatchExecutionTriggerType
  status: AdminJobExecutionStatus
  effectiveStatus: AdminJobEffectiveStatus
  createdAt: string | null
  startedAt: string | null
  completedAt: string | null
  lastUpdatedAt: string | null
  durationMs: number | null
  stepCount: number
  completedStepCount: number
  currentStepName: string | null
  readCount: number
  writeCount: number
  filterCount: number
  skipCount: number
  metrics: Record<string, number>
  exitCode: string | null
  exitMessage: string | null
  parameters: Record<string, string>
  metricsAvailable: boolean
  metricsErrorCode: AdminMetricsErrorCode | null
}

export type AdminJobExecutionPage = {
  items: AdminJobExecutionSummary[]
  pagination: AdminBatchPagination
}

export type AdminCurrentJobExecutions = {
  items: AdminJobExecutionSummary[]
}

export type AdminJobStepExecutionSummary = {
  stepExecutionId: number
  stepName: string
  status: AdminJobExecutionStatus
  startedAt: string | null
  completedAt: string | null
  lastUpdatedAt: string | null
  durationMs: number | null
  commitCount: number
  rollbackCount: number
  readCount: number
  writeCount: number
  filterCount: number
  skipCount: number
  exitCode: string | null
  exitMessage: string | null
  metrics: Record<string, unknown>
  metricsAvailable: boolean
  metricsErrorCode: AdminMetricsErrorCode | null
}

export type AdminHistoricalRecoverySnapshot = {
  scope: 'CURRENT_TARGET_MONTH_STATE'
  targetMonth: string
  taskCount: number
  statusCounts: Record<string, number>
  expectedFileCount: number
  availableFileCount: number
  importedFileCount: number
  failedFileCount: number
  sourceCandleRowCount: number
  aggregatedRowCount: number
  generatedFeatureCount: number
  affectedFeatureCount: number
  skippedFeatureCount: number
  lastUpdatedAt: string | null
}

export type AdminJobExecutionDetail = {
  execution: AdminJobExecutionSummary
  steps: AdminJobStepExecutionSummary[]
  dailyExecution: AdminBatchExecutionSummary | null
  historicalRecovery: AdminHistoricalRecoverySnapshot | null
}

export type AdminHistoricalRecoveryTaskSummary = {
  taskId: number
  targetMonth: string
  marketType: AdminBatchManualMarketType
  symbol: string
  status: AdminHistoricalRecoveryTaskStatus
  expectedFileCount: number
  availableFileCount: number
  importedFileCount: number
  failedFileCount: number
  sourceCandleRowCount: number
  aggregatedRowCount: number
  generatedFeatureCount: number
  affectedFeatureCount: number
  skippedFeatureCount: number
  pipelineAttemptCount: number
  pipelineLeaseUntil: string | null
  ingestionCompletedAt: string | null
  aggregationCompletedAt: string | null
  featureCompletedAt: string | null
  completedAt: string | null
  failedAt: string | null
  failureStage: string | null
  errorMessage: string | null
  createdAt: string | null
  updatedAt: string | null
}

export type AdminHistoricalRecoveryTaskPage = {
  targetMonth: string
  items: AdminHistoricalRecoveryTaskSummary[]
  pagination: AdminBatchPagination
}
