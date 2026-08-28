import { parseAdminBatchExecutionSummary } from './adminBatchParsers.ts'
import {
  adminBatchExecutionTriggerTypes,
  adminBatchManualMarketTypes,
} from './adminBatchTypes.ts'
import {
  adminHistoricalRecoveryTaskStatuses,
  adminJobExecutionStatuses,
  adminMetricsErrorCodes,
  type AdminCurrentJobExecutions,
  type AdminHistoricalRecoverySnapshot,
  type AdminHistoricalRecoveryTaskPage,
  type AdminHistoricalRecoveryTaskSummary,
  type AdminJobEffectiveStatus,
  type AdminJobExecutionDetail,
  type AdminJobExecutionPage,
  type AdminJobExecutionSummary,
  type AdminJobStepExecutionSummary,
} from './adminBatchJobTypes.ts'
import {
  assertMember,
  assertNullableNumbers,
  assertNullableStrings,
  assertNumbers,
  assertStrings,
  parseAdminBatchPagination as parsePagination,
  readArray,
  readBoolean,
  readNullableNumber,
  readNullableString,
  readNumber,
  readNumberRecord,
  readRecord,
  readString,
  readStringRecord,
} from './adminBatchResponseReaders.ts'

export function parseAdminJobExecutionPage(value: unknown): AdminJobExecutionPage {
  const record = readRecord(value, 'job execution page')
  return {
    items: readArray(record.items, 'job execution items').map(parseAdminJobExecutionSummary),
    pagination: parsePagination(record.pagination),
  }
}

export function parseAdminCurrentJobExecutions(value: unknown): AdminCurrentJobExecutions {
  const record = readRecord(value, 'current job executions')
  return {
    items: readArray(record.items, 'current job execution items').map(parseAdminJobExecutionSummary),
  }
}

export function parseAdminJobExecutionDetail(value: unknown): AdminJobExecutionDetail {
  const record = readRecord(value, 'job execution detail')
  return {
    execution: parseAdminJobExecutionSummary(record.execution),
    steps: readArray(record.steps, 'job execution steps').map(parseJobStepExecutionSummary),
    dailyExecution: record.dailyExecution === null
      ? null
      : parseAdminBatchExecutionSummary(record.dailyExecution),
    historicalRecovery: record.historicalRecovery === null
      ? null
      : parseHistoricalRecoverySnapshot(record.historicalRecovery),
  }
}

export function parseAdminHistoricalRecoveryTaskPage(
  value: unknown,
): AdminHistoricalRecoveryTaskPage {
  const record = readRecord(value, 'historical recovery task page')
  return {
    targetMonth: readString(record.targetMonth, 'historical recovery targetMonth'),
    items: readArray(record.items, 'historical recovery tasks').map(parseAdminHistoricalRecoveryTask),
    pagination: parsePagination(record.pagination),
  }
}

export function parseAdminHistoricalRecoveryTask(
  value: unknown,
): AdminHistoricalRecoveryTaskSummary {
  const record = readRecord(value, 'historical recovery task')
  const marketType = readString(record.marketType, 'historical recovery marketType')
  const status = readString(record.status, 'historical recovery status')
  assertMember(marketType, adminBatchManualMarketTypes, 'historical recovery marketType')
  assertMember(status, adminHistoricalRecoveryTaskStatuses, 'historical recovery status')
  assertNumbers(record, [
    'taskId',
    'expectedFileCount',
    'availableFileCount',
    'importedFileCount',
    'failedFileCount',
    'sourceCandleRowCount',
    'aggregatedRowCount',
    'generatedFeatureCount',
    'affectedFeatureCount',
    'skippedFeatureCount',
    'pipelineAttemptCount',
  ])
  assertStrings(record, ['targetMonth', 'symbol'])
  assertNullableStrings(record, [
    'pipelineLeaseUntil',
    'ingestionCompletedAt',
    'aggregationCompletedAt',
    'featureCompletedAt',
    'completedAt',
    'failedAt',
    'failureStage',
    'errorMessage',
    'createdAt',
    'updatedAt',
  ])
  return {
    affectedFeatureCount: readNumber(record.affectedFeatureCount, 'affectedFeatureCount'),
    aggregatedRowCount: readNumber(record.aggregatedRowCount, 'aggregatedRowCount'),
    aggregationCompletedAt: readNullableString(record.aggregationCompletedAt, 'aggregationCompletedAt'),
    availableFileCount: readNumber(record.availableFileCount, 'availableFileCount'),
    completedAt: readNullableString(record.completedAt, 'completedAt'),
    createdAt: readNullableString(record.createdAt, 'createdAt'),
    errorMessage: readNullableString(record.errorMessage, 'errorMessage'),
    expectedFileCount: readNumber(record.expectedFileCount, 'expectedFileCount'),
    failedAt: readNullableString(record.failedAt, 'failedAt'),
    failedFileCount: readNumber(record.failedFileCount, 'failedFileCount'),
    failureStage: readNullableString(record.failureStage, 'failureStage'),
    featureCompletedAt: readNullableString(record.featureCompletedAt, 'featureCompletedAt'),
    generatedFeatureCount: readNumber(record.generatedFeatureCount, 'generatedFeatureCount'),
    importedFileCount: readNumber(record.importedFileCount, 'importedFileCount'),
    ingestionCompletedAt: readNullableString(record.ingestionCompletedAt, 'ingestionCompletedAt'),
    marketType,
    pipelineAttemptCount: readNumber(record.pipelineAttemptCount, 'pipelineAttemptCount'),
    pipelineLeaseUntil: readNullableString(record.pipelineLeaseUntil, 'pipelineLeaseUntil'),
    skippedFeatureCount: readNumber(record.skippedFeatureCount, 'skippedFeatureCount'),
    sourceCandleRowCount: readNumber(record.sourceCandleRowCount, 'sourceCandleRowCount'),
    status,
    symbol: readString(record.symbol, 'symbol'),
    targetMonth: readString(record.targetMonth, 'targetMonth'),
    taskId: readNumber(record.taskId, 'taskId'),
    updatedAt: readNullableString(record.updatedAt, 'updatedAt'),
  }
}

