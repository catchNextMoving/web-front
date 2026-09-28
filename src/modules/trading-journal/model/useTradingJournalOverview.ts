import { useCallback, useMemo, useState } from 'react'
import type { JournalEpisodeCalendarFilters, JournalEpisodeFilters, JournalLedgerFilters, JournalSummaryRange, JournalWalletFilters } from '../api/tradingJournal.ts'
import { useJournalConnectionSync } from './useJournalConnectionSync.ts'
import { useJournalEpisodeHistory } from './useJournalEpisodeHistory.ts'
import { useJournalSecondaryHistory } from './useJournalSecondaryHistory.ts'
import { useJournalSummary } from './useJournalSummary.ts'
import { useJournalSymbolSummary } from './useJournalSymbolSummary.ts'
import { useJournalEpisodeCalendar } from './useJournalEpisodeCalendar.ts'

export function useTradingJournalOverview(
  episodeFilters: JournalEpisodeFilters,
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  summaryRange: JournalSummaryRange,
  groupTimeZone: string,
  activeTab: 'episodes' | 'symbols' | 'ledger' | 'wallet',
  calendarFilters: JournalEpisodeCalendarFilters,
  historyDate: string,
) {
  const [dataReloadKey, setDataReloadKey] = useState(0)
  const onSyncSettled = useCallback(() => setDataReloadKey((value) => value + 1), [])
  const connection = useJournalConnectionSync(onSyncSettled)
  const historyEnabled = connection.connectionStatus === 'success' && connection.connection !== null
  const calendar = useJournalEpisodeCalendar(calendarFilters, historyEnabled, dataReloadKey)
  const selectedDay = historyDate ? calendar.calendar?.days.find((day) => day.date === historyDate) : undefined
  const calendarRange = useMemo(() => selectedDay?.fromEpochMs != null && selectedDay.toEpochMs != null
    ? { fromEpochMs: selectedDay.fromEpochMs, toEpochMs: selectedDay.toEpochMs } : null, [selectedDay])
  const datedEpisodeFilters = useMemo(() => ({ ...episodeFilters, ...(calendarRange ?? {}) }), [calendarRange, episodeFilters])
  const summary = useJournalSummary(summaryRange, dataReloadKey, historyEnabled)
  const symbolSummary = useJournalSymbolSummary(historyEnabled && activeTab === 'symbols', dataReloadKey)
  const episodes = useJournalEpisodeHistory(datedEpisodeFilters, groupTimeZone, dataReloadKey,
    historyEnabled && activeTab === 'episodes' && (!historyDate || Boolean(calendarRange)))
  const secondary = useJournalSecondaryHistory(ledgerFilters, walletFilters, dataReloadKey, activeTab, historyEnabled)

  return {
    ...connection,
    ...calendar,
    calendarRange,
    historyEnabled,
    ...summary,
    ...symbolSummary,
    ...episodes,
    ...secondary,
  }
}
