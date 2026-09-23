import { useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalSummary } from '../api/tradingJournal.ts'
import { isJournalAbort, journalRequestKey, type JournalLoadStatus } from './journalOverviewTypes.ts'

export function useJournalSummary(
  range: { fromEpochMs: number; toEpochMs: number },
  reloadKey: number,
) {
  const requestKey = journalRequestKey(reloadKey, range)
  const [result, setResult] = useState<{
    key: string; summary: JournalSummary | null; status: JournalLoadStatus
  }>({ key: '', summary: null, status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    void tradingJournalClient.getSummary(range.fromEpochMs, range.toEpochMs, controller.signal).then((summary) => {
      if (!controller.signal.aborted) setResult({ key: requestKey, summary, status: 'success' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setResult({ key: requestKey, summary: null, status: 'error' })
    })
    return () => controller.abort()
  }, [range, requestKey])

  return {
    summary: result.summary,
    summaryStatus: result.key === requestKey ? result.status : 'loading' as JournalLoadStatus,
  }
}