export function parseAdminJobExecutionSummary(value: unknown): AdminJobExecutionSummary {
  const record = readRecord(value, 'job execution')
  const triggerType = readString(record.triggerType, 'job execution triggerType')
  const status = readString(record.status, 'job execution status')
  const effectiveStatus = readString(record.effectiveStatus, 'job execution effectiveStatus')
  const metricsErrorCode = readNullableString(
    record.metricsErrorCode,
    'job execution metricsErrorCode',
  )
  assertMember(triggerType, adminBatchExecutionTriggerTypes, 'job execution triggerType')
  assertMember(status, adminJobExecutionStatuses, 'job execution status')
  if (effectiveStatus !== 'COMPLETED_WITH_WARNINGS') {
    assertMember(effectiveStatus, adminJobExecutionStatuses, 'job execution effectiveStatus')
  }
  if (metricsErrorCode !== null) {
    assertMember(metricsErrorCode, adminMetricsErrorCodes, 'job execution metricsErrorCode')
  }
  assertNumbers(record, [
    'executionId',
    'stepCount',
    'completedStepCount',
    'readCount',
    'writeCount',
    'filterCount',
    'skipCount',
  ])
  assertStrings(record, ['jobName', 'jobType', 'category'])
  assertNullableNumbers(record, ['durationMs'])
  assertNullableStrings(record, [
    'createdAt',
    'startedAt',
    'completedAt',
    'lastUpdatedAt',
    'currentStepName',
    'exitCode',
    'exitMessage',
  ])
  return {
    category: readString(record.category, 'category'),
    completedAt: readNullableString(record.completedAt, 'completedAt'),
    completedStepCount: readNumber(record.completedStepCount, 'completedStepCount'),
    createdAt: readNullableString(record.createdAt, 'createdAt'),
    currentStepName: readNullableString(record.currentStepName, 'currentStepName'),
    durationMs: readNullableNumber(record.durationMs, 'durationMs'),
    effectiveStatus: effectiveStatus as AdminJobEffectiveStatus,
    executionId: readNumber(record.executionId, 'executionId'),
    exitCode: readNullableString(record.exitCode, 'exitCode'),
    exitMessage: readNullableString(record.exitMessage, 'exitMessage'),
    filterCount: readNumber(record.filterCount, 'filterCount'),
    jobName: readString(record.jobName, 'jobName'),
    jobType: readString(record.jobType, 'jobType'),
    lastUpdatedAt: readNullableString(record.lastUpdatedAt, 'lastUpdatedAt'),
    metricsAvailable: readBoolean(record.metricsAvailable, 'metricsAvailable'),
    metricsErrorCode,
    metrics: readNumberRecord(record.metrics, 'job execution metrics'),
    parameters: readStringRecord(record.parameters, 'job execution parameters'),
    readCount: readNumber(record.readCount, 'readCount'),
    skipCount: readNumber(record.skipCount, 'skipCount'),
    startedAt: readNullableString(record.startedAt, 'startedAt'),
    status,
    stepCount: readNumber(record.stepCount, 'stepCount'),
    triggerType,
    writeCount: readNumber(record.writeCount, 'writeCount'),
  }
}

