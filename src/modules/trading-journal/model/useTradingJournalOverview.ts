import { useCallback, useMemo, useState } from 'react'
import type { JournalEpisodeCalendarFilters, JournalEpisodeFilters, JournalLedgerFilters, JournalSummaryRange, JournalWalletFilters } from '../api/tradingJournal.ts'
import { useJournalConnectionSync } from './useJournalConnectionSync.ts'
import { useJournalEpisodeHistory } from './useJournalEpisodeHistory.ts'
import { useJournalSecondaryHistory } from './useJournalSecondaryHistory.ts'
import { useJournalSummary } from './useJournalSummary.ts'
import { useJournalSymbolSummary } from './useJournalSymbolSummary.ts'
import { useJournalEpisodeCalendar } from './useJournalEpisodeCalendar.ts'
import { useJournalMonthCalendar } from './useJournalMonthCalendar.ts'

export function useTradingJournalOverview(
  episodeFilters: JournalEpisodeFilters,
  ledgerFilters: JournalLedgerFilters,
  walletFilters: JournalWalletFilters,
  summaryRange: JournalSummaryRange,
  groupTimeZone: string,
  activeTab: 'episodes' | 'symbols' | 'ledger' | 'wallet',
  calendarFilters: JournalEpisodeCalendarFilters,
  historyDate: string,
  monthCalendar: { enabled: boolean; filters: Omit<JournalEpisodeCalendarFilters, 'outcome'> },
) {
  const [dataReloadKey, setDataReloadKey] = useState(0)
  const onSyncSettled = useCallback(() => setDataReloadKey((value) => value + 1), [])
  const connection = useJournalConnectionSync(onSyncSettled)
  const historyEnabled = connection.connectionStatus === 'success' && connection.connection !== null
  const calendar = useJournalEpisodeCalendar(calendarFilters, historyEnabled, dataReloadKey)
  const monthly = useJournalMonthCalendar(monthCalendar.filters, historyEnabled && monthCalendar.enabled, dataReloadKey)
  const { important, outcome, positionSide, symbol, visibility } = calendarFilters
  // Resolve selected-date boundaries independently of the year being browsed.
  const dateCalendarFilters = useMemo(() => ({
    year: Number(historyDate.slice(0, 4)), groupTimeZone, important, outcome, positionSide, symbol, visibility,
  }), [groupTimeZone, historyDate, important, outcome, positionSide, symbol, visibility])
  const dateCalendar = useJournalEpisodeCalendar(dateCalendarFilters, historyEnabled && Boolean(historyDate), dataReloadKey)
  const selectedDay = historyDate ? dateCalendar.calendar?.days.find((day) => day.date === historyDate) : undefined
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
    ...monthly,
    dateCalendarStatus: dateCalendar.calendarStatus,
    reloadDateCalendar: dateCalendar.reloadCalendar,
    calendarRange,
    historyEnabled,
    ...summary,
    ...symbolSummary,
    ...episodes,
    ...secondary,
  }
}
