import { ApiResponseError } from '../../../shared/api/request.ts'
import type { JournalSync } from '../api/tradingJournal.ts'

export type JournalPermissionIssue =
  | { kind: 'unsafe'; enabledPermissions: string[] }
  | { kind: 'unverified' }

const unsafePermissionsCode = 'BINANCE_API_KEY_UNSAFE_PERMISSIONS'
const unverifiedPermissionsCodes = new Set([
  'BINANCE_API_KEY_PERMISSION_CHECK_FAILED',
  'BINANCE_API_KEY_PERMISSIONS_INVALID',
])

export function journalPermissionIssueFromError(error: unknown): JournalPermissionIssue | null {
  if (!(error instanceof ApiResponseError)) return null
  if (error.status === 422 && error.code === unsafePermissionsCode) {
    return { kind: 'unsafe', enabledPermissions: readEnabledPermissions(error.details?.enabledPermissions) }
  }
  return unverifiedPermissionsCodes.has(error.code ?? '') ? { kind: 'unverified' } : null
}

export function journalPermissionIssueFromSync(sync: JournalSync | null): JournalPermissionIssue | null {
  if (sync?.status !== 'FAILED') return null
  if (sync.errorCode === unsafePermissionsCode) {
    return { kind: 'unsafe', enabledPermissions: readEnabledPermissions(sync.enabledPermissions) }
  }
  return unverifiedPermissionsCodes.has(sync.errorCode ?? '') ? { kind: 'unverified' } : null
}

function readEnabledPermissions(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return [...new Set(value.filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim()).filter(Boolean))]
}
