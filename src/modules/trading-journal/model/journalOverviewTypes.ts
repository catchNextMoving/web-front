import type { JournalCursorPage, JournalEpisode } from '../api/tradingJournal.ts'

export type JournalLoadStatus = 'loading' | 'success' | 'empty' | 'error'
export type JournalEpisodeMutationFeedback = 'success' | 'limit' | 'error' | null
export type JournalHiddenGroupResult = {
  collection: JournalCursorPage<JournalEpisode> | null
  range: { fromEpochMs: number; toEpochMs: number }
  status: JournalLoadStatus
}

export function journalRequestKey(reloadKey: number | string, filters: object) {
  return `${reloadKey}:${JSON.stringify(filters)}`
}

export function isJournalAbort(error: unknown) {
  return error instanceof DOMException && error.name === 'AbortError'
}
