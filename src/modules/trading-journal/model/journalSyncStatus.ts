import type { JournalSync, JournalSyncStatus } from '../api/tradingJournal.ts'

export function isJournalSyncActive(status: JournalSyncStatus | undefined) {
  return status === 'QUEUED' || status === 'RUNNING' || status === 'WAITING_RATE_LIMIT'
}

export function hasActiveJournalSync(sync: Pick<JournalSync, 'syncId' | 'status'> | null, activeSyncId?: string | null, historyStatus?: JournalSyncStatus) {
  return isJournalSyncActive(sync?.status) || isJournalSyncActive(historyStatus) || Boolean(activeSyncId && sync?.syncId !== activeSyncId)
}
