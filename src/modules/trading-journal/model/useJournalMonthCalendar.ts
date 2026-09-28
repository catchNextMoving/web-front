import { useCallback, useEffect, useState } from 'react'
import { tradingJournalClient } from '../api/client.ts'
import type { JournalEpisodeCalendarFilters } from '../api/tradingJournal.ts'
import { combineJournalOutcomeCalendars, type JournalMonthDay } from './journalMonthCalendar.ts'
import { isJournalAbort, journalRequestKey, type JournalLoadStatus } from './journalOverviewTypes.ts'

export function useJournalMonthCalendar(filters: Omit<JournalEpisodeCalendarFilters, 'outcome'>, enabled: boolean, dataReloadKey: number) {
  const [reloadKey, setReloadKey] = useState(0)
  const key = journalRequestKey(`${dataReloadKey}:${reloadKey}`, filters)
  const [result, setResult] = useState<{ key: string; days: JournalMonthDay[]; status: JournalLoadStatus }>({ key: '', days: [], status: 'loading' })
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    void Promise.all([
      tradingJournalClient.getEpisodeCalendar({ ...filters, outcome: 'PROFIT' }, controller.signal),
      tradingJournalClient.getEpisodeCalendar({ ...filters, outcome: 'LOSS' }, controller.signal),
    ]).then(([profits, losses]) => {
      if (!controller.signal.aborted) setResult({ key, days: combineJournalOutcomeCalendars(profits, losses), status: 'success' })
    }).catch((error: unknown) => {
      if (!controller.signal.aborted && !isJournalAbort(error)) setResult({ key, days: [], status: 'error' })
    })
    return () => controller.abort()
  }, [enabled, filters, key])
  return {
    monthCalendarDays: result.key === key ? result.days : [],
    monthCalendarStatus: result.key === key ? result.status : 'loading' as JournalLoadStatus,
    reloadMonthCalendar: useCallback(() => setReloadKey((value) => value + 1), []),
  }
}
