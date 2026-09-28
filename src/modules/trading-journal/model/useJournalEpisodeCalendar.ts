import { useCallback, useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalEpisodeCalendar, JournalEpisodeCalendarFilters } from '../api/tradingJournal.ts'
import { isJournalAbort, journalRequestKey, type JournalLoadStatus } from './journalOverviewTypes.ts'

export function useJournalEpisodeCalendar(filters: JournalEpisodeCalendarFilters, enabled: boolean, dataReloadKey = 0) {
  const [reloadKey, setReloadKey] = useState(0)
  const key = journalRequestKey(`${dataReloadKey}:${reloadKey}`, filters)
  const [result, setResult] = useState<{ key: string; data: JournalEpisodeCalendar | null; status: JournalLoadStatus }>({
    key: '', data: null, status: 'loading',
  })
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void tradingJournalClient.getEpisodeCalendar(filters, controller.signal).then((data) => {
      if (!controller.signal.aborted) setResult({ key, data, status: 'success' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setResult({ key, data: null, status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, filters, key])
  return {
    calendar: result.key === key ? result.data : null,
    calendarStatus: result.key === key ? result.status : 'loading' as JournalLoadStatus,
    reloadCalendar: useCallback(() => setReloadKey((value) => value + 1), []),
  }
}
