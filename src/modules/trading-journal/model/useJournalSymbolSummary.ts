import { useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalSymbolSummary } from '../api/tradingJournal.ts'
import { isJournalAbort, type JournalLoadStatus } from './journalOverviewTypes.ts'

export function useJournalSymbolSummary(enabled: boolean, dataReloadKey: number) {
  const [retryKey, setRetryKey] = useState(0)
  const requestKey = `${dataReloadKey}:${retryKey}`
  const [result, setResult] = useState<{
    key: string; summary: JournalSymbolSummary | null; status: JournalLoadStatus
  }>({ key: '', summary: null, status: 'loading' })

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void tradingJournalClient.getSymbolSummary(controller.signal).then((summary) => {
      if (!controller.signal.aborted) setResult({ key: requestKey, summary, status: summary.items.length ? 'success' : 'empty' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setResult({ key: requestKey, summary: null, status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, requestKey])

  return {
    reloadSymbolSummary: () => setRetryKey((value) => value + 1),
    symbolSummary: result.key === requestKey ? result.summary : null,
    symbolSummaryStatus: result.key === requestKey ? result.status : 'loading' as JournalLoadStatus,
  }
}
