import type { JournalSyncStatus } from '../api/tradingJournal.ts'

export function isJournalSyncActive(status: JournalSyncStatus | undefined) {
  return status === 'QUEUED' || status === 'RUNNING' || status === 'WAITING_RATE_LIMIT'
}
