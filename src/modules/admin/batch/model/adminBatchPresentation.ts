import type {
  AdminBatchExecutionStage,
  AdminBatchExecutionStatus,
  AdminBatchExecutionTargetStatus,
  AdminBatchManualRequestStatus,
  AdminBatchRunStatus,
  AdminHistoricalRecoveryTaskStatus,
  AdminJobEffectiveStatus,
  AdminSymbolLifecycleCategory,
} from '../api/adminBatch.ts'
import {
  adminBatchExecutionStages,
  adminBatchExecutionStatuses,
  adminBatchManualRequestStatuses,
  adminBatchRunStatuses,
  adminHistoricalRecoveryTaskStatuses,
  adminSymbolLifecycleCategories,
} from '../api/adminBatch.ts'
import type { Translator } from '../../../../shared/types'

export const RUN_PAGE_SIZE = 20
export const EXECUTION_PAGE_SIZE = 20
export const JOB_EXECUTION_PAGE_SIZE = 20
export const MANUAL_REQUEST_PAGE_SIZE = 10
export const HISTORICAL_RECOVERY_TASK_PAGE_SIZE = 50
export const SYMBOL_RUN_PAGE_SIZE = 50
export const LIFECYCLE_PAGE_SIZE = 98

export const runStatuses = adminBatchRunStatuses
export const executionStatuses = adminBatchExecutionStatuses
export const executionStages = adminBatchExecutionStages
export const manualRequestStatuses = adminBatchManualRequestStatuses
export const historicalRecoveryTaskStatuses = adminHistoricalRecoveryTaskStatuses
export const executionPlanningStatuses = ['PLANNED', 'PROCESSING_TARGET'] as const
export const lifecycleCategories = adminSymbolLifecycleCategories

export const lifecycleQueryCategories = ['ALL', ...lifecycleCategories] as const
export const sourceFileStatuses = [
  'PENDING',
  'MISSING_ZIP',
  'MISSING_CHECKSUM',
  'CHECK_ERROR',
  'READY',
] as const
export const dataFileStatuses = ['DISCOVERED', 'DOWNLOADED', 'IMPORTING', 'IMPORTED', 'FAILED', 'SKIPPED'] as const

type StatusPresentation = {
  descriptionKey: Parameters<Translator>[0]
  tone: 'critical' | 'neutral' | 'partialSuccess' | 'progress' | 'success' | 'warning'
}

type KnownStatus =
  | AdminBatchExecutionStatus
  | AdminBatchExecutionTargetStatus
  | AdminBatchRunStatus
  | AdminBatchManualRequestStatus
  | AdminJobEffectiveStatus
  | AdminHistoricalRecoveryTaskStatus
  | AdminSymbolLifecycleCategory
  | typeof dataFileStatuses[number]
  | typeof sourceFileStatuses[number]

