import { useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalSummary, JournalSummaryRange } from '../api/tradingJournal.ts'
import { isJournalAbort, journalRequestKey, type JournalLoadStatus } from './journalOverviewTypes.ts'

export function useJournalSummary(
  range: JournalSummaryRange,
  reloadKey: number,
  enabled: boolean,
) {
  const [retryKey, setRetryKey] = useState(0)
  const requestKey = journalRequestKey(reloadKey, { range: range ?? { preset: 'all' }, retryKey })
  const [result, setResult] = useState<{
    key: string; summary: JournalSummary | null; status: JournalLoadStatus
  }>({ key: '', summary: null, status: 'loading' })

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void tradingJournalClient.getSummary(range, controller.signal).then((summary) => {
      if (!controller.signal.aborted) setResult({ key: requestKey, summary, status: 'success' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setResult({ key: requestKey, summary: null, status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, range, requestKey])

  return {
    summary: result.summary,
    reloadSummary: () => setRetryKey((value) => value + 1),
    summaryStatus: result.key === requestKey ? result.status : 'loading' as JournalLoadStatus,
  }
}