function parseJobStepExecutionSummary(value: unknown): AdminJobStepExecutionSummary {
  const record = readRecord(value, 'job step execution')
  const status = readString(record.status, 'job step execution status')
  const metricsErrorCode = readNullableString(
    record.metricsErrorCode,
    'job step execution metricsErrorCode',
  )
  assertMember(status, adminJobExecutionStatuses, 'job step execution status')
  if (metricsErrorCode !== null) {
    assertMember(metricsErrorCode, adminMetricsErrorCodes, 'job step execution metricsErrorCode')
  }
  assertNumbers(record, [
    'stepExecutionId',
    'commitCount',
    'rollbackCount',
    'readCount',
    'writeCount',
    'filterCount',
    'skipCount',
  ])
  assertStrings(record, ['stepName'])
  assertNullableNumbers(record, ['durationMs'])
  assertNullableStrings(record, [
    'startedAt',
    'completedAt',
    'lastUpdatedAt',
    'exitCode',
    'exitMessage',
  ])
  return {
    commitCount: readNumber(record.commitCount, 'commitCount'),
    completedAt: readNullableString(record.completedAt, 'completedAt'),
    durationMs: readNullableNumber(record.durationMs, 'durationMs'),
    exitCode: readNullableString(record.exitCode, 'exitCode'),
    exitMessage: readNullableString(record.exitMessage, 'exitMessage'),
    filterCount: readNumber(record.filterCount, 'filterCount'),
    lastUpdatedAt: readNullableString(record.lastUpdatedAt, 'lastUpdatedAt'),
    metrics: readRecord(record.metrics, 'job step execution metrics'),
    metricsAvailable: readBoolean(record.metricsAvailable, 'metricsAvailable'),
    metricsErrorCode,
    readCount: readNumber(record.readCount, 'readCount'),
    rollbackCount: readNumber(record.rollbackCount, 'rollbackCount'),
    skipCount: readNumber(record.skipCount, 'skipCount'),
    startedAt: readNullableString(record.startedAt, 'startedAt'),
    status,
    stepExecutionId: readNumber(record.stepExecutionId, 'stepExecutionId'),
    stepName: readString(record.stepName, 'stepName'),
    writeCount: readNumber(record.writeCount, 'writeCount'),
  }
}

function parseHistoricalRecoverySnapshot(value: unknown): AdminHistoricalRecoverySnapshot {
  const record = readRecord(value, 'historical recovery snapshot')
  const scope = readString(record.scope, 'historical recovery scope')
  if (scope !== 'CURRENT_TARGET_MONTH_STATE') {
    throw new Error('Invalid historical recovery scope')
  }
  assertStrings(record, ['targetMonth'])
  assertNumbers(record, [
    'taskCount',
    'expectedFileCount',
    'availableFileCount',
    'importedFileCount',
    'failedFileCount',
    'sourceCandleRowCount',
    'aggregatedRowCount',
    'generatedFeatureCount',
    'affectedFeatureCount',
    'skippedFeatureCount',
  ])
  assertNullableStrings(record, ['lastUpdatedAt'])
  return {
    affectedFeatureCount: readNumber(record.affectedFeatureCount, 'affectedFeatureCount'),
    aggregatedRowCount: readNumber(record.aggregatedRowCount, 'aggregatedRowCount'),
    availableFileCount: readNumber(record.availableFileCount, 'availableFileCount'),
    expectedFileCount: readNumber(record.expectedFileCount, 'expectedFileCount'),
    failedFileCount: readNumber(record.failedFileCount, 'failedFileCount'),
    generatedFeatureCount: readNumber(record.generatedFeatureCount, 'generatedFeatureCount'),
    importedFileCount: readNumber(record.importedFileCount, 'importedFileCount'),
    lastUpdatedAt: readNullableString(record.lastUpdatedAt, 'lastUpdatedAt'),
    scope,
    skippedFeatureCount: readNumber(record.skippedFeatureCount, 'skippedFeatureCount'),
    sourceCandleRowCount: readNumber(record.sourceCandleRowCount, 'sourceCandleRowCount'),
    statusCounts: readNumberRecord(record.statusCounts, 'historical recovery statusCounts'),
    targetMonth: readString(record.targetMonth, 'targetMonth'),
    taskCount: readNumber(record.taskCount, 'taskCount'),
  }
}