const statusPresentation = {
  UNKNOWN: { descriptionKey: 'adminBatch.executionStatus.UNKNOWN', tone: 'neutral' },
  COMPLETED_WITH_WARNINGS: {
    descriptionKey: 'adminBatch.executionStatus.COMPLETED_WITH_WARNINGS',
    tone: 'partialSuccess',
  },
  STARTING: { descriptionKey: 'adminBatch.executionStatus.STARTING', tone: 'progress' },
  STARTED: { descriptionKey: 'adminBatch.executionStatus.STARTED', tone: 'progress' },
  STOPPING: { descriptionKey: 'adminBatch.executionStatus.STOPPING', tone: 'warning' },
  STOPPED: { descriptionKey: 'adminBatch.executionStatus.STOPPED', tone: 'warning' },
  ABANDONED: { descriptionKey: 'adminBatch.executionStatus.ABANDONED', tone: 'critical' },
  QUEUED: { descriptionKey: 'adminBatch.manualStatus.QUEUED', tone: 'neutral' },
  LAUNCH_REQUESTED: { descriptionKey: 'adminBatch.manualStatus.LAUNCH_REQUESTED', tone: 'progress' },
  LAUNCH_FAILED: { descriptionKey: 'adminBatch.manualStatus.LAUNCH_FAILED', tone: 'critical' },
  WAITING_FOR_LOCK: { descriptionKey: 'adminBatch.manualStatus.WAITING_FOR_LOCK', tone: 'warning' },
  RUNNING: { descriptionKey: 'adminBatch.manualStatus.RUNNING', tone: 'progress' },
  PLANNED: { descriptionKey: 'adminBatch.executionTargetStatus.PLANNED', tone: 'neutral' },
  PROCESSING_TARGET: {
    descriptionKey: 'adminBatch.executionTargetStatus.PROCESSING_TARGET',
    tone: 'progress',
  },
  PREPARING: { descriptionKey: 'adminBatch.status.PREPARING', tone: 'neutral' },
  WAITING_SOURCE: { descriptionKey: 'adminBatch.status.WAITING_SOURCE', tone: 'neutral' },
  READY: { descriptionKey: 'adminBatch.status.READY', tone: 'neutral' },
  SOURCE_NOT_READY: { descriptionKey: 'adminBatch.status.SOURCE_NOT_READY', tone: 'warning' },
  STALE: { descriptionKey: 'adminBatch.status.STALE', tone: 'critical' },
  INGESTING: { descriptionKey: 'adminBatch.status.INGESTING', tone: 'progress' },
  AGGREGATING: { descriptionKey: 'adminBatch.status.AGGREGATING', tone: 'progress' },
  GENERATING_FEATURES: { descriptionKey: 'adminBatch.status.GENERATING_FEATURES', tone: 'progress' },
  COMPLETED: { descriptionKey: 'adminBatch.status.COMPLETED', tone: 'success' },
  FAILED: { descriptionKey: 'adminBatch.status.FAILED', tone: 'critical' },
  RETRY_EXHAUSTED: { descriptionKey: 'adminBatch.status.RETRY_EXHAUSTED', tone: 'critical' },
  PENDING: { descriptionKey: 'adminBatch.status.PENDING', tone: 'neutral' },
  SOURCE_INCOMPLETE: {
    descriptionKey: 'adminBatch.historicalStatus.SOURCE_INCOMPLETE',
    tone: 'warning',
  },
  MISSING_ZIP: { descriptionKey: 'adminBatch.status.MISSING_ZIP', tone: 'warning' },
  MISSING_CHECKSUM: { descriptionKey: 'adminBatch.status.MISSING_CHECKSUM', tone: 'warning' },
  CHECK_ERROR: { descriptionKey: 'adminBatch.status.CHECK_ERROR', tone: 'warning' },
  DISCOVERED: { descriptionKey: 'adminBatch.status.DISCOVERED', tone: 'neutral' },
  DOWNLOADED: { descriptionKey: 'adminBatch.status.DOWNLOADED', tone: 'neutral' },
  IMPORTING: { descriptionKey: 'adminBatch.status.IMPORTING', tone: 'progress' },
  IMPORTED: { descriptionKey: 'adminBatch.status.IMPORTED', tone: 'success' },
  SKIPPED: { descriptionKey: 'adminBatch.status.SKIPPED', tone: 'neutral' },
  ACTIVE: { descriptionKey: 'adminBatch.status.ACTIVE', tone: 'success' },
  NOT_TRADING: { descriptionKey: 'adminBatch.status.NOT_TRADING', tone: 'neutral' },
  UNSUPPORTED_CANDIDATE: {
    descriptionKey: 'adminBatch.status.UNSUPPORTED_CANDIDATE',
    tone: 'warning',
  },
  UNSUPPORTED_COMPLETED: {
    descriptionKey: 'adminBatch.status.UNSUPPORTED_COMPLETED',
    tone: 'critical',
  },
} as const satisfies Record<KnownStatus, StatusPresentation>

export function statusTone(status: string) {
  return status in statusPresentation
    ? statusPresentation[status as keyof typeof statusPresentation].tone
    : 'neutral'
}

export function statusDescription(status: string, t: Translator) {
  return status in statusPresentation
    ? t(statusPresentation[status as keyof typeof statusPresentation].descriptionKey)
    : status
}

export function statusLabel(status: string, t: Translator) {
  return status === 'GENERATING_FEATURES'
    ? t('adminBatch.featureGeneration')
    : status
}

export function lifecycleLabel(category: AdminSymbolLifecycleCategory, t: Translator) {
  const keys = {
    ACTIVE: 'adminBatch.activeSymbols',
    NOT_TRADING: 'adminBatch.notTradingSymbols',
    UNSUPPORTED_CANDIDATE: 'adminBatch.unsupportedCandidates',
    UNSUPPORTED_COMPLETED: 'adminBatch.unsupportedCompleted',
  } as const satisfies Record<AdminSymbolLifecycleCategory, Parameters<Translator>[0]>

  return t(keys[category])
}

export function executionStatusDescription(status: AdminBatchExecutionStatus, t: Translator) {
  const keys = {
    UNKNOWN: 'adminBatch.executionStatus.UNKNOWN',
    STARTING: 'adminBatch.executionStatus.STARTING',
    STARTED: 'adminBatch.executionStatus.STARTED',
    STOPPING: 'adminBatch.executionStatus.STOPPING',
    STOPPED: 'adminBatch.executionStatus.STOPPED',
    FAILED: 'adminBatch.executionStatus.FAILED',
    COMPLETED: 'adminBatch.executionStatus.COMPLETED',
    ABANDONED: 'adminBatch.executionStatus.ABANDONED',
  } as const satisfies Record<AdminBatchExecutionStatus, Parameters<Translator>[0]>

  return t(keys[status])
}

