import type {
  AdminBatchRunStatus,
  AdminSymbolLifecycleCategory,
} from '../../lib/api/adminBatch.ts'
import {
  adminBatchRunStatuses,
  adminSymbolLifecycleCategories,
} from '../../lib/api/adminBatch.ts'
import type { Translator } from '../../types'

export const RUN_PAGE_SIZE = 20
export const SYMBOL_RUN_PAGE_SIZE = 50
export const LIFECYCLE_PAGE_SIZE = 98

export const runStatuses = adminBatchRunStatuses
export const lifecycleCategories = adminSymbolLifecycleCategories

export const lifecycleQueryCategories = ['ALL', ...lifecycleCategories] as const
export const sourceFileStatuses = ['PENDING', 'MISSING_ZIP', 'MISSING_CHECKSUM', 'READY'] as const
export const dataFileStatuses = ['DISCOVERED', 'DOWNLOADED', 'IMPORTING', 'IMPORTED', 'FAILED', 'SKIPPED'] as const

type StatusPresentation = {
  descriptionKey: Parameters<Translator>[0]
  tone: 'critical' | 'neutral' | 'progress' | 'success' | 'warning'
}

type KnownStatus =
  | AdminBatchRunStatus
  | AdminSymbolLifecycleCategory
  | typeof dataFileStatuses[number]
  | typeof sourceFileStatuses[number]

const statusPresentation = {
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
  MISSING_ZIP: { descriptionKey: 'adminBatch.status.MISSING_ZIP', tone: 'warning' },
  MISSING_CHECKSUM: { descriptionKey: 'adminBatch.status.MISSING_CHECKSUM', tone: 'warning' },
  DISCOVERED: { descriptionKey: 'adminBatch.status.DISCOVERED', tone: 'neutral' },
  DOWNLOADED: { descriptionKey: 'adminBatch.status.DOWNLOADED', tone: 'neutral' },
  IMPORTING: { descriptionKey: 'adminBatch.status.IMPORTING', tone: 'progress' },
  IMPORTED: { descriptionKey: 'adminBatch.status.IMPORTED', tone: 'success' },
  SKIPPED: { descriptionKey: 'adminBatch.status.SKIPPED', tone: 'neutral' },
  NEW: { descriptionKey: 'adminBatch.status.NEW', tone: 'neutral' },
  ACTIVE: { descriptionKey: 'adminBatch.status.ACTIVE', tone: 'success' },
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

export function lifecycleLabel(category: AdminSymbolLifecycleCategory, t: Translator) {
  const keys = {
    NEW: 'adminBatch.newSymbols',
    ACTIVE: 'adminBatch.activeSymbols',
    UNSUPPORTED_CANDIDATE: 'adminBatch.unsupportedCandidates',
    UNSUPPORTED_COMPLETED: 'adminBatch.unsupportedCompleted',
  } as const satisfies Record<AdminSymbolLifecycleCategory, Parameters<Translator>[0]>

  return t(keys[category])
}