export function jobEffectiveStatusDescription(status: AdminJobEffectiveStatus, t: Translator) {
  return status === 'COMPLETED_WITH_WARNINGS'
    ? t('adminBatch.executionStatus.COMPLETED_WITH_WARNINGS')
    : executionStatusDescription(status, t)
}

export function formatUtcTargetDaySummary(targetDays: readonly string[], t: Translator) {
  const sortedTargetDays = [...new Set(targetDays)].sort()
  if (sortedTargetDays.length === 0) return null

  const label = t('adminBatch.utcTargetDaySummaryLabel')
  if (sortedTargetDays.length === 1) {
    return `${label} ${sortedTargetDays[0]}`
  }

  return `${label} ${sortedTargetDays[0]} ~ ${sortedTargetDays.at(-1)} · ${sortedTargetDays.length}${t('adminBatch.targetDayCountUnit')}`
}

export function historicalRecoveryStatusDescription(
  status: AdminHistoricalRecoveryTaskStatus,
  t: Translator,
) {
  const keys = {
    PENDING: 'adminBatch.historicalStatus.PENDING',
    SOURCE_INCOMPLETE: 'adminBatch.historicalStatus.SOURCE_INCOMPLETE',
    INGESTING: 'adminBatch.historicalStatus.INGESTING',
    AGGREGATING: 'adminBatch.historicalStatus.AGGREGATING',
    GENERATING_FEATURES: 'adminBatch.historicalStatus.GENERATING_FEATURES',
    COMPLETED: 'adminBatch.historicalStatus.COMPLETED',
    FAILED: 'adminBatch.historicalStatus.FAILED',
  } as const satisfies Record<AdminHistoricalRecoveryTaskStatus, Parameters<Translator>[0]>
  return t(keys[status])
}

export function manualRequestStatusDescription(status: AdminBatchManualRequestStatus, t: Translator, periodType: 'DAILY' | 'MONTHLY' = 'DAILY') {
  if (periodType === 'MONTHLY' && status === 'WAITING_FOR_LOCK') return t('adminMonthly.waitingForLock')
  const keys = {
    QUEUED: 'adminBatch.manualStatus.QUEUED',
    LAUNCH_REQUESTED: 'adminBatch.manualStatus.LAUNCH_REQUESTED',
    LAUNCH_FAILED: 'adminBatch.manualStatus.LAUNCH_FAILED',
    WAITING_FOR_LOCK: 'adminBatch.manualStatus.WAITING_FOR_LOCK',
    RUNNING: 'adminBatch.manualStatus.RUNNING',
    COMPLETED: 'adminBatch.manualStatus.COMPLETED',
    COMPLETED_WITH_WARNINGS: 'adminBatch.manualStatus.COMPLETED_WITH_WARNINGS',
    FAILED: 'adminBatch.manualStatus.FAILED',
  } as const satisfies Record<AdminBatchManualRequestStatus, Parameters<Translator>[0]>
  return t(keys[status])
}

export function executionStageDescription(stage: AdminBatchExecutionStage, t: Translator) {
  const keys = {
    PREPARING: 'adminBatch.executionStage.PREPARING',
    PROCESSING_TARGET: 'adminBatch.executionStage.PROCESSING_TARGET',
    COORDINATING: 'adminBatch.executionStage.COORDINATING',
    FINALIZING: 'adminBatch.executionStage.FINALIZING',
  } as const satisfies Record<AdminBatchExecutionStage, Parameters<Translator>[0]>

  return t(keys[stage])
}

export function executionTargetStatusDescription(
  status: typeof executionPlanningStatuses[number],
  t: Translator,
) {
  return t(status === 'PLANNED'
    ? 'adminBatch.executionTargetStatus.PLANNED'
    : 'adminBatch.executionTargetStatus.PROCESSING_TARGET')
}

export function durationBetween(startedAt: string | null, completedAt: string | null) {
  if (!startedAt || !completedAt) {
    return null
  }

  const started = new Date(startedAt).getTime()
  const completed = new Date(completedAt).getTime()
  return Number.isFinite(started) && Number.isFinite(completed) && completed >= started
    ? completed - started
    : null
}

export function formatDurationMs(
  value: number | null | undefined,
  locale: 'en' | 'ko',
  fallback: string,
) {
  if (value === null || value === undefined || !Number.isFinite(value) || value < 0) {
    return fallback
  }

  let remainingSeconds = Math.floor(value / 1_000)
  const units = [
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
    ['second', 1],
  ] as const
  const parts: string[] = []

  units.forEach(([unit, seconds]) => {
    const amount = Math.floor(remainingSeconds / seconds)
    if (amount > 0 || (unit === 'second' && parts.length === 0)) {
      parts.push(new Intl.NumberFormat(locale === 'ko' ? 'ko-KR' : 'en-US', {
        style: 'unit',
        unit,
        unitDisplay: 'long',
      }).format(amount))
    }
    remainingSeconds %= seconds
  })

  return parts.join(' ')
}
